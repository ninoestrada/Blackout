/**
 * Tests for Blackout's Gutendex service.
 * Covers book retrieval, response validation, and request failures.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { BOOK_TEXT_FORMAT } from "../constants";
import { fetchBooks } from "../services/gutendex";

const validBook = {
  id: 1342,
  title: "Pride and Prejudice",
  formats: {
    [BOOK_TEXT_FORMAT]: "https://www.gutenberg.org/ebooks/1342.txt.utf-8",
  },
};

describe("fetchBooks", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns books available as plain text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ results: [validBook] }),
    );

    expect(await fetchBooks()).toEqual([validBook]);
  });

  it("filters out books without plain-text downloads", async () => {
    const unsupportedBook = {
      id: 123,
      title: "Another Book",
      formats: {
        "text/html": "https://example.com/book.html",
      },
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        results: [validBook, unsupportedBook],
      }),
    );

    expect(await fetchBooks()).toEqual([validBook]);
  });

  it("filters out books with invalid metadata", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        results: [validBook, null, {}, { id: 123 }],
      }),
    );

    expect(await fetchBooks()).toEqual([validBook]);
  });

  it("rejects unsuccessful HTTP responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Service Unavailable", { status: 503 }),
    );

    await expect(fetchBooks()).rejects.toThrow("Gutendex request failed: 503");
  });

  it("rejects HTML responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<html>Maintenance</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    );

    await expect(fetchBooks()).rejects.toThrow(
      "Gutendex returned an unexpected content type.",
    );
  });

  it("rejects invalid JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Invalid JSON", {
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(fetchBooks()).rejects.toThrow();
  });

  it("rejects responses without a list of books", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({}));

    await expect(fetchBooks()).rejects.toThrow(
      "Gutendex returned invalid book metadata.",
    );
  });

  it("rejects an empty list of books", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ results: [] }),
    );

    await expect(fetchBooks()).rejects.toThrow(
      "No supported books were found.",
    );
  });

  it("rejects responses containing only unsupported books", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        results: [
          {
            id: 123,
            title: "Another Book",
            formats: {},
          },
        ],
      }),
    );

    await expect(fetchBooks()).rejects.toThrow(
      "No supported books were found.",
    );
  });

  it("handles network failures", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network error"));

    await expect(fetchBooks()).rejects.toThrow("Network error");
  });

  it("handles request timeouts", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new DOMException("Request timed out", "TimeoutError"),
    );

    await expect(fetchBooks()).rejects.toMatchObject({
      name: "TimeoutError",
    });
  });
});
