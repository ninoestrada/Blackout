/**
 * Tests Blackout's navigation bar.
 * Checks that the "My Blackouts" link is visible to signed-in and signed-out users.
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Navbar from "../Navbar";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getUser: mocks.getUser,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();

  mocks.onAuthStateChange.mockReturnValue({
    data: {
      subscription: {
        unsubscribe: mocks.unsubscribe,
      },
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Navbar - Navigation", () => {
  it("shows My Blackouts when the user is signed out", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    render(<Navbar />);

    await screen.findByRole("button", { name: "Sign in" });

    expect(
      screen.getByRole("link", { name: "My Blackouts" }).getAttribute("href"),
    ).toBe("/my-blackouts");
  });

  it("shows My Blackouts when the user is signed in", async () => {
    mocks.getUser.mockResolvedValue({
      data: {
        user: { id: "test-user-123" },
      },
      error: null,
    });

    render(<Navbar />);

    await screen.findByRole("button", { name: "Sign out" });

    expect(
      screen.getByRole("link", { name: "My Blackouts" }).getAttribute("href"),
    ).toBe("/my-blackouts");
  });
});
