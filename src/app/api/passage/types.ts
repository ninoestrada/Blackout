/**
 * Blackout's shared types for the passage API.
 * Defines the structure of book and chapter data returned by Gutendex and Wikisource.
 */

export type GutenbergBook = {
  /** The book's unique ID. */
  id: number;

  /** The title of the book. */
  title: string;

  /** Available file formats and their download URLs. */
  formats: Record<string, string>;
};

export type WikisourceBook = {
  /** The book's unique page ID. */
  pageid: number;

  /** The title of the book. */
  title: string;
};

export type WikisourceChapter = {
  /** The chapter's unique page ID. */
  pageid: number;

  /** The title of the chapter. */
  title: string;
};
