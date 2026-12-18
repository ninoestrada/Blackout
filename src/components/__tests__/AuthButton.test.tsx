/**
 * Tests Blackout's authentication button.
 * Covers successful and failed sign-out attempts and clearing stored drafts.
 */

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AuthButton from "../AuthButton";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
  }),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      signOut: mocks.signOut,
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("AuthButton - Sign-out", () => {
  it("redirects to the homepage after successful sign-out", async () => {
    const user = userEvent.setup();

    mocks.signOut.mockResolvedValue({
      error: null,
    });

    render(<AuthButton isSignedIn={true} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(mocks.signOut).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith("/");
    });
  });

  it("does not redirect when sign-out fails", async () => {
    const user = userEvent.setup();

    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    mocks.signOut.mockResolvedValue({
      error: { message: "Sign-out failed" },
    });

    render(<AuthButton isSignedIn={true} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalled();
    });

    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("clears the stored draft after successful sign-out", async () => {
    const user = userEvent.setup();

    sessionStorage.setItem("blackout:studio-before-auth", "stored draft");

    mocks.signOut.mockResolvedValue({
      error: null,
    });

    render(<AuthButton isSignedIn={true} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(sessionStorage.getItem("blackout:studio-before-auth")).toBeNull();
    });
  });

  it("preserves the stored draft when sign-out fails", async () => {
    const user = userEvent.setup();

    sessionStorage.setItem("blackout:studio-before-auth", "stored draft");

    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    mocks.signOut.mockResolvedValue({
      error: { message: "Sign-out failed" },
    });

    render(<AuthButton isSignedIn={true} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalled();
    });

    expect(sessionStorage.getItem("blackout:studio-before-auth")).toBe(
      "stored draft",
    );
  });

  it("does not send duplicate sign-out requests", () => {
    mocks.signOut.mockReturnValue(new Promise(() => {}));

    render(<AuthButton isSignedIn={true} />);

    const signOutButton = screen.getByRole("button", { name: "Sign out" });

    fireEvent.click(signOutButton);
    fireEvent.click(signOutButton);

    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
});
