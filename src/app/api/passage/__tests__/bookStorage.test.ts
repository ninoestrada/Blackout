/**
 * Tests for Blackout's book storage service.
 * Checks that backup books can be retrieved from the database and errors are handled correctly.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSupabaseAdminClient } from "@/lib/supabaseAdmin";

import { fetchStoredBookText } from "../services/bookStorage";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabaseAdmin", () => ({
  createSupabaseAdminClient: vi.fn(),
}));

describe("fetchStoredBookText", () => {
  const fromMock = vi.fn();
  const selectMock = vi.fn();
  const eqMock = vi.fn();
  const singleMock = vi.fn();

  const books = [
    { gutenberg_id: 84 },
    { gutenberg_id: 174 },
    { gutenberg_id: 64317 },
  ];

  const bookText = "This is the text of a backup book.";

  beforeEach(() => {
    vi.mocked(createSupabaseAdminClient).mockReturnValue({
      from: fromMock,
    } as unknown as ReturnType<typeof createSupabaseAdminClient>);

    fromMock.mockReturnValue({
      select: selectMock,
    });

    eqMock.mockReturnValue({
      single: singleMock,
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
  });

  /* ---------------------------------------- Retrieving Backup Books ---------------------------------------- */

  it("returns the text of a backup book", async () => {
    selectMock
      .mockResolvedValueOnce({
        data: books,
        error: null,
      })
      .mockReturnValueOnce({
        eq: eqMock,
      });

    singleMock.mockResolvedValueOnce({
      data: { book_text: bookText },
      error: null,
    });

    const retrievedBookText = await fetchStoredBookText();

    expect(retrievedBookText).toBe(bookText);
    expect(fromMock).toHaveBeenCalledWith("books");
    expect(selectMock).toHaveBeenNthCalledWith(1, "gutenberg_id");
    expect(selectMock).toHaveBeenNthCalledWith(2, "book_text");
    expect(singleMock).toHaveBeenCalledTimes(1);
  });

  it("selects a random backup book", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    selectMock
      .mockResolvedValueOnce({
        data: books,
        error: null,
      })
      .mockReturnValueOnce({
        eq: eqMock,
      });

    singleMock.mockResolvedValueOnce({
      data: { book_text: bookText },
      error: null,
    });

    await fetchStoredBookText();

    expect(eqMock).toHaveBeenCalledWith("gutenberg_id", 174);
  });

  /* ---------------------------------------- When Backup Books Cannot Be Retrieved ---------------------------------------- */

  it("throws an error when no backup books are available", async () => {
    selectMock.mockResolvedValueOnce({
      data: [],
      error: null,
    });

    await expect(fetchStoredBookText()).rejects.toThrow(
      "No backup books available.",
    );
  });

  it("throws an error when retrieving backup book IDs fails", async () => {
    selectMock.mockResolvedValueOnce({
      data: null,
      error: { message: "Database unavailable." },
    });

    await expect(fetchStoredBookText()).rejects.toThrow(
      "Failed to retrieve backup books: Database unavailable.",
    );
  });

  it("throws an error when retrieving book text fails", async () => {
    selectMock
      .mockResolvedValueOnce({
        data: books,
        error: null,
      })
      .mockReturnValueOnce({
        eq: eqMock,
      });

    singleMock.mockResolvedValueOnce({
      data: null,
      error: { message: "Database unavailable." },
    });

    await expect(fetchStoredBookText()).rejects.toThrow(
      "Failed to retrieve backup book: Database unavailable.",
    );
  });

  it("throws an error when the backup book contains no text", async () => {
    selectMock
      .mockResolvedValueOnce({
        data: books,
        error: null,
      })
      .mockReturnValueOnce({
        eq: eqMock,
      });

    singleMock.mockResolvedValueOnce({
      data: { book_text: "" },
      error: null,
    });

    await expect(fetchStoredBookText()).rejects.toThrow(
      "Backup book contains no text.",
    );
  });

  it("throws an error when the backup book contains only whitespace", async () => {
    selectMock
      .mockResolvedValueOnce({
        data: books,
        error: null,
      })
      .mockReturnValueOnce({
        eq: eqMock,
      });

    singleMock.mockResolvedValueOnce({
      data: { book_text: "   \n\t   " },
      error: null,
    });

    await expect(fetchStoredBookText()).rejects.toThrow(
      "Backup book contains no text.",
    );
  });
});
