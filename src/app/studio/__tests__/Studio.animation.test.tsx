/**
 * Tests Blackout's Studio animations.
 * Covers text animations, tool and button visibility, and reduced motion.
 */

import "./studioTestSetup";

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useReducedMotion } from "motion/react";
import { describe, expect, it, vi } from "vitest";

import Studio from "../Studio";

import styles from "../page.module.css";

vi.mock("motion/react", async (importOriginal) => {
  const motion = await importOriginal<typeof import("motion/react")>();

  return {
    ...motion,
    useReducedMotion: vi.fn().mockReturnValue(false),
  };
});

/**
 * Finds the black bars that hide words during the animation.
 *
 * @param container - The Studio container.
 * @returns The black bars.
 */
function getWordCovers(container: HTMLElement) {
  return container.querySelectorAll(`.${styles.passage} .${styles.wordCover}`);
}

describe("Studio - Animations", () => {
  /* ---------------------------------------- Text Loading ---------------------------------------- */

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

    const word = await screen.findByText("sunlight");

    expect(getWordCovers(container).length).toBeGreaterThan(0);

    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Fresh Fragment",
      }).disabled,
    ).toBe(true);

    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Export PNG",
      }).disabled,
    ).toBe(true);

    expect(
      screen.getByRole<HTMLInputElement>("textbox", {
        name: "Poem title",
      }).disabled,
    ).toBe(true);

    fireEvent.click(word);

    expect(word.className).not.toContain(styles.blackedOut);

    await waitFor(
      () => {
        expect(getWordCovers(container)).toHaveLength(0);
      },
      { timeout: 3000 },
    );

    expect(container.querySelector(`.${styles.loadingPassage}`)).toBeNull();

    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Fresh Fragment",
      }).disabled,
    ).toBe(false);

    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Export PNG",
      }).disabled,
    ).toBe(false);

    expect(
      screen.getByRole<HTMLInputElement>("textbox", {
        name: "Poem title",
      }).disabled,
    ).toBe(false);

    expect(container.querySelector("canvas")).not.toBeNull();
  });

  it("reveals a Fresh Fragment without replaying the controls or editing animations", async () => {
    const user = userEvent.setup();

    const initialPassage = "The moon crossed the quiet water";
    const newPassage = "Morning sunlight filled the garden";

    let resolveFragmentRequest: (response: Response) => void = () => {};

    const fetchMock = vi.spyOn(globalThis, "fetch").mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveFragmentRequest = resolve;
      }),
    );

    const { container } = render(<Studio initialPassage={initialPassage} />);

    const buttonNames = [
      "Select",
      "Draw",
      "Undo",
      "Redo",
      "Fresh Fragment",
      "Clean Slate",
      "Save",
      "Export PNG",
    ];

    const buttons = buttonNames.map((name) =>
      screen.getByRole<HTMLButtonElement>("button", { name }),
    );

    const sidebar = container.querySelector(`.${styles.toolPanel}`);
    const actions = container.querySelector(`.${styles.studioActions}`);

    expect(sidebar).not.toBeNull();
    expect(actions).not.toBeNull();

    expect(getWordCovers(container)).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));

    expect(getWordCovers(container).length).toBeGreaterThan(0);
    expect(screen.getByText("moon")).toBeTruthy();
    expect(screen.queryByText("sunlight")).toBeNull();

    expect(container.querySelector(`.${styles.toolPanel}`)).toBe(sidebar);
    expect(container.querySelector(`.${styles.studioActions}`)).toBe(actions);

    buttonNames.forEach((name, index) => {
      const button = screen.getByRole<HTMLButtonElement>("button", { name });

      expect(button).toBe(buttons[index]);
      expect(button.disabled).toBe(true);
    });

    await user.keyboard("d");

    expect(
      screen
        .getByRole("button", { name: "Select" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    expect(
      screen.getByRole("button", { name: "Draw" }).getAttribute("aria-pressed"),
    ).toBe("false");

    await act(async () => {
      resolveFragmentRequest({
        ok: true,
        text: async () => newPassage,
      } as Response);
    });

    expect(container.querySelector(`.${styles.toolPanel}`)).toBe(sidebar);
    expect(container.querySelector(`.${styles.studioActions}`)).toBe(actions);

    const word = await screen.findByText("sunlight");

    expect(screen.queryByText("moon")).toBeNull();
    expect(getWordCovers(container).length).toBeGreaterThan(0);

    buttonNames.forEach((name, index) => {
      const button = screen.getByRole<HTMLButtonElement>("button", { name });

      expect(button).toBe(buttons[index]);
      expect(button.disabled).toBe(true);
    });

    const titleInput = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Poem title",
    });

    expect(titleInput.disabled).toBe(true);

    fireEvent.click(word);

    expect(word.className).not.toContain(styles.blackedOut);

    fireEvent.keyDown(window, { key: "d" });

    expect(
      screen
        .getByRole("button", { name: "Select" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    expect(
      screen.getByRole("button", { name: "Draw" }).getAttribute("aria-pressed"),
    ).toBe("false");

    await waitFor(
      () => {
        expect(getWordCovers(container)).toHaveLength(0);
      },
      { timeout: 3000 },
    );

    expect(container.querySelector(`.${styles.toolPanel}`)).toBe(sidebar);
    expect(container.querySelector(`.${styles.studioActions}`)).toBe(actions);

    buttonNames.forEach((name, index) => {
      const button = screen.getByRole<HTMLButtonElement>("button", { name });

      expect(button).toBe(buttons[index]);
      expect(button.disabled).toBe(name === "Undo" || name === "Redo");
    });

    expect(titleInput.disabled).toBe(false);

    await user.type(titleInput, "Morning Light");

    expect(titleInput.value).toBe("Morning Light");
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

      const word = await screen.findByText("sunlight");

      expect(getWordCovers(container)).toHaveLength(0);
      expect(container.querySelector(`.${styles.loadingPassage}`)).toBeNull();

      expect(
        screen.getByRole<HTMLInputElement>("textbox", {
          name: "Poem title",
        }).disabled,
      ).toBe(false);

      expect(
        screen.getByRole<HTMLButtonElement>("button", {
          name: "Fresh Fragment",
        }).disabled,
      ).toBe(false);

      expect(
        screen.getByRole<HTMLButtonElement>("button", {
          name: "Draw",
        }).disabled,
      ).toBe(false);

      fireEvent.click(word);

      expect(word.className).toContain(styles.blackedOut);
    } finally {
      vi.mocked(useReducedMotion).mockReturnValue(false);
    }
  });
});
