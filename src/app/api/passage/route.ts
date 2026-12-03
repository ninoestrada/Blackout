/**
 * Blackout's passage API.
 * Retrieves a random book from Project Gutenberg for use in the Studio.
 */

import { BOOK_TEXT_FORMAT, DEFAULT_PASSAGE_LENGTH } from "./constants";
import { fetchBooks } from "./services/gutendex";
import { fetchBookText } from "./services/gutenberg";
import extractPassage from "./utils/extractPassage";

/**
 * Selects a random English-language book and extracts a passage from its text.
 *
 * @returns A response containing the passage or an error message if the passage cannot be loaded.
 */
export async function GET() {
  try {
    const books = await fetchBooks();

    const randomBookIndex = Math.floor(Math.random() * books.length);
    const selectedBook = books[randomBookIndex];

    const bookTextUrl = selectedBook.formats[BOOK_TEXT_FORMAT];
    const bookText = await fetchBookText(bookTextUrl);

    const passage = extractPassage(bookText, DEFAULT_PASSAGE_LENGTH);

    return new Response(passage, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error) {
    console.error("Failed to load passage:", error);

    return new Response("Couldn't load a fragment.", {
      status: 502,
    });
  }
}
