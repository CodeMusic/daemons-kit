#!/usr/bin/env python3
"""copy_daemons.py -- the cast every daemon app shares, brought in from daemons-companion and DAEMONS, and a check that the
copies are current (the apps plan, DAEMONS docs/superpowers/plans/2026-12-14-daemon-apps-suite.md, stage 1.2).

    python3 tools/copy_daemons.py --check     # the default: say what is stale, change nothing
    python3 tools/copy_daemons.py --write     # make the copies current

It began as the Tiiny app's tool (the-tiiny-daemons tools/copy_daemons.py, C-794): the cast moved here, the palette maths
with it unchanged; the Tiiny keeps its own copy for the mind and the songs it vendors until it pins the kit.

Run where the sources are checked out: --source PATH (daemons-companion; else $DAEMONS_COMPANION, else
~/Projects/daemons-companion) and --daemons PATH (DAEMONS, for the type colours; else $DAEMONS_ROOT, else ~/Projects/DAEMONS).
The kit and its tests never need them; they read what this wrote.

Exit codes:  0 the copies are current (or were just written)
             1 stale: something differs from the source (--check names it)
             2 a source checkout is not here: nothing was checked, so it is neither a pass nor a failure
             3 refused: the source is not what the tool expects (not 399 daemons, a missing sprite, a type with no colour), a
               number would come to mean another daemon (see --renamed), or a secrets pattern matched what would be written

Imports beyond the standard library: Pillow (to read the 64x64 sprites). Python 3.9+. No network.

What it writes (never edited by hand; --check regenerates all of it and compares):
  src/cast/data/daemons.json      one row each: id, name, types, category, entry, said, sprite, palette{light,dark}, base{p}
  src/cast/data/sprites/<id>.png  the sprites, byte for byte; src/cast/data/sprites.ts names them (React Native needs static requires)
  src/cast/data/types.json        each type's colour, the game's own (DAEMONS tools/gbasprite.py TYPE_COLOR, by our type names)
  src/cast/data/sayable.ts        sayable(), cut from the companion's server/src/machine/say.ts: DAEMONS is said DAY-mons

A daemon is a PLACEHOLDER, and left out, when species.json gives it no `said`. The tool refuses unless it finds exactly
--expect (399) daemons that are not.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DATA = "src/cast/data"
EXPECT = 399

# ---- base traits ----------------------------------------------------------------------------------------------------
# DRAFT (T-821's export replaces it): five traits each -6..6, by type, from what the bible says each type is (vision.md, the
# type clauses). The second type counts half. Written here, in one table, so it is easy to change.
TYPE_TRAITS = {
    #                         O   C   E   A   N
    "CONTENT":  {"O": -2, "C": 3, "E": 0, "A": 2, "N": -2},    # the thing itself, nothing read into it: plain, literal, steady
    "CONTEXT":  {"O": 4, "C": 0, "E": 1, "A": 1, "N": 1},      # the frame a thing is read in: sees meaning everywhere
    "EMERGENT": {"O": 5, "C": -3, "E": 2, "A": 0, "N": 1},     # nobody designed it and nobody can account for it
    "ENTROPY":  {"O": 2, "C": -5, "E": 3, "A": -1, "N": 3},    # noise and heat: loose, restless, easily upset
    "FLOW":     {"O": 1, "C": -2, "E": 2, "A": 3, "N": -2},    # everything running downhill: easygoing, warm
    "LOGIC":    {"O": 0, "C": 6, "E": -2, "A": -2, "N": -3},   # rules step by step: careful, a little cool, steady
    "LATENT":   {"O": 2, "C": 0, "E": -5, "A": 1, "N": 1},     # below the surface, unobserved: inward
    "FROZEN":   {"O": -5, "C": 2, "E": -3, "A": 0, "N": 2},    # locked to what it already saw: keeps to what it knows
    "STRATUM":  {"O": -2, "C": 4, "E": -2, "A": 2, "N": -4},   # the physical layer under everything: dependable, unshaken
    "GROWTH":   {"O": 4, "C": 2, "E": 2, "A": 3, "N": 2},      # fitting to whatever it is fed: eager, trusting, a little anxious
    "CORRUPT":  {"O": 2, "C": -4, "E": 1, "A": -4, "N": 4},    # tampered data: unreliable, sharp, on edge
    "SIGNAL":   {"O": 1, "C": -1, "E": 4, "A": 0, "N": 3},     # raw current before it is read: loud, jumpy
    "SWARM":    {"O": 0, "C": 1, "E": 5, "A": 3, "N": 1},      # many small agents: outgoing, together
    "LEGACY":   {"O": -4, "C": 4, "E": -1, "A": 3, "N": -1},   # old hardware still running: faithful, set in its ways, courteous
    "VECTOR":   {"O": 2, "C": 3, "E": 3, "A": -1, "N": -1},    # a direction in a space of meanings: purposeful, forward
    "HARDENED": {"O": -3, "C": 4, "E": -3, "A": -3, "N": -1},  # chosen to resist, gave up everything else: guarded, firm
    "OPAQUE":   {"O": 0, "C": 1, "E": -5, "A": -2, "N": 2},    # a box you cannot see inside: private, gives little away
    "ORACLE":   {"O": 5, "C": 0, "E": -2, "A": 0, "N": 0},     # (no daemon has it yet; the type exists)
}
TRAITS = ("O", "C", "E", "A", "N")
MOOD_AXES = ("glad", "mad", "sad", "afraid", "companionship", "belonging", "engagement", "excitement")


def round_half_away(x: float) -> int:
    return int(math.floor(abs(x) + 0.5)) * (1 if x >= 0 else -1)


def base_traits(types) -> dict:
    out = {}
    for t in TRAITS:
        v = 0.0
        for i, ty in enumerate(types[:2]):
            v += TYPE_TRAITS[ty][t] * (1 if i == 0 else 0.5)
        out[t] = max(-6, min(6, round_half_away(v)))
    return out


# ---- colour ---------------------------------------------------------------------------------------------------------
# OKLCH, so that lightness can move and hue and chroma stay (a colour that falls outside sRGB loses chroma, never hue)
def _lin(c: float) -> float:
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _unlin(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 255 * (x * 12.92 if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055)


def _hex_rgb(h: str):
    return int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)


def to_hex(rgb) -> str:
    return "#%02x%02x%02x" % tuple(int(round(max(0, min(255, v)))) for v in rgb)


def oklab(rgb):
    r, g, b = (_lin(v) for v in rgb)
    l_ = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m_ = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s_ = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
            1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
            0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_)


def lch(colour):
    """(L, C, hue in degrees) of a hex string or an (r, g, b) tuple"""
    rgb = _hex_rgb(colour) if isinstance(colour, str) else colour
    L, a, b = oklab(rgb)
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


def _rgb_linear(L, a, b):
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)


def from_lch(L: float, C: float, h: float):
    """sRGB (0..255 floats) of an OKLCH colour; one outside the gamut keeps its lightness and hue and gives up chroma"""
    L = max(0.0, min(1.0, L))

    def at(c):
        return _rgb_linear(L, c * math.cos(math.radians(h)), c * math.sin(math.radians(h)))

    ok = lambda rgb: all(-1e-6 <= v <= 1 + 1e-6 for v in rgb)  # noqa: E731
    if not ok(at(C)):
        lo, hi = 0.0, C
        for _ in range(30):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if ok(at(mid)) else (lo, mid)
        C = lo
    return tuple(_unlin(v) for v in at(C))


def _luminance(hexcolour: str) -> float:
    r, g, b = (_lin(v) for v in _hex_rgb(hexcolour))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    """the WCAG 2 contrast ratio of two #rrggbb colours"""
    hi, lo = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def hue_gap(a: float, b: float) -> float:
    d = abs(a - b) % 360
    return min(d, 360 - d)


MARGIN = 4.5 + 0.05   # a little over, so that rounding to eight bits never lands under


def fit_lightness(L: float, C: float, h: float, against, target: float = MARGIN) -> str:
    """The colour (L, C, h), moved in lightness only -- as little as it takes, the way the background lets it -- until it
    reaches the target contrast against every colour in `against`. Hue is never touched; chroma only gives way at the
    edge of the gamut. Returns a hex."""
    def reach(l):
        hx = to_hex(from_lch(l, C, h))
        return hx, min(contrast(hx, a) for a in against)

    hx, ok = reach(L)
    if ok >= target:
        return hx
    black = min(contrast("#000000", a) for a in against)
    white = min(contrast("#ffffff", a) for a in against)
    for step in ((-0.004, 0.004) if black >= white else (0.004, -0.004)):
        l = L
        while 0 <= l <= 1:
            l += step
            hx, ok = reach(l)
            if ok >= target:
                return hx
    return "#000000" if black >= white else "#ffffff"


# ---- a sprite's palette ---------------------------------------------------------------------------------------------
# Find the sprite's colours (outline blacks, transparency and a flat background left out) and gather those of one hue, a body
# with its shadow and its belly, into a family. The family that covers most leads, its colourfulness counting for less than
# its area; then make a quiet background and card from the first, a bubble for the person from it, the daemon's bubble from
# the second (or the first again, for a creature of one colour), and move only lightness so every word reads.
CHROMA_MIN = 0.02      # below this a colour is a grey (OKLCH chroma)
CHROMA_MAX = 0.2       # more than this counts for no more
ONE_HUE = 25           # degrees: colours this near are one family
FIRST_SHARE = 0.05     # a colour with this share of the creature leads over a bigger grey


def sprite_colours(pixels):
    """[(weight, pixels, (L, C, h))]: the families of coloured, heaviest first; the same of the greys; and how many pixels counted"""
    counts = {}
    for px in pixels:
        if px[3] >= 128:
            counts[px[:3]] = counts.get(px[:3], 0) + 1
    coloured, greys, total = [], [], 0
    for rgb, n in sorted(counts.items()):
        L, C, h = lch(rgb)
        if L < 0.25 or (L < 0.32 and C < 0.03):   # outline: black and near-black
            continue
        total += n
        (coloured if C >= CHROMA_MIN else greys).append((n, L, C, h))
    coloured.sort(key=lambda c: -c[0] * c[2])
    families = []   # [hue, members]; the hue is that of the one that shows most
    for c in coloured:
        near = min(families, key=lambda f: hue_gap(f[0], c[3]), default=None)
        if near and hue_gap(near[0], c[3]) < ONE_HUE:
            near[1].append(c)
        else:
            families.append((c[3], [c]))
    out = [(sum(n * math.sqrt(min(C, CHROMA_MAX)) for n, _, C, _ in members), sum(m[0] for m in members), _middle(members)) for _, members in families]
    return sorted(out, key=lambda f: -f[0]), sorted(((n, n, (L, C, h)) for n, L, C, h in greys), key=lambda f: -f[0]), total


def _middle(members):
    """One colour for a family: each member counts by its area and by how colourful it is, so a pale belly does not wash it out"""
    weight = sum(n * C for n, _, C, _ in members)
    L = sum(n * C * L for n, L, C, _ in members) / weight
    C = sum(n * C * C for n, _, C, _ in members) / weight
    x = sum(n * C * math.cos(math.radians(h)) for n, _, C, h in members)
    y = sum(n * C * math.sin(math.radians(h)) for n, _, C, h in members)
    return L, C, math.degrees(math.atan2(y, x)) % 360


def pick(pixels):
    """(S1, S2): the two colours a palette is made from, each (L, C, h); S2 is None for a creature of one colour"""
    coloured, greys, total = sprite_colours(pixels)
    if coloured and (coloured[0][1] >= FIRST_SHARE * total or not greys):
        s1 = coloured[0]
    elif greys:
        s1 = ([g for g in greys if g[2][0] <= 0.93] or greys)[0]
    else:
        return (0.55, 0.0, 0.0), None
    for f in coloured:
        if f is not s1 and f[1] >= 0.03 * total and (s1 not in coloured or hue_gap(f[2][2], s1[2][2]) >= 35):
            return s1[2], f[2]
    return s1[2], None


def _clamp(x, lo, hi):
    return max(lo, min(hi, x))


def palettes(pixels) -> dict:
    """{light, dark}, each {bg, card, text, mine, mineText, theirs, theirsText, accent}, from (r, g, b, a) pixels"""
    (L1, C1, h1), s2 = pick(pixels)
    C1 = min(C1, CHROMA_MAX)
    L2, C2, h2 = s2 if s2 else (L1, C1, h1)
    C2 = min(C2, CHROMA_MAX)
    f1, f2 = _clamp(C1 / 0.02, 0, 1), _clamp(C2 / 0.02, 0, 1)   # a grey stays grey: no tint where there is no hue

    def make(light: bool) -> dict:
        bg = to_hex(from_lch(0.965 if light else 0.19, _clamp(C1 * 0.2, 0.012 * f1, 0.035), h1))
        card = to_hex(from_lch(0.925 if light else 0.25, _clamp(C1 * 0.3, 0.02 * f1, 0.06), h1))
        text = fit_lightness(0.22 if light else 0.94, min(C1 * 0.3, 0.04), h1, [bg, card])
        accent = fit_lightness(_clamp(L1, 0.35, 0.55) if light else _clamp(L1, 0.68, 0.85), C1, h1, [bg, card])
        mine = to_hex(from_lch(_clamp(L1, 0.42, 0.7) if light else _clamp(L1, 0.4, 0.68), C1, h1))
        want_light = contrast("#ffffff", mine) >= contrast("#000000", mine)
        mine_text = fit_lightness(0.97 if want_light else 0.14, min(C1 * 0.2, 0.03), h1, [mine])
        theirs = to_hex(from_lch(0.9 if light else 0.31, _clamp(C2 * 0.3, 0.025 * f2, 0.07), h2))
        theirs_text = fit_lightness(0.22 if light else 0.94, min(C2 * 0.3, 0.04), h2, [theirs])
        return {"bg": bg, "card": card, "text": text, "mine": mine, "mineText": mine_text, "theirs": theirs,
                "theirsText": theirs_text, "accent": accent}

    return {"light": make(True), "dark": make(False)}


# ---- reading the sources --------------------------------------------------------------------------------------------
class Refusal(Exception):
    pass


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")


def load_pixels(path: Path):
    from PIL import Image   # the tool's one import beyond the standard library
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    px = list(im.getdata())
    corners = {px[0], px[w - 1], px[(h - 1) * w], px[h * w - 1]}
    if len(corners) == 1 and px[0][3] == 255:    # a flat opaque background is not part of the creature
        bg = px[0]
        px = [(0, 0, 0, 0) if p == bg else p for p in px]
    return px


def dump_lines(obj) -> bytes:
    """one entry a line, so that a change is a line in a diff"""
    if isinstance(obj, list):
        body = ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in obj)
        return ("[\n" + body + "\n]\n").encode("utf-8")
    body = ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in obj.items())
    return ("{\n" + body + "\n}\n").encode("utf-8")


# a line of gbasprite.py's TYPE_COLOR:   "FLYING":   (206,  70,  70),   # VECTOR   -- sanguine, red, air
TYPE_LINE = re.compile(r'^\s*"[A-Z]+":\s*\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\),\s*#\s*([A-Z]+)\b', re.M)


def type_colours(daemons: Path) -> dict:
    src = daemons / "tools/gbasprite.py"
    text = src.read_text(encoding="utf-8")
    m = re.search(r"^TYPE_COLOR = \{([\s\S]*?)^\}", text, re.M)
    if not m:
        raise Refusal("DAEMONS tools/gbasprite.py has no TYPE_COLOR table: look at it, then at type_colours()")
    out = {ours: "#%02x%02x%02x" % (int(r), int(g), int(b)) for r, g, b, ours in TYPE_LINE.findall(m.group(1))}
    if len(out) < 17:
        raise Refusal("gbasprite.py's TYPE_COLOR gave %d types, not 17 or more: look at it" % len(out))
    return dict(sorted(out.items()))


def sayable(source: Path) -> bytes:
    rel = "server/src/machine/say.ts"
    text = (source / rel).read_text(encoding="utf-8")
    m = re.search(r"^export function sayable\(text: string\): string \{[\s\S]*?^\}[ \t]*$", text, re.M)
    if not m:
        raise Refusal("the companion's %s no longer has sayable() as this tool cuts it: look at it" % rel)
    return ("// Generated by tools/copy_daemons.py from daemons-companion's %s -- never edit; run the tool.\n"
            "// DAEMONS is said DAY-mons: every line handed to a voice goes through this first.\n" % rel
            + m.group(0) + "\n").encode("utf-8")


APP_PICTURES = {"callow": "callow_icon.png"}


def build(source: Path, daemons: Path, expect: int = EXPECT) -> dict:
    """{path relative to the repo: bytes} -- everything this tool owns, made in memory from the sources"""
    server = source / "server"
    species = json.loads((server / "data/species.json").read_text(encoding="utf-8"))
    kept = sorted((k for k, v in species.items() if str(v.get("said") or "").strip()), key=int)
    if len(kept) != expect:
        raise Refusal("found %d daemons with words of their own among %d rows, not %d: the source is not what this tool was written for"
                      % (len(kept), len(species), expect))
    colours = type_colours(daemons)
    out, rows = {}, []
    for k in kept:
        v = species[k]
        art = server / "data/art" / (slug(v["name"]) + ".png")
        if not art.is_file():
            raise Refusal("%s (#%s) has no sprite at %s" % (v["name"], k, art.relative_to(source)))
        unknown = [t for t in v["types"] if t not in TYPE_TRAITS]
        if unknown:
            raise Refusal("%s has a type with no row in TYPE_TRAITS: %s" % (v["name"], ", ".join(unknown)))
        uncoloured = [t for t in v["types"] if t not in colours]
        if uncoloured:
            raise Refusal("%s has a type with no colour in gbasprite.py: %s" % (v["name"], ", ".join(uncoloured)))
        out["%s/sprites/%s.png" % (DATA, k)] = art.read_bytes()
        rows.append({"id": int(k), "name": v["name"], "types": v["types"], "category": v["category"],
                     "entry": " ".join(v["entry"]["CONTENT"].split()), "said": v["said"], "sprite": "sprites/%s.png" % k,
                     "palette": palettes(load_pixels(art)), "base": {"p": base_traits(v["types"])}})
    out[DATA + "/daemons.json"] = dump_lines(rows)
    out[DATA + "/sprites.ts"] = (
        "// Generated by tools/copy_daemons.py -- never edit. React Native needs each image named by a static require.\n"
        "export const SPRITES: Record<number, number> = {\n"
        + "".join('  %s: require("./sprites/%s.png"),\n' % (k, k) for k in kept) + "};\n").encode("utf-8")
    out[DATA + "/types.json"] = dump_lines(colours)
    out[DATA + "/sayable.ts"] = sayable(source)
    # the CALLOW SCHOOL design (2026-12-20): an app whose icon is a picture of its own, not a daemon -- CALLOW's is THE
    # SCHOLAR at the board, drawn in DAEMONS by tools/gencallowicon.py
    pictures = {}
    for app, name in APP_PICTURES.items():
        art = daemons / "gfx/apps" / name
        if not art.is_file():
            raise Refusal("%s's icon picture is not at %s" % (app, art))
        out["%s/apps/%s.png" % (DATA, app)] = art.read_bytes()
        pictures[app] = "./apps/%s.png" % app
    out[DATA + "/apps.ts"] = (
        "// Generated by tools/copy_daemons.py -- never edit. An app's icon picture, where it is not a daemon.\n"
        "export const APP_PICTURES: Record<string, number> = {\n"
        + "".join('  %s: require("%s"),\n' % (a, p) for a, p in pictures.items()) + "};\n").encode("utf-8")
    return out


def check_numbers(repo: Path, want: dict, renamed) -> None:
    """A daemon's number is how every app keeps it (a chosen avatar, a teacher, a post): it must go on meaning that daemon."""
    at = repo / DATA / "daemons.json"
    if not at.is_file():
        return
    try:
        before = {r["id"]: r["name"] for r in json.loads(at.read_text(encoding="utf-8"))}
    except (OSError, ValueError, KeyError, TypeError):
        raise Refusal("%s/daemons.json can't be read, so whether a number now means another daemon can't be told. Put it back from git." % DATA)
    after = {r["id"]: r["name"] for r in json.loads(want[DATA + "/daemons.json"])}
    wrong = [(i, name, after.get(i)) for i, name in sorted(before.items()) if after.get(i) != name and i not in renamed]
    if wrong:
        raise Refusal("these numbers would mean another daemon:\n"
                      + "".join("  %d is %s, and would be %s\n" % (i, was, now or "nobody") for i, was, now in wrong)
                      + "If it is the same daemon by a new name (or is meant to go), say so for each: --renamed %d" % wrong[0][0])


# ---- the secrets scan -----------------------------------------------------------------------------------------------
def find_patterns(path=None):
    """[(label, regex)] from the private patterns file, or None where it is not (a fresh clone, CI, a stranger's machine)"""
    p = Path(path) if path else Path(os.environ.get("DAEMONS_SECRETS_PATTERNS") or Path.home() / "Projects/DAEMONS/docs/private/secrets_patterns.txt")
    if not p.is_file():
        return None
    out, label = [], "SECRETS"
    for raw in p.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("## "):
            label = line[3:].strip()
        elif not line.startswith("#"):
            out.append((label, re.compile(line)))
    return out


def scan(name: str, text: str, patterns) -> list:
    return [(name, i) for i, line in enumerate(text.splitlines(), 1) if any(rx.search(line) for _, rx in patterns)]


def secrets_hits(root: Path, files, patterns) -> list:
    """[(file relative to root, row)] -- where a pattern matched; never what it matched"""
    hits = []
    for f in files:
        f = Path(f)
        if f.is_file():
            hits += scan(str(f.relative_to(root)), f.read_text(encoding="utf-8", errors="replace"), patterns)
    return hits


TEXT = {".json", ".ts", ".md", ".py", ".txt"}


# ---- the command ----------------------------------------------------------------------------------------------------
def owned_on_disk(repo: Path) -> set:
    base = repo / DATA / "sprites"
    return {p.relative_to(repo).as_posix() for p in sorted(base.glob("*")) if p.is_file()} if base.is_dir() else set()


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Copy the daemon cast from daemons-companion and DAEMONS, and check the copies are current.")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="say what is stale, change nothing (default)")
    mode.add_argument("--write", action="store_true", help="make the copies current")
    ap.add_argument("--source", help="the daemons-companion checkout (default $DAEMONS_COMPANION, then ~/Projects/daemons-companion)")
    ap.add_argument("--daemons", help="the DAEMONS checkout (default $DAEMONS_ROOT, then ~/Projects/DAEMONS)")
    ap.add_argument("--repo", default=str(REPO), help="this repository (default: where this tool is)")
    ap.add_argument("--expect", type=int, default=EXPECT, help="how many daemons the source must hold (399)")
    ap.add_argument("--patterns", help="the secrets patterns file (default: the author's private one, if present)")
    ap.add_argument("--renamed", type=int, action="append", default=[], metavar="NUMBER", help="this number's new name is meant: it is the same daemon")
    a = ap.parse_args(argv)
    repo = Path(a.repo)
    source = Path(a.source or os.environ.get("DAEMONS_COMPANION") or Path.home() / "Projects/daemons-companion")
    daemons = Path(a.daemons or os.environ.get("DAEMONS_ROOT") or Path.home() / "Projects/DAEMONS")
    for need in (source / "server/data/species.json", daemons / "tools/gbasprite.py"):
        if not need.is_file():
            print("copy_daemons: a source checkout is not here (looked for %s). Nothing was checked, so this is neither a pass nor "
                  "a failure; run it where daemons-companion and DAEMONS are, or give --source and --daemons. Exit 2." % need)
            return 2
    try:
        want = build(source, daemons, a.expect)
        check_numbers(repo, want, a.renamed)
        patterns = find_patterns(a.patterns)
        if patterns is None:
            print("copy_daemons: no secrets patterns file on this machine, so the secrets scan was skipped (it proves nothing here).")
        else:
            hits = []
            for rel, data in want.items():
                if Path(rel).suffix in TEXT:
                    hits += scan(rel, data.decode("utf-8"), patterns)
            if hits:
                print("copy_daemons: REFUSED, a secrets pattern matched what would be written (nothing is shown of it):")
                for name, row in hits[:20]:
                    print("  %s, row %d" % (name, row))
                return 3
    except Refusal as e:
        print("copy_daemons: refused: %s" % e)
        return 3
    stale = []
    for rel, data in want.items():
        p = repo / rel
        if not p.is_file():
            stale.append((rel, "missing"))
        elif p.read_bytes() != data:
            stale.append((rel, "differs"))
    stale += [(rel, "not from the source") for rel in sorted(owned_on_disk(repo) - set(want))]
    if a.write:
        for rel, why in stale:
            p = repo / rel
            if why == "not from the source":
                p.unlink()
            else:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(want[rel])
        print("copy_daemons: wrote %d of %d files (%d daemons)." % (len([s for s in stale if s[1] != "not from the source"]), len(want), a.expect))
        return 0
    if stale:
        print("copy_daemons: STALE, %d of %d files are not what the sources give now:" % (len(stale), len(want)))
        for rel, why in stale[:25]:
            print("  %s (%s)" % (rel, why))
        if len(stale) > 25:
            print("  ... and %d more" % (len(stale) - 25))
        print("Run: python3 tools/copy_daemons.py --write")
        return 1
    print("copy_daemons: current (%d files, %d daemons)." % (len(want), a.expect))
    return 0


if __name__ == "__main__":
    sys.exit(main())
