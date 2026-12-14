import { describe, expect, test } from "vitest";
import { DAEMONS, FACES, MOODS, TYPE_COLOURS, byName, daemon, palette, sayable, typeColour } from "../src/cast";

describe("the cast", () => {
  test("all 399, numbered as the game numbers them, each with a sprite and two palettes", () => {
    expect(DAEMONS.length).toBe(399);
    expect(new Set(DAEMONS.map((d) => d.id)).size).toBe(399);
    for (const d of DAEMONS) {
      expect(d.sprite).toBe(`sprites/${d.id}.png`);
      expect(Object.keys(d.palette).sort()).toEqual(["dark", "light"]);
    }
    expect(daemon(1)?.name).toBe("ROVERCUB");
    expect(byName("rovercub")?.id).toBe(1);
    expect(daemon(100000)).toBeNull();
  });
  test("every type a daemon has has the game's colour", () => {
    for (const d of DAEMONS) for (const t of d.types) expect(TYPE_COLOURS[t], `${d.name}'s ${t}`).toMatch(/^#[0-9a-f]{6}$/);
    expect(typeColour("ORACLE")).toBe("#4a4a4a");
    expect(palette(1, "dark")?.bg).toMatch(/^#/);
  });
  test("eight mood faces, each a colour and a word", () => {
    expect(MOODS.length).toBe(8);
    for (const m of MOODS) expect(FACES[m].colour).toMatch(/^#[0-9a-f]{6}$/);
  });
  test("sayable: DAEMONS is said DAY-mons", () => {
    expect(sayable("The daemons of DAEMONS")).toBe("The daymons of Daymons");
    expect(sayable("a daemon")).toBe("a daymon");
  });
});
