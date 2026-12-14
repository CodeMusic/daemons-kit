// THE CAST (the apps plan, stage 1.2): every daemon, as every app draws it. The data is written by tools/copy_daemons.py
// from daemons-companion and DAEMONS and never edited here. A daemon's number is how every app keeps it: it never comes to
// mean another daemon (the tool refuses).
import rows from "./data/daemons.json";
import types from "./data/types.json";

export { sayable } from "./data/sayable";
export { FACES, MOODS, isMood, type Mood, type Face } from "./faces";

export type Colours = { bg: string; card: string; text: string; mine: string; mineText: string; theirs: string; theirsText: string; accent: string };
export type Scheme = "light" | "dark";
export type Daemon = {
  id: number; name: string; types: string[]; category: string; entry: string; said: string; sprite: string;
  palette: Record<Scheme, Colours>;
  /** five traits each -6..6, by type (DRAFT; the mind core works out the mood at rest from them) */
  base: { p: Record<"O" | "C" | "E" | "A" | "N", number> };
};

/** all 399, in the game's own order */
export const DAEMONS: readonly Daemon[] = rows as Daemon[];
const BY_ID = new Map(DAEMONS.map((d) => [d.id, d]));
const BY_NAME = new Map(DAEMONS.map((d) => [d.name, d]));

export const daemon = (id: number): Daemon | null => BY_ID.get(id) ?? null;
export const byName = (name: string): Daemon | null => BY_NAME.get(name.toUpperCase()) ?? null;

/** each type's colour, the game's own (gbasprite.py). A type no daemon has yet (ORACLE) is drawn in the house grey. */
export const TYPE_COLOURS: Readonly<Record<string, string>> = types;
export const HOUSE_GREY = "#4a4a4a";
export const typeColour = (type: string | undefined): string => (type && TYPE_COLOURS[type]) || HOUSE_GREY;

/** the colours a daemon's own screens are drawn in (its bubbles, its cards), every word readable on them */
export const palette = (id: number, scheme: Scheme = "light"): Colours | null => daemon(id)?.palette[scheme] ?? null;
