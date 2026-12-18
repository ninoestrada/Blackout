/**
 * Tests for Blackout's passage extraction utility.
 * Covers passage length, starting positions, whitespace, and invalid input.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import extractPassage from "../utils/extractPassage";

describe("extractPassage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /* ---------------------------------------- Extracting Passages ---------------------------------------- */

  it("extracts a passage containing the requested number of words", () => {
    const bookText = Array(500).fill("word").join(" ");

    const passage = extractPassage(bookText, 200);

    expect(passage.split(" ")).toHaveLength(200);
  });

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

  /* ---------------------------------------- Invalid Input ---------------------------------------- */

  it("rejects book text with insufficient words", () => {
    expect(() => extractPassage("one two", 3)).toThrow(
      "Book contains insufficient text.",
    );
  });

  it.each([0, 2.5])("rejects an invalid word count of %s", (wordCount) => {
    expect(() => extractPassage("one two three", wordCount)).toThrow(
      "Passage length must be a positive integer.",
    );
  });
});
