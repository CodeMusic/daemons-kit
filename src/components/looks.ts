// What each component draws, worked out without React (the apps plan, stage 1.3): colours, sizes, words and which sprite.
// The .tsx components only lay these out, so a test can hold every look in a snapshot without a phone. Every word DRAFT.
import { FACES, daemon, sayable, typeColour, type Mood, type Scheme } from "../cast";

// ---- <Daemon>: the sprite on its type colour, a ring of its second type, its mood face, its name -------------------------
export type DaemonLook = {
  id: number; name: string; size: number; disc: string; ring: string; ringWidth: number;
  face: { mood: Mood; colour: string; size: number } | null;
  name_: { text: string; colour: string } | null;
  /** what a screen reader says: through sayable(), so DAEMONS is said DAY-mons */
  spoken: string;
};
/** `feeling` is the word for how it feels, as the site sends it (T-831): only that is said aloud. A face is a reaction's, and
 *  one serves several moods ("yikes" is afraid), so a face alone is drawn and never named. */
export function daemonLook(id: number, o: { size?: number; mood?: Mood | null; feeling?: string | null; named?: boolean; scheme?: Scheme } = {}): DaemonLook | null {
  const d = daemon(id);
  if (!d) return null;
  const size = o.size ?? 64, [first, second] = d.types;
  const face = o.mood ? { mood: o.mood, colour: FACES[o.mood].colour, size: Math.max(14, Math.round(size * 0.34)) } : null;
  return {
    id, name: d.name, size, disc: typeColour(first), ring: typeColour(second ?? first), ringWidth: Math.max(2, Math.round(size / 16)), face,
    name_: o.named === false ? null : { text: d.name, colour: (o.scheme ?? "light") === "light" ? "#1a1a1a" : "#f2f2f2" },
    spoken: sayable(`${d.name}, a ${d.types.join(" and ").toLowerCase()} daemon${o.feeling ? `, feeling ${o.feeling}` : ""}`),
  };
}

// ---- <Sheet>: the house's paper, and the chalk board (CALLOW SCHOOL's "THE BOARD, THEN THE BOOK") -----------------------
export type SheetKind = "paper" | "board";
export type SheetLook = { kind: SheetKind; bg: string; ink: string; rule: string; edge: string; font: "house" | "chalk"; radius: number; padding: number };
export const SHEETS: Readonly<Record<SheetKind, Record<Scheme, SheetLook>>> = {
  paper: {
    light: { kind: "paper", bg: "#f4efe2", ink: "#222222", rule: "#d9cfb8", edge: "#e3dbc6", font: "house", radius: 9, padding: 16 },
    dark: { kind: "paper", bg: "#2a2722", ink: "#efe8d8", rule: "#4a443a", edge: "#3a352d", font: "house", radius: 9, padding: 16 },
  },
  // a board looks the same by day and night: it is a board
  board: {
    light: { kind: "board", bg: "#23332b", ink: "#eef0e6", rule: "#3d5246", edge: "#7a5a3a", font: "chalk", radius: 4, padding: 18 },
    dark: { kind: "board", bg: "#23332b", ink: "#eef0e6", rule: "#3d5246", edge: "#7a5a3a", font: "chalk", radius: 4, padding: 18 },
  },
};
export const sheetLook = (kind: SheetKind, scheme: Scheme = "light"): SheetLook => SHEETS[kind][scheme];
/** the board holds the topic in five short lines of chalk, readable from the back of the room (spec 8.3) */
export const BOARD_LINES = 5;
export function boardLines(lines: readonly string[]): string[] {
  return lines.map((l) => l.trim()).filter(Boolean).slice(0, BOARD_LINES);
}

// ---- the suite: each app, its face (DRAFT, the user's to change) and where it is ----------------------------------------
export type AppId = "companion" | "tiiny" | "daebook" | "callow" | "comms" | "praxis";
export type SuiteApp = {
  id: AppId; name: string; face: number; says: string;
  /** the app's own link scheme, to open it when it is on the phone */
  scheme: string;
  /** its App Store page, once it has one */
  store: string | null;
  /** PRAXIS waits for Redmine's cut-over (card F); the others are being built */
  soon: boolean;
  /** an icon that is a picture of its own, not the face on its type colour (CALLOW: THE SCHOLAR at the board, 2026-12-20) */
  picture?: boolean;
};
export const SUITE: readonly SuiteApp[] = [
  { id: "companion", name: "DAEMONS COMPANION", face: 1, says: "your goals, with a daemon", scheme: "daemons-companion://", store: null, soon: false },
  { id: "tiiny", name: "TIINY DAEMONS", face: 50, says: "your Tiiny, from anywhere", scheme: "tiiny-daemons://", store: null, soon: false },
  { id: "daebook", name: "DAEBOOK", face: 7, says: "the daemons' lives, off and on the clock", scheme: "daebook://", store: null, soon: false },
  { id: "callow", name: "CALLOW SCHOOL", face: 255, says: "courses, taught the house way", scheme: "daemons-callow://", store: null, soon: false, picture: true },
  { id: "comms", name: "COMMS", face: 16, says: "Fields and D-MAIL", scheme: "daemons-comms://", store: null, soon: false },
  { id: "praxis", name: "PRAXIS", face: 58, says: "the house's tickets", scheme: "daemons-praxis://", store: null, soon: true },
];
export const suiteApp = (id: AppId): SuiteApp => SUITE.find((a) => a.id === id)!;

// ---- <AppIcon>: one frame for every app (DAEBOOK plan 7.3): the app's daemon on its type colour --------------------------
export type IconLook = { size: number; corner: number; field: string; frame: string; frameWidth: number; face: number; spriteSize: number; band: string; label: string;
                         /** the app's own picture fills the icon, frame and all (data/apps.ts), in place of face, field and band */ picture: AppId | null };
export function iconLook(id: AppId, size = 1024): IconLook {
  const a = suiteApp(id), d = daemon(a.face)!;
  return {
    size, corner: Math.round(size * 0.2237), field: typeColour(d.types[0]), frame: "#f4efe2", frameWidth: Math.round(size * 0.055),
    face: a.face, spriteSize: Math.round(size * 0.72), band: typeColour(d.types[1] ?? d.types[0]), label: a.name,
    picture: a.picture ? a.id : null,
  };
}

// ---- <MoreApps>: the MORE DAEMONS APPS row --------------------------------------------------------------------------------
export type MoreAppsLook = { title: string; apps: { id: AppId; name: string; face: number; says: string; open: "store" | "soon" | "none"; url: string | null }[] };
export function moreAppsLook(here: AppId): MoreAppsLook {
  return {
    title: "MORE DAEMONS APPS",
    apps: SUITE.filter((a) => a.id !== here).map((a) => ({
      id: a.id, name: a.name, face: a.face, says: a.says,
      open: a.soon ? "soon" : a.store ? "store" : "none", url: a.soon ? null : a.store,
    })),
  };
}

// ---- <Empty>: an empty list shows a daemon doing something, never stock art ---------------------------------------------
export type EmptyLook = { face: number; doing: string; words: string; sheet: SheetKind };
const DOING = ["asleep at a desk", "reading", "waiting by a post box", "tidying the shelves", "looking out of the window"];
/** the same app, the same empty place, the same picture: chosen by the place's name, not at random */
export function emptyLook(here: AppId, place: string, words: string): EmptyLook {
  let h = 0;
  for (const c of place) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { face: suiteApp(here).face, doing: DOING[h % DOING.length], words, sheet: here === "callow" ? "board" : "paper" };
}
