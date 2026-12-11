import type { IndentedScene } from "./types";

/**
 * Issue #336: treat a parent scene and all of its descendants as one movable
 * block. Scenes are stored as a flat list with an `indent` field; a subtree is
 * the contiguous run of scenes starting at `index` and ending just before the
 * next scene whose indent is <= the parent's indent.
 */
export function subtreeRange(
  scenes: IndentedScene[],
  index: number
): { start: number; end: number } {
  const parent = scenes[index];
  if (!parent) return { start: index, end: index };
  const baseIndent = parent.indent;
  let end = index + 1;
  while (end < scenes.length && scenes[end].indent > baseIndent) {
    end++;
  }
  return { start: index, end };
}

/**
 * Move a whole subtree from `fromIndex` so that it lands immediately before
 * the scene currently at `beforeIndex` (indices refer to the ORIGINAL array).
 * Returns a new array; internal relative order and indents are preserved.
 *
 * `beforeIndex` is interpreted after removing the source block, which makes
 * "move down past N scenes" intuitive for callers: pass the index of the
 * first scene that should follow the moved block in the final result.
 */
export function moveSubtree(
  scenes: IndentedScene[],
  fromIndex: number,
  beforeIndex: number
): IndentedScene[] {
  if (fromIndex < 0 || fromIndex >= scenes.length) return scenes.slice();
  const { start, end } = subtreeRange(scenes, fromIndex);
  const block = scenes.slice(start, end);

  // Remove the block, then compute the destination in the reduced array.
  const rest = scenes.slice(0, start).concat(scenes.slice(end));
  // If the original target was inside the removed block, clamp to insertion
  // point at the block's original position.
  let insertAt = beforeIndex;
  if (beforeIndex > start) {
    insertAt -= block.length;
  }
  if (beforeIndex > start && beforeIndex < end) {
    insertAt = start;
  }
  insertAt = Math.max(0, Math.min(insertAt, rest.length));

  return rest.slice(0, insertAt).concat(block, rest.slice(insertAt));
}

/**
 * Convenience: move a subtree up/down by one *sibling-scene* position.
 * Returns null when the move is not possible (already first/last, or the
 * destination would land inside the block itself).
 */
export function shiftSubtree(
  scenes: IndentedScene[],
  index: number,
  direction: -1 | 1
): IndentedScene[] | null {
  if (index < 0 || index >= scenes.length) return null;
  const { start, end } = subtreeRange(scenes, index);

  const baseIndent = scenes[index].indent;

  if (direction === -1) {
    // Find the previous sibling subtree (same or lesser indent) and move the
    // block before it. Walk back from the element preceding our block while
    // it is deeper than the base indent.
    let target = start - 1;
    if (target < 0) return null;
    while (target > 0 && scenes[target].indent > baseIndent) {
      target--;
    }
    return moveSubtree(scenes, start, target);
  }

  // direction === 1: insert after the following sibling's whole subtree.
  const target = end;
  if (target >= scenes.length) return null;
  const nextEnd = subtreeRange(scenes, target).end;
  // moveSubtree's beforeIndex is in the ORIGINAL array; inserting at nextEnd
  // places the block after the following subtree.
  return moveSubtree(scenes, start, nextEnd);
}
