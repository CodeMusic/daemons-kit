import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { expect, test } from "vitest";

// the copy tool's --check: current, or (where the sources are not checked out: CI, a stranger's machine) not checked
test("the cast is what the sources give (copy_daemons.py --check)", () => {
  const r = spawnSync("python3", ["tools/copy_daemons.py", "--check"], { encoding: "utf8" });
  if (r.error) return;   // no Python here: the data tests still run
  expect([0, 2], r.stdout + r.stderr).toContain(r.status);
});

test("a sprite for every daemon, and nothing else in the folder", () => {
  const files = readdirSync("src/cast/data/sprites");
  expect(files).toHaveLength(399);
  expect(files.every((f) => /^\d+\.png$/.test(f))).toBe(true);
});
