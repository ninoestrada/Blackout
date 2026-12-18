/**
 * Tests how My Blackouts handles signing in and signing out.
 * Covers loading saved poems, clearing poems, and ignoring unfinished requests.
 */

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import useSavedPoems from "../hooks/useSavedPoems";

const mocks = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      onAuthStateChange: mocks.onAuthStateChange,
    },
    from: mocks.from,
  },
}));

const savedPoem = {
  id: "poem-1",
  title: "A Quiet Night",
  source_text: "The moon crossed the quiet water",
  blackout_data: [2],
  drawing_data: [],
  created_at: "2026-12-18T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();

  mocks.onAuthStateChange.mockReturnValue({
    data: {
      subscription: {
        unsubscribe: mocks.unsubscribe,
      },
    },
  });

  mocks.from.mockReturnValue({
    select: mocks.select,
  });

  mocks.select.mockReturnValue({
    eq: mocks.eq,
  });

  mocks.eq.mockReturnValue({
    order: mocks.order,
  });

  mocks.order.mockResolvedValue({
    data: [savedPoem],
    error: null,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Simulates a user signing in or signing out.
 *
 * @param userId - The user's ID, or null if signed out.
 */
function changeUser(userId: string | null) {
  const callback = mocks.onAuthStateChange.mock.calls[0][0];

  act(() => {
    callback(
      userId ? "SIGNED_IN" : "SIGNED_OUT",
      userId ? { user: { id: userId } } : null,
    );
  });
}

describe("My Blackouts - Authentication", () => {
  it("loads the signed-in user's saved poems", async () => {
    const { result } = renderHook(() => useSavedPoems());

    changeUser("test-user-123");

    await waitFor(() => {
      expect(result.current.poems).toEqual([savedPoem]);
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isSignedIn).toBe(true);
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "test-user-123");
  });

  it("does not load saved poems when the user is signed out", () => {
    const { result } = renderHook(() => useSavedPoems());

    changeUser(null);

    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.poems).toEqual([]);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("clears saved poems and closes modals after sign-out", async () => {
    const { result } = renderHook(() => useSavedPoems());

    changeUser("test-user-123");

    await waitFor(() => {
      expect(result.current.poems).toEqual([savedPoem]);
    });

    act(() => {
      result.current.openRenameModal(savedPoem);
      result.current.openDeleteModal(savedPoem);
    });

    changeUser(null);

    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.poems).toEqual([]);
    expect(result.current.poemToRename).toBeNull();
    expect(result.current.poemToDelete).toBeNull();
  });

  it("ignores unfinished poem requests after sign-out", async () => {
    let resolveRequest:
      | ((result: { data: (typeof savedPoem)[]; error: null }) => void)
      | undefined;

    mocks.order.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    const { result } = renderHook(() => useSavedPoems());

    changeUser("test-user-123");

    await waitFor(() => {
      expect(mocks.order).toHaveBeenCalledTimes(1);
    });

    changeUser(null);

    await act(async () => {
      resolveRequest?.({
        data: [savedPoem],
        error: null,
      });
    });

    expect(result.current.poems).toEqual([]);
    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("loads saved poems again after signing back in", async () => {
    const { result } = renderHook(() => useSavedPoems());

    changeUser("test-user-123");

    await waitFor(() => {
      expect(result.current.poems).toEqual([savedPoem]);
    });

    changeUser(null);

    expect(result.current.poems).toEqual([]);

    changeUser("test-user-123");

    await waitFor(() => {
      expect(result.current.poems).toEqual([savedPoem]);
      expect(result.current.isSignedIn).toBe(true);
      expect(result.current.isLoading).toBe(false);
    });

    expect(mocks.order).toHaveBeenCalledTimes(2);
  });
});
