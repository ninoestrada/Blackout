/**
 * Tests Blackout's Studio text animation.
 * Covers fragment reveals, reduced motion, and unwanted animation replays.
 */

// Test setup
import "./studioTestSetup";

// Testing libraries
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Animation
import { useReducedMotion } from "motion/react";

// Components
import Studio from "../Studio";

// Styles
import styles from "../page.module.css";

vi.mock("motion/react", async (importOriginal) => {
  const motion = await importOriginal<typeof import("motion/react")>();

  return {
    ...motion,
    useReducedMotion: vi.fn().mockReturnValue(false),
  };
});

/**
 * Returns the temporary blackout covers used during fragment loading and reveals.
 *
 * @param container - The rendered Studio container.
 * @returns The temporary word covers.
 */
function getWordCovers(container: HTMLElement) {
  return container.querySelectorAll(`.${styles.passage} .${styles.wordCover}`);
}

describe("Studio - Text animation", () => {
  /* ---------------------------------------- Successful Fragment Loading ---------------------------------------- */

  it("reveals the initial fragment after a successful request", async () => {
    let resolveFragmentRequest: (response: Response) => void = () => {};

    vi.spyOn(globalThis, "fetch").mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveFragmentRequest = resolve;
      }),
    );

    const { container } = render(<Studio />);

    expect(screen.getByRole("status").textContent).toBe("Loading fragment...");

    expect(getWordCovers(container).length).toBeGreaterThan(0);

    expect(screen.queryByRole("button", { name: "Fresh Fragment" })).toBeNull();

    expect(screen.queryByRole("button", { name: "Export PNG" })).toBeNull();

    expect(
      container.querySelector<HTMLInputElement>(
        'input[aria-label="Poem title"]',
      )?.disabled,
    ).toBe(true);

    expect(container.querySelector("canvas")).toBeNull();

    await act(async () => {
      resolveFragmentRequest({
        ok: true,
        text: async () => "Morning sunlight filled the garden",
      } as Response);
    });

    expect(screen.queryByText("sunlight")).toBeNull();
    expect(getWordCovers(container).length).toBeGreaterThan(0);

    expect(await screen.findByText("sunlight")).toBeTruthy();

    await waitFor(
      () => {
        expect(getWordCovers(container)).toHaveLength(0);
      },
      { timeout: 3000 },
    );

    expect(container.querySelector(`.${styles.loadingPassage}`)).toBeNull();

    expect(screen.getByRole("button", { name: "Fresh Fragment" })).toBeTruthy();

    expect(screen.getByRole("button", { name: "Export PNG" })).toBeTruthy();

    expect(
      screen.getByRole<HTMLInputElement>("textbox", {
        name: "Poem title",
      }).disabled,
    ).toBe(false);

    expect(container.querySelector("canvas")).not.toBeNull();
  });

  it("reveals a Fresh Fragment without replaying the animation during editing", async () => {
    const user = userEvent.setup();

    const initialPassage = "The moon crossed the quiet water";
    const newPassage = "Morning sunlight filled the garden";

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      text: async () => newPassage,
    } as Response);

    const { container } = render(<Studio initialPassage={initialPassage} />);

    expect(getWordCovers(container)).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));

    expect(getWordCovers(container).length).toBeGreaterThan(0);
    expect(screen.getByText("moon")).toBeTruthy();
    expect(screen.queryByText("sunlight")).toBeNull();

    const word = await screen.findByText("sunlight");

    expect(screen.queryByText("moon")).toBeNull();

    await waitFor(
      () => {
        expect(getWordCovers(container)).toHaveLength(0);
      },
      { timeout: 3000 },
    );

    await user.type(
      screen.getByRole("textbox", { name: "Poem title" }),
      "Morning Light",
    );

    expect(getWordCovers(container)).toHaveLength(0);

    await user.click(word);

    expect(word.className).toContain(styles.blackedOut);
    expect(getWordCovers(container)).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Undo" }));

    expect(word.className).not.toContain(styles.blackedOut);
    expect(getWordCovers(container)).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Redo" }));

    expect(word.className).toContain(styles.blackedOut);
    expect(getWordCovers(container)).toHaveLength(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  /* ---------------------------------------- Failed Requests & Retries ---------------------------------------- */

  it("reveals a fragment only after a successful retry", async () => {
    const user = userEvent.setup();

    const initialPassage = "The moon crossed the quiet water";
    const newPassage = "Morning sunlight filled the garden";

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: false,
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        text: async () => newPassage,
      } as Response);

    const { container } = render(<Studio initialPassage={initialPassage} />);

    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));

    expect(await screen.findByText("Couldn't load a fragment.")).toBeTruthy();

    expect(getWordCovers(container)).toHaveLength(0);
    expect(screen.getByText("moon")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(getWordCovers(container).length).toBeGreaterThan(0);
    expect(screen.queryByText("sunlight")).toBeNull();

    expect(await screen.findByText("sunlight")).toBeTruthy();

    await waitFor(
      () => {
        expect(getWordCovers(container)).toHaveLength(0);
      },
      { timeout: 3000 },
    );

    expect(screen.queryByText("moon")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  /* ---------------------------------------- Reduced Motion ---------------------------------------- */

  it("skips the fragment reveal when reduced motion is enabled", async () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      text: async () => "Morning sunlight filled the garden",
    } as Response);

    try {
      const { container } = render(<Studio />);

      expect(await screen.findByText("sunlight")).toBeTruthy();

      expect(getWordCovers(container)).toHaveLength(0);
      expect(container.querySelector(`.${styles.loadingPassage}`)).toBeNull();

      expect(
        screen.getByRole<HTMLInputElement>("textbox", {
          name: "Poem title",
        }).disabled,
      ).toBe(false);

      expect(
        screen.getByRole("button", { name: "Fresh Fragment" }),
      ).toBeTruthy();
    } finally {
      vi.mocked(useReducedMotion).mockReturnValue(false);
    }
  });
});
