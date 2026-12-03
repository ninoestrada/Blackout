/**
 * Tests for Blackout's passage extraction utility.
 * Covers different passage lengths, starting positions, and invalid input.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import extractPassage from "../utils/extractPassage";

describe("extractPassage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([200, 600, 1000])(
    "extracts a passage containing exactly %i words",
    (wordCount) => {
      const bookText = Array(1200).fill("word").join(" ");

      const passage = extractPassage(bookText, wordCount);

      expect(passage.split(" ")).toHaveLength(wordCount);
    },
  );

  it("returns the entire text when the word count matches", () => {
    const bookText = "one two three";

    expect(extractPassage(bookText, 3)).toBe(bookText);
  });

  it("allows a passage to start at the beginning of the text", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    expect(extractPassage("one two three four five", 3)).toBe("one two three");
  });

  it("allows a passage to end at the end of the text", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);

    expect(extractPassage("one two three four five", 3)).toBe(
      "three four five",
    );
  });

  it("normalizes whitespace between words", () => {
    const bookText = "  one\n two\t three  ";

    expect(extractPassage(bookText, 3)).toBe("one two three");
  });

  it("rejects empty book text", () => {
    expect(() => extractPassage("", 3)).toThrow(
      "Book contains insufficient text.",
    );
  });

  it("rejects book text containing only whitespace", () => {
    expect(() => extractPassage(" \n\t ", 3)).toThrow(
      "Book contains insufficient text.",
    );
  });

  it("rejects book text with insufficient words", () => {
    expect(() => extractPassage("one two", 3)).toThrow(
      "Book contains insufficient text.",
    );
  });

  it.each([0, -1, 2.5, NaN, Infinity])(
    "rejects an invalid word count of %s",
    (wordCount) => {
      expect(() => extractPassage("one two three", wordCount)).toThrow(
        "Passage length must be a positive integer.",
      );
    },
  );
});
