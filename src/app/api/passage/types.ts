/**
 * Blackout's shared types for the passage API.
 * Defines the structure of book data returned by Gutendex.
 */

export type GutenbergBook = {
  /** The book's unique ID. */
  id: number;

  /** The title of the book. */
  title: string;

  /** Available file formats and their download URLs. */
  formats: Record<string, string>;
};
