/**
 * Tests signing out from Blackout's Studio.
 * Covers unsaved changes, saved poems, and sign-out confirmations.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { mocks, mockSignedInUser } from "./studioTestSetup";
import Studio from "../Studio";

import styles from "../page.module.css";

/**
 * Requests sign-out from the Studio.
 *
 * @param signOut - The function that signs the user out.
 * @returns Whether sign-out can continue without confirmation.
 */
function requestSignOut(signOut: () => Promise<void>) {
  return fireEvent(
    window,
    new CustomEvent("blackout:before-sign-out", {
      cancelable: true,
      detail: signOut,
    }),
  );
}

describe("Studio - Sign-out", () => {
  it("does not ask for confirmation when a new poem has no edits", () => {
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(<Studio initialPassage="The moon crossed the quiet water" />);

    expect(requestSignOut(signOut)).toBe(true);
    expect(screen.queryByText("Sign out?")).toBeNull();
  });

  it("asks for confirmation when the poem has unsaved changes", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(<Studio initialPassage="The moon crossed the quiet water" />);

    await user.click(screen.getByText("moon"));

    expect(requestSignOut(signOut)).toBe(false);
    expect(screen.getByText("Sign out?")).toBeTruthy();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("preserves the current poem when sign-out is canceled", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(<Studio initialPassage="The moon crossed the quiet water" />);

    await user.type(screen.getByRole("textbox"), "A Quiet Night");
    await user.click(screen.getByText("moon"));

    requestSignOut(signOut);

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(signOut).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("A Quiet Night")).toBeTruthy();
    expect(screen.getByText("moon").className).toContain(styles.blackedOut);
  });

  it("signs out when the user confirms", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(<Studio initialPassage="The moon crossed the quiet water" />);

    await user.click(screen.getByText("moon"));

    requestSignOut(signOut);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("does not ask for confirmation after saving a poem", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    mockSignedInUser();

    mocks.single.mockResolvedValue({
      data: { id: "poem-1" },
      error: null,
    });

    render(<Studio initialPassage="The moon crossed the quiet water" />);

    await user.click(screen.getByText("moon"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByText("Poem saved.");

    expect(requestSignOut(signOut)).toBe(true);
    expect(screen.queryByText("Sign out?")).toBeNull();
  });

  it("does not ask for confirmation when a saved poem is unchanged", () => {
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(
      <Studio
        poemId="existing-poem"
        initialTitle="A Quiet Night"
        initialPassage="The moon crossed the quiet water"
        initialBlackout={[2]}
      />,
    );

    expect(requestSignOut(signOut)).toBe(true);
    expect(screen.queryByText("Sign out?")).toBeNull();
  });

  it("asks for confirmation after editing a saved poem", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(
      <Studio
        poemId="existing-poem"
        initialTitle="A Quiet Night"
        initialPassage="The moon crossed the quiet water"
        initialBlackout={[2]}
      />,
    );

    await user.click(screen.getByText("water"));

    expect(requestSignOut(signOut)).toBe(false);
    expect(screen.getByText("Sign out?")).toBeTruthy();
  });

  it("does not ask for confirmation after undoing changes to a saved poem", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue(undefined);

    render(
      <Studio
        poemId="existing-poem"
        initialPassage="The moon crossed the quiet water"
        initialBlackout={[2]}
      />,
    );

    await user.click(screen.getByText("water"));

    fireEvent.keyDown(window, {
      key: "z",
      ctrlKey: true,
    });

    expect(requestSignOut(signOut)).toBe(true);
    expect(screen.queryByText("Sign out?")).toBeNull();
  });
});
