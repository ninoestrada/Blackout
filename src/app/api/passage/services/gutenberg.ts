/**
 * Blackout's Project Gutenberg service.
 * Downloads books as plain text and checks that the returned text is valid.
 */

import { REQUEST_TIMEOUT } from "../constants";

const MAX_REDIRECTS = 3;

/**
 * Checks whether a download URL belongs to Project Gutenberg.
 *
 * @param url - The URL to check.
 * @returns Whether the URL is allowed.
 */
function isAllowedUrl(url: URL): boolean {
  return (
    url.protocol === "https:" &&
    url.hostname === "www.gutenberg.org" &&
    url.port === "" &&
    url.username === "" &&
    url.password === ""
  );
}

/**
 * Downloads a book from Project Gutenberg as plain text.
 *
 * @param bookTextUrl - The URL used to download the book.
 * @returns The full text of the book.
 * @throws If the download fails or returns an unsafe redirect or invalid text.
 */
export async function fetchBookText(bookTextUrl: string): Promise<string> {
  let url = new URL(bookTextUrl);

  if (!isAllowedUrl(url)) {
    throw new Error("Invalid Gutenberg download URL.");
  }

  const signal = AbortSignal.timeout(REQUEST_TIMEOUT);
  let redirectCount = 0;

  let response = await fetch(url.href, {
    signal,
    redirect: "manual",
  });

  while ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get("location");

    if (!location || redirectCount >= MAX_REDIRECTS) {
      throw new Error("Gutenberg returned an invalid redirect.");
    }

    url = new URL(location, url);

    if (!isAllowedUrl(url)) {
      throw new Error("Invalid Gutenberg download URL.");
    }

    redirectCount += 1;

    response = await fetch(url.href, {
      signal,
      redirect: "manual",
    });
  }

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
