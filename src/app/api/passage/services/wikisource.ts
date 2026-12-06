/**
 * Blackout's Wikisource service.
 * Retrieves public-domain books and their chapters from Wikisource.
 */

import { load } from "cheerio";

import {
  REQUEST_TIMEOUT,
  WIKISOURCE_API_URL,
  WIKISOURCE_BOOK_QUERY,
  WIKISOURCE_USER_AGENT,
} from "../constants";
import type { WikisourceBook, WikisourceChapter } from "../types";

/* ---------------------------------------- Retrieving Books ---------------------------------------- */

/**
 * Retrieves public-domain novels from Wikisource.
 *
 * @returns A list of available books.
 * @throws If the request fails or no valid books are available.
 */
export async function fetchWikisourceBooks(): Promise<WikisourceBook[]> {
  const url = new URL(WIKISOURCE_API_URL);

  url.search = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: WIKISOURCE_BOOK_QUERY,
    srnamespace: "0",
    srlimit: "500",
    format: "json",
    formatversion: "2",
  }).toString();

  const response = await fetch(url, {
    headers: {
      "User-Agent": WIKISOURCE_USER_AGENT,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve books from Wikisource.");
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Invalid response format from Wikisource.");
  }

  const data = await response.json();

  if (!Array.isArray(data?.query?.search)) {
    throw new Error("Invalid book data from Wikisource.");
  }

  const books = data.query.search.filter(
    (book: WikisourceBook) =>
      book &&
      Number.isInteger(book.pageid) &&
      book.pageid > 0 &&
      typeof book.title === "string" &&
      book.title.trim().length > 0,
  );

  if (!books.length) {
    throw new Error("No valid books available from Wikisource.");
  }

  return books;
}

/* ---------------------------------------- Retrieving Chapters ---------------------------------------- */

/**
 * Retrieves the available chapters of a Wikisource book.
 *
 * @param bookTitle - The title of the selected book.
 * @returns A list of available chapters.
 * @throws If the request fails or the chapter data is invalid.
 */
export async function fetchWikisourceChapters(
  bookTitle: string,
): Promise<WikisourceChapter[]> {
  const url = new URL(WIKISOURCE_API_URL);

  url.search = new URLSearchParams({
    action: "query",
    list: "allpages",
    apprefix: `${bookTitle}/`,
    apnamespace: "0",
    apfilterredir: "nonredirects",
    aplimit: "max",
    format: "json",
    formatversion: "2",
  }).toString();

  const response = await fetch(url, {
    headers: {
      "User-Agent": WIKISOURCE_USER_AGENT,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve chapters from Wikisource.");
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Invalid response format from Wikisource.");
  }

  const data = await response.json();

  if (!Array.isArray(data?.query?.allpages)) {
    throw new Error("Invalid chapter data from Wikisource.");
  }

  const chapters = data.query.allpages.filter(
    (chapter: WikisourceChapter) =>
      chapter &&
      Number.isInteger(chapter.pageid) &&
      chapter.pageid > 0 &&
      typeof chapter.title === "string" &&
      /\bchapter\b/i.test(chapter.title.slice(bookTitle.length + 1)),
  );

  return chapters;
}

/* ---------------------------------------- Retrieving Literary Text ---------------------------------------- */

/**
 * Retrieves and extracts plain text from a Wikisource page.
 *
 * @param pageId - The unique ID of the selected book or chapter.
 * @returns The extracted plain text.
 * @throws If the request fails or the page contains no valid text.
 */
export async function fetchWikisourceText(pageId: number): Promise<string> {
  const url = new URL(WIKISOURCE_API_URL);

  url.search = new URLSearchParams({
    action: "parse",
    pageid: pageId.toString(),
    prop: "text",
    format: "json",
    formatversion: "2",
  }).toString();

  const response = await fetch(url, {
    headers: {
      "User-Agent": WIKISOURCE_USER_AGENT,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve text from Wikisource.");
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Invalid response format from Wikisource.");
  }

  const data = await response.json();

  if (typeof data?.parse?.text !== "string" || !data.parse.text.trim()) {
    throw new Error("Invalid text data from Wikisource.");
  }

  const $ = load(data.parse.text);

  $(".dropinitial img").each((_, image) => {
    $(image).replaceWith($("<span>").text($(image).attr("alt") ?? ""));
  });

  $(
    [
      "style",
      "script",
      "table",
      ".pagenum",
      ".ws-noexport",
      ".noprint",
      ".reference",
      ".reflist",
      ".img-floatleft",
      ".img-floatright",
      ".img-center",
    ].join(", "),
  ).remove();

  const content = $(".prp-pages-output").length
    ? $(".prp-pages-output")
    : $(".mw-parser-output");

  const text = content
    .find("p")
    .map((_, paragraph) => $(paragraph).text())
    .get()
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) {
    throw new Error("No valid text available from Wikisource.");
  }

  return text;
}

/* ---------------------------------------- Selecting a Random Book and Chapter ---------------------------------------- */

/**
 * Retrieves the text of a randomly selected Wikisource book or chapter.
 *
 * @returns The plain text of the selected book or chapter.
 * @throws If the book, chapters, or text cannot be retrieved.
 */
export async function fetchWikisourceBookText(): Promise<string> {
  const books = await fetchWikisourceBooks();

  const randomBookIndex = Math.floor(Math.random() * books.length);
  const selectedBook = books[randomBookIndex];

  const chapters = await fetchWikisourceChapters(selectedBook.title);

  if (!chapters.length) {
    return fetchWikisourceText(selectedBook.pageid);
  }

  const randomChapterIndex = Math.floor(Math.random() * chapters.length);
  const selectedChapter = chapters[randomChapterIndex];

  return fetchWikisourceText(selectedChapter.pageid);
}
