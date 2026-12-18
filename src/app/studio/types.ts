/**
 * Blackout's shared types for the Studio page.
 * Defines types used across Studio components, hooks, and utilities.
 */

export type StudioTool = "select" | "draw";

export type Point = {
  x: number;
  y: number;
};

export type Stroke = {
  points: Point[];
  color: string;
  size: number;
};

export type DrawingData = {
  width: number;
  height: number;
  strokes: Stroke[];
};

export type StudioSnapshot = {
  /** The positions of the blacked-out words. */
  blackedOut: Set<number>;
  /** The drawing strokes in the snapshot. */
  strokes: Stroke[];
};

export type PoemState = {
  /** The poem's title. */
  title: string;
  /** The passage used to create the poem. */
  passage: string;
  /** The positions of the blacked-out words. */
  blackedOut: Set<number>;
  /** The drawing strokes added to the poem. */
  strokes: Stroke[];
};
