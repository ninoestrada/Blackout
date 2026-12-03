/**
 * Tests for Blackout's Gutenberg service.
 * Verifies book downloads, response validation, and request error handling.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchBookText } from "../services/gutenberg";
import { REQUEST_TIMEOUT } from "../constants";

const bookTextUrl = "https://www.gutenberg.org/ebooks/1952.txt.utf-8";

describe("fetchBookText", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllGlobals();
  });

  /* ---------------------------------------- Book Downloads ---------------------------------------- */

  it("returns the plain-text contents of a book", async () => {
    const bookText = "It was a bright and beautiful morning.";

    fetchMock.mockResolvedValue(
      new Response(bookText, {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).resolves.toBe(bookText);

    expect(fetchMock).toHaveBeenCalledWith(bookTextUrl, {
      signal: expect.any(AbortSignal),
      redirect: "error",
    });
  });

  it("accepts plain text with a UTF-8 charset", async () => {
    const bookText = "The sun rose above the mountains.";

    fetchMock.mockResolvedValue(
      new Response(bookText, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).resolves.toBe(bookText);
  });

  /* ---------------------------------------- Checking HTTP Responses ---------------------------------------- */

  it("rejects unsuccessful HTTP responses", async () => {
    fetchMock.mockResolvedValue(
      new Response("Service unavailable", {
        status: 503,
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg request failed: 503",
    );
  });

  it("rejects HTML content types", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>Maintenance</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned an unexpected content type.",
    );
  });

  it("rejects responses without a content type", async () => {
    fetchMock.mockResolvedValue(new Response(null));

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned an unexpected content type.",
    );
  });

  /* ---------------------------------------- Checking Book Text ---------------------------------------- */

  it("rejects HTML incorrectly labeled as plain text", async () => {
    fetchMock.mockResolvedValue(
      new Response("<!DOCTYPE html><html>Maintenance</html>", {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned HTML instead of book text.",
    );
  });

  it("rejects empty book text", async () => {
    fetchMock.mockResolvedValue(
      new Response("", {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned empty book text.",
    );
  });

  it("rejects whitespace-only book text", async () => {
    fetchMock.mockResolvedValue(
      new Response("   \n\t  ", {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned empty book text.",
    );
  });

  /* ---------------------------------------- Network Errors and Timeouts ---------------------------------------- */

  it("handles network errors", async () => {
    fetchMock.mockRejectedValue(new Error("Network error"));

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow("Network error");
  });

  it("sets a timeout for the request", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");

    fetchMock.mockResolvedValue(
      new Response("The beginning of a story.", {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    try {
      await fetchBookText(bookTextUrl);

      expect(timeoutSpy).toHaveBeenCalledWith(REQUEST_TIMEOUT);
    } finally {
      timeoutSpy.mockRestore();
    }
  });

  it("handles request timeout errors", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("Request timed out", "TimeoutError"),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Request timed out",
    );
  });

  /* ---------------------------------------- Book Download URLs ---------------------------------------- */

  it.each([
    "not-a-url",
    "http://www.gutenberg.org/book.txt",
    "https://example.com/book.txt",
    "https://www.gutenberg.org.example.com/book.txt",
    "https://www.gutenberg.org:8080/book.txt",
    "https://user:password@www.gutenberg.org/book.txt",
    "http://localhost:3000/book.txt",
  ])("rejects an invalid download URL: %s", async (invalidUrl) => {
    await expect(fetchBookText(invalidUrl)).rejects.toThrow();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
