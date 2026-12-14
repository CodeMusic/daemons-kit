// The eight mood faces (decided 2026-12-13, SOCIAL's reactions): the same faces on the site (eudaimonia web/social.js,
// FACE and face()) and in every app. Drawn on a 24x24 grid: a disc of the mood's colour, two eyes, a mouth. Labels DRAFT.
export const MOODS = ["glad", "love", "proud", "wow", "ha", "sad", "mad", "yikes"] as const;
export type Mood = (typeof MOODS)[number];
export const isMood = (v: unknown): v is Mood => typeof v === "string" && (MOODS as readonly string[]).includes(v);

export type Face = {
  label: string; colour: string;
  /** eyes: two dots, unless a path is given (mad's brows, love's diamonds); drawn in INK */
  eyes: { dots: [number, number][] } | { path: string; stroke: boolean };
  mouth: string;
  /** a mouth filled in INK (ha, wow), else stroked */
  filled: boolean;
};
export const INK = "#111111";
const DOTS = { dots: [[9, 9.5], [15, 9.5]] as [number, number][] };

export const FACES: Readonly<Record<Mood, Face>> = {
  glad: { label: "glad", colour: "#e9c46a", eyes: DOTS, mouth: "M7 14q5 5 10 0", filled: false },
  love: { label: "love", colour: "#e88aa8", eyes: { path: "M8 9l1.5-1.5 1.5 1.5-1.5 1.5zM13 9l1.5-1.5 1.5 1.5-1.5 1.5z", stroke: false }, mouth: "M7 14q5 5 10 0", filled: false },
  proud: { label: "proud of you", colour: "#81b29a", eyes: DOTS, mouth: "M7 15q5 3 10 0", filled: false },
  wow: { label: "wow", colour: "#7cc0f0", eyes: DOTS, mouth: "M10 15a2 2.5 0 1 0 4 0a2 2.5 0 1 0 -4 0", filled: true },
  ha: { label: "ha", colour: "#f4a261", eyes: DOTS, mouth: "M7 13h10q-5 7-10 0", filled: true },
  sad: { label: "sad", colour: "#8aa1c8", eyes: DOTS, mouth: "M7 17q5 -4 10 0", filled: false },
  mad: { label: "mad", colour: "#e07a5f", eyes: { path: "M7 8l3 2M17 8l-3 2", stroke: true }, mouth: "M7 17q5 -3 10 0", filled: false },
  yikes: { label: "yikes", colour: "#b8a1e0", eyes: DOTS, mouth: "M8 16h8", filled: false },
};
