import { describe, expect, it } from "vitest";
import {
  moveSubtree,
  shiftSubtree,
  subtreeRange,
} from "src/model/scene-tree-utils";
import type { IndentedScene } from "src/model/types";

const tree = (): IndentedScene[] => [
  { title: "Act 1", indent: 0 },
  { title: "Ch 1", indent: 1 },
  { title: "S 1a", indent: 2 },
  { title: "S 1b", indent: 2 },
  { title: "Ch 2", indent: 1 },
  { title: "Act 2", indent: 0 },
  { title: "Ch 3", indent: 1 },
];

const titles = (s: IndentedScene[]) => s.map((x) => x.title);

describe("subtreeRange (issue #336)", () => {
  it("finds the full subtree of a nested parent", () => {
    expect(subtreeRange(tree(), 0)).toEqual({ start: 0, end: 5 });
    expect(subtreeRange(tree(), 1)).toEqual({ start: 1, end: 4 });
    expect(subtreeRange(tree(), 5)).toEqual({ start: 5, end: 7 });
  });
});

describe("shiftSubtree", () => {
  it("moves a whole chapter up with its scenes", () => {
    const moved = shiftSubtree(tree(), 4, -1); // Ch 2 up, before Ch 1
    expect(moved).not.toBeNull();
    expect(titles(moved ?? [])).toEqual([
      "Act 1",
      "Ch 2",
      "Ch 1",
      "S 1a",
      "S 1b",
      "Act 2",
      "Ch 3",
    ]);
    // indents preserved
    expect(moved?.[1].indent).toBe(1);
  });

  it("moves a whole act down with everything under it", () => {
    const moved = shiftSubtree(tree(), 0, 1); // Act 1 down past Act 2
    expect(moved).not.toBeNull();
    expect(titles(moved ?? [])).toEqual([
      "Act 2",
      "Ch 3",
      "Act 1",
      "Ch 1",
      "S 1a",
      "S 1b",
      "Ch 2",
    ]);
  });

  it("returns null when already at the boundary", () => {
    expect(shiftSubtree(tree(), 0, -1)).toBeNull();
    expect(shiftSubtree(tree(), 5, 1)).toBeNull();
  });
});

describe("moveSubtree", () => {
  it("preserves internal indents", () => {
    const moved = moveSubtree(tree(), 1, 5);
    const ch1 = moved.find((s) => s.title === "Ch 1");
    const s1a = moved.find((s) => s.title === "S 1a");
    expect(ch1?.indent).toBe(1);
    expect(s1a?.indent).toBe(2);
  });
});
