/**
 * Blackout's passage API.
 * Loads book passages from Project Gutenberg, Wikisource, or the backup collection.
 */

import { BOOK_TEXT_FORMAT, DEFAULT_PASSAGE_LENGTH } from "./constants";
import { fetchStoredBookText } from "./services/bookStorage";
import { fetchBooks } from "./services/gutendex";
import { fetchBookText } from "./services/gutenberg";
import { fetchWikisourceBookText } from "./services/wikisource";
import extractPassage from "./utils/extractPassage";

/**
 * Selects a random book and extracts a passage from its text.
 *
 * @returns A response containing the passage or an error message if the passage cannot be loaded.
 */
export async function GET() {
  try {
    let passage: string;

    try {
      const books = await fetchBooks();

      const randomBookIndex = Math.floor(Math.random() * books.length);
      const selectedBook = books[randomBookIndex];

      const bookTextUrl = selectedBook.formats[BOOK_TEXT_FORMAT];
      const bookText = await fetchBookText(bookTextUrl);

      passage = extractPassage(bookText, DEFAULT_PASSAGE_LENGTH);
    } catch (error) {
      console.warn("Failed to load Project Gutenberg book:", error);

      try {
        const bookText = await fetchWikisourceBookText();

        passage = extractPassage(bookText, DEFAULT_PASSAGE_LENGTH);
      } catch (error) {
        console.warn("Failed to load Wikisource book:", error);

        const bookText = await fetchStoredBookText();

        passage = extractPassage(bookText, DEFAULT_PASSAGE_LENGTH);
      }
    }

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
