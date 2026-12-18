/**
 * Compares poems in Blackout.
 * Helps check for unsaved changes.
 */

import type { PoemState } from "../types";

/**
 * Checks if two poems have the same title, passage,
 * blacked-out words, and drawings.
 *
 * @param current - The current poem.
 * @param saved - The last saved version of the poem.
 * @returns True if the poems are the same, otherwise false.
 */
export default function arePoemsEqual(
  current: PoemState,
  saved: PoemState,
): boolean {
  return (
    current.title.trim() === saved.title.trim() &&
    current.passage === saved.passage &&
    current.blackedOut.size === saved.blackedOut.size &&
    Array.from(current.blackedOut).every((index) =>
      saved.blackedOut.has(index),
    ) &&
    JSON.stringify(current.strokes) === JSON.stringify(saved.strokes)
  );
}
