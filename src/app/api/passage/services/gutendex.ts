/**
 * Blackout's Gutendex service.
 * Retrieves book information and checks which books are available as plain text.
 */

import {
  BOOK_TEXT_FORMAT,
  GUTENDEX_API_URL,
  REQUEST_TIMEOUT,
} from "../constants";

import type { GutenbergBook } from "../types";

/**
 * Checks whether a book has a numeric ID, a title, and a plain-text download URL.
 *
 * @param bookData - The book data returned by Gutendex.
 * @returns True if the book meets these requirements, otherwise false.
 */
function isSupportedBook(bookData: unknown): bookData is GutenbergBook {
  if (typeof bookData !== "object" || bookData === null) {
    return false;
  }

  const book = bookData as Partial<GutenbergBook>;

  return (
    typeof book.id === "number" &&
    typeof book.title === "string" &&
    typeof book.formats === "object" &&
    book.formats !== null &&
    typeof book.formats[BOOK_TEXT_FORMAT] === "string" &&
    book.formats[BOOK_TEXT_FORMAT].trim().length > 0
  );
}

/**
 * Retrieves English-language books that are available as plain text.
 *
 * @returns A list of books with plain-text downloads.
 * @throws If the request fails, the response is invalid, or no suitable books are found.
 */
export async function fetchBooks(): Promise<GutenbergBook[]> {
  const response = await fetch(GUTENDEX_API_URL, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  if (!response.ok) {
    throw new Error(`Gutendex request failed: ${response.status}`);
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Gutendex returned an unexpected content type.");
  }

  const data: unknown = await response.json();

  if (
    typeof data !== "object" ||
    data === null ||
    !("results" in data) ||
    !Array.isArray(data.results)
  ) {
    throw new Error("Gutendex returned invalid book metadata.");
  }

  const books = data.results.filter(isSupportedBook);

  if (books.length === 0) {
    throw new Error("No supported books were found.");
  }

  return books;
}
