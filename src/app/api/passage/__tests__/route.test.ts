/**
 * Tests for Blackout's passage API.
 * Verifies that passages are returned correctly and errors are handled when
 * Gutendex or Project Gutenberg fails or returns invalid content.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../route";
import {
  BOOK_TEXT_FORMAT,
  DEFAULT_PASSAGE_LENGTH,
  GUTENDEX_API_URL,
} from "../constants";

const bookTextUrl = "https://www.gutenberg.org/ebooks/1952.txt.utf-8";

const book = {
  id: 1952,
  title: "The Yellow Wallpaper",
  formats: {
    [BOOK_TEXT_FORMAT]: bookTextUrl,
  },
};

describe("GET /api/passage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /* ---------------------------------------- Loading Passages ---------------------------------------- */

  it("returns a passage containing the default number of words", async () => {
    const bookText = Array.from(
      { length: 500 },
      (_, index) => `word${index + 1}`,
    ).join(" ");

    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response(bookText, {
          headers: { "Content-Type": "text/plain" },
        }),
      );

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(bookText).toContain(passage);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      GUTENDEX_API_URL,
      expect.any(Object),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      bookTextUrl,
      expect.any(Object),
    );
  });

  /* ---------------------------------------- Gutendex Errors ---------------------------------------- */

  it("returns an error when Gutendex is unavailable", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("Service unavailable", { status: 503 }),
    );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns an error when Gutendex returns HTML instead of JSON", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>Maintenance</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  it("returns an error when no supported books are found", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ results: [] }));

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  /* ---------------------------------------- Gutenberg Errors ---------------------------------------- */

  it("returns an error when Gutenberg is unavailable", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("Service unavailable", { status: 503 }),
      );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  it("returns an error when Gutenberg returns an HTML page", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("<html>Maintenance</html>", {
          headers: { "Content-Type": "text/html" },
        }),
      );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  it("returns an error when Gutenberg returns empty text", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("", {
          headers: { "Content-Type": "text/plain" },
        }),
      );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  /* ---------------------------------------- Invalid Passage Length ---------------------------------------- */

  it("returns an error when the book does not contain enough words", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("This book is too short.", {
          headers: { "Content-Type": "text/plain" },
        }),
      );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  /* ---------------------------------------- Network Errors ---------------------------------------- */

  it("returns an error when an external request fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Network error"));

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });

  it("returns an error when an external request times out", async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException("Request timed out", "TimeoutError"),
    );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
  });
});
