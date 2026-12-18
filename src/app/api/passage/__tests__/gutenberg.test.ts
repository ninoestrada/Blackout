/**
 * Tests for Blackout's Gutenberg service.
 * Covers book downloads, redirects, response validation, and download URL checks.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { REQUEST_TIMEOUT } from "../constants";
import { fetchBookText } from "../services/gutenberg";

const bookTextUrl = "https://www.gutenberg.org/ebooks/1952.txt.utf-8";

describe("fetchBookText", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /* ---------------------------------------- Book Downloads ---------------------------------------- */

  it("downloads the plain-text contents of a book", async () => {
    const bookText = "It was a bright and beautiful morning.";

    fetchMock.mockResolvedValue(
      new Response(bookText, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).resolves.toBe(bookText);

    expect(fetchMock).toHaveBeenCalledWith(bookTextUrl, {
      signal: expect.any(AbortSignal),
      redirect: "manual",
    });
  });

  /* ---------------------------------------- Book Redirects ---------------------------------------- */

  it("follows valid Gutenberg redirects", async () => {
    const bookText = "It was a bright and beautiful morning.";
    const redirectPath = "/cache/epub/1952/pg1952.txt";
    const redirectUrl = "https://www.gutenberg.org" + redirectPath;

    fetchMock
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { Location: redirectPath },
        }),
      )
      .mockResolvedValueOnce(
        new Response(bookText, {
          headers: { "Content-Type": "text/plain" },
        }),
      );

    await expect(fetchBookText(bookTextUrl)).resolves.toBe(bookText);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    expect(fetchMock).toHaveBeenNthCalledWith(2, redirectUrl, {
      signal: expect.any(AbortSignal),
      redirect: "manual",
    });
  });

  it("rejects redirects to unauthorized websites", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { Location: "https://example.com/book.txt" },
      }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Invalid Gutenberg download URL.",
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects excessive redirects", async () => {
    fetchMock.mockImplementation(
      () =>
        new Response(null, {
          status: 302,
          headers: { Location: bookTextUrl },
        }),
    );

    await expect(fetchBookText(bookTextUrl)).rejects.toThrow(
      "Gutenberg returned an invalid redirect.",
    );

    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  /* ---------------------------------------- Checking HTTP Responses ---------------------------------------- */

  it("rejects unsuccessful HTTP responses", async () => {
    fetchMock.mockResolvedValue(
      new Response("Service unavailable", { status: 503 }),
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

  /* ---------------------------------------- Request Timeout ---------------------------------------- */

  it("sets a timeout for the request", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");

    fetchMock.mockResolvedValue(
      new Response("The beginning of a story.", {
        headers: { "Content-Type": "text/plain" },
      }),
    );

    await fetchBookText(bookTextUrl);

    expect(timeoutSpy).toHaveBeenCalledWith(REQUEST_TIMEOUT);
  });

  /* ---------------------------------------- Book Download URLs ---------------------------------------- */

  it.each([
    "not-a-url",
    "http://www.gutenberg.org/book.txt",
    "https://www.gutenberg.org.example.com/book.txt",
    "https://www.gutenberg.org:8080/book.txt",
    "https://user:password@www.gutenberg.org/book.txt",
  ])("rejects an invalid download URL: %s", async (invalidUrl) => {
    await expect(fetchBookText(invalidUrl)).rejects.toThrow();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
