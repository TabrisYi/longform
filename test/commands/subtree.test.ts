import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IndentedScene, MultipleSceneDraft } from "src/model/types";

const { selectedDraft, noticeSpy, draftsUpdateSpy } = vi.hoisted(() => ({
  selectedDraft: { set: vi.fn(), update: vi.fn(), subscribe: vi.fn() },
  noticeSpy: vi.fn(),
  draftsUpdateSpy: vi.fn(),
}));

vi.mock("src/model/stores", () => ({
  drafts: { set: vi.fn(), update: draftsUpdateSpy, subscribe: vi.fn() },
  selectedDraft,
}));
vi.mock("obsidian", () => ({ Notice: noticeSpy }));
vi.mock("src/i18n", () => ({
  t: (key: string) => key,
}));

import { moveSceneSubtree } from "src/commands/subtree";

const scenes = (): IndentedScene[] => [
  { title: "Act 1", indent: 0 },
  { title: "Ch 1", indent: 1 },
  { title: "Act 2", indent: 0 },
  { title: "Ch 2", indent: 1 },
  { title: "Act 3", indent: 0 },
  { title: "Ch 3", indent: 1 },
];

function setSelected(list: IndentedScene[]): MultipleSceneDraft {
  const draft = {
    format: "scenes",
    title: "Test",
    vaultPath: "Test/Test.md",
    sceneFolder: "scenes",
    scenes: list,
    ignoredFiles: [],
    unknownFiles: [],
  } as MultipleSceneDraft;
  // svelte/store get() uses .subscribe with a synchronous callback.
  selectedDraft.subscribe.mockImplementation((run: (v: unknown) => void) => {
    run(draft);
    return function unsubscribe(): void {
      return undefined;
    };
  });
  return draft;
}

function updatedScenes(draft: MultipleSceneDraft): IndentedScene[] {
  const updateDrafts = draftsUpdateSpy.mock.calls[0][0] as (
    items: MultipleSceneDraft[]
  ) => MultipleSceneDraft[];
  return updateDrafts([draft])[0].scenes;
}

describe("moveSceneSubtree (issue #336 context menu)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("moves the right-clicked chapter, not always the first one", () => {
    const draft = setSelected(scenes());
    // Right-click "Act 3" and move it up: old bug climbed root to 0 and did nothing.
    const ok = moveSceneSubtree("Act 3", -1);
    expect(ok).toBe(true);
    expect(draftsUpdateSpy).toHaveBeenCalled();
    const written = updatedScenes(draft);
    expect(written.map((scene) => scene.title)).toEqual([
      "Act 1",
      "Ch 1",
      "Act 3",
      "Ch 3",
      "Act 2",
      "Ch 2",
    ]);
  });

  it("moves a nested parent together with all of its descendants", () => {
    const draft = setSelected([
      { title: "Act 1", indent: 0 },
      { title: "Ch 1", indent: 1 },
      { title: "S 1a", indent: 2 },
      { title: "Act 2", indent: 0 },
    ]);
    const ok = moveSceneSubtree("Ch 1", 1);
    expect(ok).toBe(true);
    const written = updatedScenes(draft);
    expect(written.map((scene) => scene.title)).toEqual([
      "Act 1",
      "Act 2",
      "Ch 1",
      "S 1a",
    ]);
    expect(written[2].indent).toBe(1);
    expect(written[3].indent).toBe(2);
  });

  it("returns false at a boundary without writing", () => {
    setSelected(scenes());
    expect(moveSceneSubtree("Act 1", -1)).toBe(false);
    expect(draftsUpdateSpy).not.toHaveBeenCalled();
  });

  it("ignores a title that is not in the selected draft", () => {
    setSelected(scenes());
    expect(moveSceneSubtree("Missing", -1)).toBe(false);
    expect(draftsUpdateSpy).not.toHaveBeenCalled();
  });
});
