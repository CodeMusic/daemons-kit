import { describe, expect, test } from "vitest";
import { MOODS } from "../src/cast";
import { BOARD_LINES, SUITE, boardLines, daemonLook, emptyLook, iconLook, moreAppsLook, sheetLook } from "../src/components/looks";

// what each component draws, held as snapshots: a change to a look is a change in the snapshot, read in review
describe("looks", () => {
  test("<Daemon>", () => {
    expect(daemonLook(1)).toMatchSnapshot();
    expect(daemonLook(16, { size: 96, mood: "glad", scheme: "dark" })).toMatchSnapshot();
    expect(daemonLook(7, { named: false, mood: "yikes" })?.name_).toBeNull();
    expect(daemonLook(7, { mood: "yikes" })?.spoken).not.toMatch(/feeling/);
    expect(daemonLook(7, { mood: "yikes", feeling: "afraid" })?.spoken).toMatch(/, feeling afraid$/);
    expect(daemonLook(100000)).toBeNull();
    for (const m of MOODS) expect(daemonLook(255, { mood: m })?.spoken).not.toMatch(/daemon/i);
  });
  test("<Sheet>: paper and board", () => {
    expect(sheetLook("paper")).toMatchSnapshot();
    expect(sheetLook("paper", "dark")).toMatchSnapshot();
    expect(sheetLook("board")).toEqual(sheetLook("board", "dark"));
    expect(boardLines(["one", " ", "two", "three", "four", "five", "six"])).toHaveLength(BOARD_LINES);
  });
  test("<AppIcon>: one frame, each app's daemon on its type colour", () => {
    for (const a of SUITE) expect(iconLook(a.id)).toMatchSnapshot(a.id);
    const frames = new Set(SUITE.map((a) => iconLook(a.id).frame));
    expect(frames.size).toBe(1);
  });
  test("<MoreApps>: every other app, PRAXIS soon (card F)", () => {
    const l = moreAppsLook("callow");
    expect(l.apps.map((a) => a.id)).not.toContain("callow");
    expect(l.apps).toHaveLength(SUITE.length - 1);
    expect(l.apps.find((a) => a.id === "praxis")?.open).toBe("soon");
    expect(l).toMatchSnapshot();
  });
  test("<Empty>: the same place, the same picture; CALLOW's on the board", () => {
    expect(emptyLook("comms", "inbox", "No letters yet.")).toEqual(emptyLook("comms", "inbox", "No letters yet."));
    expect(emptyLook("callow", "courses", "No courses yet.").sheet).toBe("board");
    expect(emptyLook("daebook", "feed", "Nothing yet.")).toMatchSnapshot();
  });
});
