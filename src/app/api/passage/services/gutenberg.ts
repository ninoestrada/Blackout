/**
 * Blackout's Project Gutenberg service.
 * Downloads books as plain text and checks that the returned text is valid.
 */

import { REQUEST_TIMEOUT } from "../constants";

/**
 * Downloads a book from Project Gutenberg as plain text.
 *
 * @param bookTextUrl - The URL used to download the book.
 * @returns The full text of the book.
 * @throws If the download fails or the response contains HTML, invalid content, or no text.
 */
export async function fetchBookText(bookTextUrl: string): Promise<string> {
  const url = new URL(bookTextUrl);

  if (
    url.protocol !== "https:" ||
    url.hostname !== "www.gutenberg.org" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    throw new Error("Invalid Gutenberg download URL.");
  }

  const response = await fetch(bookTextUrl, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(`Gutenberg request failed: ${response.status}`);
  }

  const contentType = response.headers.get("content-type");

  if (contentType?.split(";")[0].trim().toLowerCase() !== "text/plain") {
    throw new Error("Gutenberg returned an unexpected content type.");
  }

  const bookText = (await response.text()).trim();

  if (!bookText) {
    throw new Error("Gutenberg returned empty book text.");
  }

  if (/<(?:!doctype\s+html|html\b|head\b|body\b)/i.test(bookText)) {
    throw new Error("Gutenberg returned HTML instead of book text.");
  }

  return bookText;
}
