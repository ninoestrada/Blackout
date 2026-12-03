/**
 * Tests how Blackout's Studio loads passages.
 * Covers loading messages, failed requests, preserving poems, and retries.
 */

// Test setup
import "./studioTestSetup";

// Testing libraries
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Components
import Studio from "../Studio";

// Styles
import styles from "../page.module.css";

describe("Studio - Passage loading", () => {
  /* ---------------------------------------- Initial Passage Loading ---------------------------------------- */

  it("shows a loading message while a fragment is being fetched", () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      () => new Promise(() => {}),
    );

    render(<Studio />);

    expect(screen.getByText("Loading fragment...")).toBeTruthy();
  });

  it("shows an error message when a fragment fails to load", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
    } as Response);

    render(<Studio />);

    expect(await screen.findByText("Couldn't load a fragment.")).toBeTruthy();
  });

  /* ---------------------------------------- Preserving Existing Poems ---------------------------------------- */

  it("preserves the existing poem when a new fragment fails to load", async () => {
    const user = userEvent.setup();
    const initialPassage = "The moon crossed the quiet water";
    const initialTitle = "A Quiet Night";

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
    } as Response);

    render(
      <Studio initialPassage={initialPassage} initialTitle={initialTitle} />,
    );

    await user.click(screen.getByText("moon"));
    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Couldn't load a fragment.")).toBeTruthy();

    expect(screen.getByDisplayValue(initialTitle)).toBeTruthy();
    expect(screen.getByText("water")).toBeTruthy();
    expect(screen.getByText("moon").className).toContain(styles.blackedOut);
  });

  /* ---------------------------------------- Retrying Failed Requests ---------------------------------------- */

  it("preserves new edits when a retry is canceled", async () => {
    const user = userEvent.setup();
    const initialPassage = "The moon crossed the quiet water";
    const newTitle = "A Quiet Night";

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
    } as Response);

    render(<Studio initialPassage={initialPassage} />);

    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));

    expect(await screen.findByText("Couldn't load a fragment.")).toBeTruthy();

    await user.type(screen.getByRole("textbox"), newTitle);
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(screen.getByText("Start a fresh fragment?")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByDisplayValue(newTitle)).toBeTruthy();
    expect(screen.getByText("moon")).toBeTruthy();
    expect(screen.getByText("Couldn't load a fragment.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("replaces the existing poem after a successful retry", async () => {
    const user = userEvent.setup();
    const initialPassage = "The moon crossed the quiet water";
    const newPassage = "Morning sunlight filled the garden";

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: false,
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        text: async () => newPassage,
      } as Response);

    render(
      <Studio initialPassage={initialPassage} initialTitle="A Quiet Night" />,
    );

    await user.click(screen.getByText("moon"));
    await user.click(screen.getByRole("button", { name: "Fresh Fragment" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Couldn't load a fragment.")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("sunlight")).toBeTruthy();
    expect(screen.queryByText("moon")).toBeNull();
    expect(screen.queryByText("Couldn't load a fragment.")).toBeNull();
    expect(screen.getByDisplayValue("")).toBeTruthy();
    expect(screen.getByText("sunlight").className).not.toContain(
      styles.blackedOut,
    );
  });
});
