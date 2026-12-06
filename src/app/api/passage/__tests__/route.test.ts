/**
 * Tests for Blackout's passage API.
 * Checks that passages load correctly and backup sources are used when needed.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BOOK_TEXT_FORMAT,
  DEFAULT_PASSAGE_LENGTH,
  GUTENDEX_API_URL,
} from "../constants";
import { GET } from "../route";
import { fetchStoredBookText } from "../services/bookStorage";
import { fetchWikisourceBookText } from "../services/wikisource";

vi.mock("../services/bookStorage", () => ({
  fetchStoredBookText: vi.fn(),
}));

vi.mock("../services/wikisource", () => ({
  fetchWikisourceBookText: vi.fn(),
}));

const bookTextUrl = "https://www.gutenberg.org/ebooks/1952.txt.utf-8";

const book = {
  id: 1952,
  title: "The Yellow Wallpaper",
  formats: {
    [BOOK_TEXT_FORMAT]: bookTextUrl,
  },
};

const wikisourceBookText = Array.from(
  { length: 500 },
  (_, index) => `wikisource${index + 1}`,
).join(" ");

const backupBookText = Array.from(
  { length: 500 },
  (_, index) => `backup${index + 1}`,
).join(" ");

describe("GET /api/passage", () => {
  const fetchMock = vi.fn();
  const fetchStoredBookTextMock = vi.mocked(fetchStoredBookText);
  const fetchWikisourceBookTextMock = vi.mocked(fetchWikisourceBookText);

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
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

    expect(fetchWikisourceBookTextMock).not.toHaveBeenCalled();
    expect(fetchStoredBookTextMock).not.toHaveBeenCalled();
  });

  /* ---------------------------------------- Wikisource ---------------------------------------- */

  it("returns a Wikisource passage when Gutendex returns HTML instead of JSON", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>Maintenance</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    );

    fetchWikisourceBookTextMock.mockResolvedValueOnce(wikisourceBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(wikisourceBookText).toContain(passage);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).not.toHaveBeenCalled();
  });

  it("returns a Wikisource passage when Gutenberg returns an HTML page", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("<html>Maintenance</html>", {
          headers: { "Content-Type": "text/html" },
        }),
      );

    fetchWikisourceBookTextMock.mockResolvedValueOnce(wikisourceBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(wikisourceBookText).toContain(passage);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).not.toHaveBeenCalled();
  });

  it("returns a Wikisource passage when the Gutenberg book does not contain enough words", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [book] }))
      .mockResolvedValueOnce(
        new Response("This book is too short.", {
          headers: { "Content-Type": "text/plain" },
        }),
      );

    fetchWikisourceBookTextMock.mockResolvedValueOnce(wikisourceBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(wikisourceBookText).toContain(passage);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).not.toHaveBeenCalled();
  });

  it("returns a Wikisource passage when the primary request times out", async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    fetchWikisourceBookTextMock.mockResolvedValueOnce(wikisourceBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(wikisourceBookText).toContain(passage);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).not.toHaveBeenCalled();
  });

  /* ---------------------------------------- Backup Books ---------------------------------------- */

  it("returns a backup passage when both external sources fail", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Primary request failed."));

    fetchWikisourceBookTextMock.mockRejectedValueOnce(
      new Error("Wikisource request failed."),
    );

    fetchStoredBookTextMock.mockResolvedValueOnce(backupBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(backupBookText).toContain(passage);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).toHaveBeenCalledTimes(1);
  });

  it("returns a backup passage when the Wikisource book does not contain enough words", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Primary request failed."));

    fetchWikisourceBookTextMock.mockResolvedValueOnce(
      "This book is too short.",
    );

    fetchStoredBookTextMock.mockResolvedValueOnce(backupBookText);

    const response = await GET();
    const passage = await response.text();

    expect(response.status).toBe(200);
    expect(passage.split(/\s+/)).toHaveLength(DEFAULT_PASSAGE_LENGTH);
    expect(backupBookText).toContain(passage);
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).toHaveBeenCalledTimes(1);
  });

  /* ---------------------------------------- When All Passage Sources Fail ---------------------------------------- */

  it("returns an error when all three passage sources fail", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Primary request failed."));

    fetchWikisourceBookTextMock.mockRejectedValueOnce(
      new Error("Wikisource request failed."),
    );

    fetchStoredBookTextMock.mockRejectedValueOnce(
      new Error("Failed to retrieve backup books."),
    );

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).toHaveBeenCalledTimes(1);
  });

  it("returns an error when the backup book does not contain enough words", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Primary request failed."));

    fetchWikisourceBookTextMock.mockRejectedValueOnce(
      new Error("Wikisource request failed."),
    );

    fetchStoredBookTextMock.mockResolvedValueOnce("This book is too short.");

    const response = await GET();

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("Couldn't load a fragment.");
    expect(fetchWikisourceBookTextMock).toHaveBeenCalledTimes(1);
    expect(fetchStoredBookTextMock).toHaveBeenCalledTimes(1);
  });
});
