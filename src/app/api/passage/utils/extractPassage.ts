/**
 * Blackout's passage extraction utility.
 * Selects a random section of book text based on the requested word count.
 */

/**
 * Selects a random passage from a book.
 *
 * @param bookText - The full text of the book.
 * @param wordCount - The number of words in the passage.
 * @returns The selected passage.
 * @throws If the word count is invalid or the book does not contain enough words.
 */
export default function extractPassage(
  bookText: string,
  wordCount: number,
): string {
  if (!Number.isInteger(wordCount) || wordCount <= 0) {
    throw new Error("Passage length must be a positive integer.");
  }

  const words = bookText.trim().split(/\s+/).filter(Boolean);

  if (words.length < wordCount) {
    throw new Error("Book contains insufficient text.");
  }

  const maxStartIndex = words.length - wordCount;
  const startIndex = Math.floor(Math.random() * (maxStartIndex + 1));

  return words.slice(startIndex, startIndex + wordCount).join(" ");
}
