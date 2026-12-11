import { Notice } from "obsidian";
import { get } from "svelte/store";

import type { IndentedScene, MultipleSceneDraft } from "src/model/types";
import { drafts, selectedDraft } from "src/model/stores";
import { shiftSubtree } from "src/model/scene-tree-utils";
import { t } from "src/i18n";

/**
 * Issue #336: move a scene together with all of its descendants. The clicked
 * scene is the subtree root — no ancestor climbing.
 *
 * The previous implementation climbed backwards with
 * `scenes[root - 1].indent >= baseIndent`, which is always true for a
 * top-level (indent 0) scene because every indent is >= 0. That meant every
 * right-click targeted the very first scene, and moving the first scene up
 * did nothing at all. Operating directly on the clicked scene fixes both.
 *
 * Kept out of the command palette on purpose (issue #336 follow-up): this is
 * an occasional operation and is exposed through the scene context menu.
 */
export function moveSceneSubtree(
  sceneTitle: string,
  direction: -1 | 1
): boolean {
  const draft = get(selectedDraft) as MultipleSceneDraft | null;
  if (!draft || draft.format !== "scenes") return false;

  const index = draft.scenes.findIndex((s) => s.title === sceneTitle);
  if (index < 0) return false;

  const moved = shiftSubtree(draft.scenes, index, direction);
  if (!moved) return false;

  drafts.update((allDrafts) =>
    allDrafts.map((item) =>
      item.vaultPath === draft.vaultPath && item.format === "scenes"
        ? { ...item, scenes: moved as IndentedScene[] }
        : item
    )
  );
  new Notice(
    direction === -1
      ? t("Moved chapter up with its scenes")
      : t("Moved chapter down with its scenes")
  );
  return true;
}
