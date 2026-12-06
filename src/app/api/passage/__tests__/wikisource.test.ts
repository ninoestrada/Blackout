/**
 * Tests for Blackout's Wikisource service.
 * Checks that books, chapters, and their text are loaded correctly.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  fetchWikisourceBooks,
  fetchWikisourceBookText,
  fetchWikisourceChapters,
  fetchWikisourceText,
} from "../services/wikisource";

const books = [
  { pageid: 1, title: "Book One" },
  { pageid: 2, title: "Book Two" },
];

const chapters = [
  { pageid: 3, title: "Book One/Chapter 1" },
  { pageid: 4, title: "Book One/Chapter 2" },
];

const bookText = "This is a passage from a book.";

const bookHtml = `
  <div class="mw-parser-output">
    <p>${bookText}</p>
  </div>
`;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ---------------------------------------- Retrieving Books ---------------------------------------- */

describe("Retrieving books", () => {
  it("retrieves available books", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ query: { search: books } })),
    );

    expect(await fetchWikisourceBooks()).toEqual(books);
  });

  it("excludes invalid books", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          query: {
            search: [
              ...books,
              { pageid: 0, title: "Invalid Book" },
              { pageid: 5, title: "" },
              { pageid: 6, title: "   " },
              null,
            ],
          },
        }),
      ),
    );

    expect(await fetchWikisourceBooks()).toEqual(books);
  });

  it("rejects an unsuccessful request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(fetchWikisourceBooks()).rejects.toThrow(
      "Failed to retrieve books from Wikisource.",
    );
  });

  it("rejects an invalid response format", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html>Error</html>", {
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    await expect(fetchWikisourceBooks()).rejects.toThrow(
      "Invalid response format from Wikisource.",
    );
  });

  it("rejects invalid book data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));

    await expect(fetchWikisourceBooks()).rejects.toThrow(
      "Invalid book data from Wikisource.",
    );
  });

  it("rejects an empty book collection", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ query: { search: [] } })),
    );

    await expect(fetchWikisourceBooks()).rejects.toThrow(
      "No valid books available from Wikisource.",
    );
  });

  it("rejects a timed-out request", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValue(
          new DOMException("Request timed out", "TimeoutError"),
        ),
    );

    await expect(fetchWikisourceBooks()).rejects.toThrow();
  });
});

/* ---------------------------------------- Retrieving Chapters ---------------------------------------- */

describe("Retrieving chapters", () => {
  it("retrieves available chapters", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(Response.json({ query: { allpages: chapters } })),
    );

    expect(await fetchWikisourceChapters("Book One")).toEqual(chapters);
  });

  it("supports Roman numerals and nested chapters", async () => {
    const nestedChapters = [
      { pageid: 3, title: "Book One/Chapter I" },
      { pageid: 4, title: "Book One/Part 1/Chapter 2" },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          query: { allpages: nestedChapters },
        }),
      ),
    );

    expect(await fetchWikisourceChapters("Book One")).toEqual(nestedChapters);
  });

  it("excludes pages that are not chapters", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          query: {
            allpages: [
              ...chapters,
              { pageid: 5, title: "Book One/Preface" },
              { pageid: 6, title: "Book One/Advertisements" },
              { pageid: 7, title: "Book One/Part 1" },
            ],
          },
        }),
      ),
    );

    expect(await fetchWikisourceChapters("Book One")).toEqual(chapters);
  });

  it("returns an empty list when no chapters are available", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ query: { allpages: [] } })),
    );

    expect(await fetchWikisourceChapters("Book One")).toEqual([]);
  });

  it("rejects an unsuccessful request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(fetchWikisourceChapters("Book One")).rejects.toThrow(
      "Failed to retrieve chapters from Wikisource.",
    );
  });

  it("rejects an invalid response format", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html>Error</html>", {
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    await expect(fetchWikisourceChapters("Book One")).rejects.toThrow(
      "Invalid response format from Wikisource.",
    );
  });

  it("rejects invalid chapter data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));

    await expect(fetchWikisourceChapters("Book One")).rejects.toThrow(
      "Invalid chapter data from Wikisource.",
    );
  });
});

/* ---------------------------------------- Retrieving Book Text ---------------------------------------- */

describe("Retrieving book text", () => {
  it("retrieves plain text from HTML", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ parse: { text: bookHtml } })),
    );

    expect(await fetchWikisourceText(3)).toBe(bookText);
  });

  it("preserves text inside HTML elements", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          parse: {
            text: `
              <div class="mw-parser-output">
                <p>This is <i>part</i> of a book.</p>
              </div>
            `,
          },
        }),
      ),
    );

    expect(await fetchWikisourceText(3)).toBe("This is part of a book.");
  });

  it("removes unwanted content", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          parse: {
            text: `
              <div class="mw-parser-output">
                <div class="ws-noexport">
                  <p>Navigation</p>
                </div>
                <div class="prp-pages-output">
                  <p>Hello<span class="pagenum">12</span> world.</p>
                  <div class="img-center">
                    <p>Image caption</p>
                  </div>
                  <p class="noprint">Unwanted text</p>
                </div>
              </div>
            `,
          },
        }),
      ),
    );

    expect(await fetchWikisourceText(3)).toBe("Hello world.");
  });

  it("preserves illustrated initial letters", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          parse: {
            text: `
              <div class="prp-pages-output">
                <p><span class="dropinitial"><img alt="I"></span>t was a quiet morning.</p>
              </div>
            `,
          },
        }),
      ),
    );

    expect(await fetchWikisourceText(3)).toBe("It was a quiet morning.");
  });

  it("removes unnecessary whitespace", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          parse: {
            text: `
              <div class="mw-parser-output">
                <p>  First    paragraph.  </p>
                <p>  Second paragraph.  </p>
              </div>
            `,
          },
        }),
      ),
    );

    expect(await fetchWikisourceText(3)).toBe(
      "First paragraph. Second paragraph.",
    );
  });

  it("rejects an unsuccessful request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(fetchWikisourceText(3)).rejects.toThrow(
      "Failed to retrieve text from Wikisource.",
    );
  });

  it("rejects an invalid response format", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html>Error</html>", {
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    await expect(fetchWikisourceText(3)).rejects.toThrow(
      "Invalid response format from Wikisource.",
    );
  });

  it("rejects invalid text data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));

    await expect(fetchWikisourceText(3)).rejects.toThrow(
      "Invalid text data from Wikisource.",
    );
  });

  it("rejects pages without book text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          parse: {
            text: '<div class="mw-parser-output"></div>',
          },
        }),
      ),
    );

    await expect(fetchWikisourceText(3)).rejects.toThrow(
      "No valid text available from Wikisource.",
    );
  });
});

/* ---------------------------------------- Selecting a Random Book and Chapter ---------------------------------------- */

describe("Selecting a random book and chapter", () => {
  it("retrieves text from a randomly selected chapter", async () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.9);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ query: { search: books } }))
      .mockResolvedValueOnce(Response.json({ query: { allpages: chapters } }))
      .mockResolvedValueOnce(Response.json({ parse: { text: bookHtml } }));

    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchWikisourceBookText()).toBe(bookText);

    expect(fetchMock).toHaveBeenCalledTimes(3);

    const chapterUrl = new URL(fetchMock.mock.calls[1][0]);
    const textUrl = new URL(fetchMock.mock.calls[2][0]);

    expect(chapterUrl.searchParams.get("apprefix")).toBe("Book One/");

    expect(textUrl.searchParams.get("pageid")).toBe("4");
  });

  it("retrieves book text when no chapters are available", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ query: { search: books } }))
      .mockResolvedValueOnce(Response.json({ query: { allpages: [] } }))
      .mockResolvedValueOnce(Response.json({ parse: { text: bookHtml } }));

    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchWikisourceBookText()).toBe(bookText);

    expect(fetchMock).toHaveBeenCalledTimes(3);

    const chapterUrl = new URL(fetchMock.mock.calls[1][0]);
    const textUrl = new URL(fetchMock.mock.calls[2][0]);

    expect(chapterUrl.searchParams.get("apprefix")).toBe("Book Two/");

    expect(textUrl.searchParams.get("pageid")).toBe("2");
  });

  it("rejects when books cannot be retrieved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(fetchWikisourceBookText()).rejects.toThrow(
      "Failed to retrieve books from Wikisource.",
    );
  });
});
