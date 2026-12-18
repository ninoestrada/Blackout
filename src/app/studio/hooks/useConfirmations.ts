/**
 * Manages Blackout's Studio confirmation modals.
 * Handles starting a new poem, clearing the current poem's edits, and signing out.
 */

import { useEffect, useRef, useState } from "react";

type UseConfirmationsOptions = {
  /** Whether the poem has blackout selections or drawings. */
  hasEdits: boolean;
  /** Whether the poem has unsaved changes. */
  hasUnsavedChanges: boolean;
  /** Starts a new poem with a different passage. */
  onFreshFragment: () => void;
  /** Clears blackout selections and drawings. */
  onCleanSlate: () => void;
};

/**
 * Handles confirmation modals and user preferences for starting
 * a new poem, clearing the current one, and signing out.
 *
 * @returns The state and functions for managing confirmation modals.
 */
export default function useConfirmations({
  hasEdits,
  hasUnsavedChanges,
  onFreshFragment,
  onCleanSlate,
}: UseConfirmationsOptions) {
  // New poem confirmation
  const [showFreshFragmentConfirmation, setShowFreshFragmentConfirmation] =
    useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // Clear poem confirmation
  const [showCleanSlateConfirmation, setShowCleanSlateConfirmation] =
    useState(false);
  const [dontShowCleanSlateAgain, setDontShowCleanSlateAgain] = useState(false);

  // Sign-out confirmation
  const [showSignOutConfirmation, setShowSignOutConfirmation] = useState(false);
  const signOutRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    /**
     * Asks for confirmation before signing out if the poem has unsaved changes.
     *
     * @param event - The sign-out request.
     */
    function handleSignOut(event: Event) {
      if (!hasUnsavedChanges) return;

      event.preventDefault();

      signOutRef.current = (event as CustomEvent<() => Promise<void>>).detail;

      setShowSignOutConfirmation(true);
    }

    window.addEventListener("blackout:before-sign-out", handleSignOut);

    return () => {
      window.removeEventListener("blackout:before-sign-out", handleSignOut);
    };
  }, [hasUnsavedChanges]);

  /**
   * Starts a new poem or asks for confirmation if the current poem has edits.
   */
  function handleFreshFragment() {
    const skipConfirmation =
      localStorage.getItem("skipFreshFragmentConfirmation") === "true";

    if (hasEdits && !skipConfirmation) {
      setShowFreshFragmentConfirmation(true);
      return;
    }

    onFreshFragment();
  }

  /**
   * Confirms starting a new poem and saves the user's confirmation preference.
   */
  function confirmFreshFragment() {
    if (dontShowAgain) {
      localStorage.setItem("skipFreshFragmentConfirmation", "true");
    }

    setShowFreshFragmentConfirmation(false);
    onFreshFragment();
  }

  /**
   * Closes the new poem confirmation modal and resets its checkbox.
   */
  function closeFreshFragmentConfirmation() {
    setShowFreshFragmentConfirmation(false);
    setDontShowAgain(false);
  }

  /**
   * Clears blackout selections and drawings, asking for confirmation if needed.
   */
  function handleCleanSlate() {
    if (!hasEdits) return;

    const skipConfirmation =
      localStorage.getItem("skipCleanSlateConfirmation") === "true";

    if (!skipConfirmation) {
      setShowCleanSlateConfirmation(true);
      return;
    }

    onCleanSlate();
  }

  /**
   * Confirms clearing the poem's edits and saves the user's confirmation preference.
   */
  function confirmCleanSlate() {
    if (dontShowCleanSlateAgain) {
      localStorage.setItem("skipCleanSlateConfirmation", "true");
    }

    setShowCleanSlateConfirmation(false);
    onCleanSlate();
  }

  /**
   * Closes the clear poem confirmation modal and resets its checkbox.
   */
  function closeCleanSlateConfirmation() {
    setShowCleanSlateConfirmation(false);
    setDontShowCleanSlateAgain(false);
  }

  /**
   * Confirms signing out and closes the confirmation modal.
   */
  function confirmSignOut() {
    const signOut = signOutRef.current;

    closeSignOutConfirmation();

    if (signOut) {
      void signOut();
    }
  }

  /**
   * Closes the sign-out confirmation modal without signing out.
   */
  function closeSignOutConfirmation() {
    setShowSignOutConfirmation(false);
    signOutRef.current = null;
  }

  return {
    showFreshFragmentConfirmation,
    dontShowAgain,
    setDontShowAgain,
    showCleanSlateConfirmation,
    dontShowCleanSlateAgain,
    setDontShowCleanSlateAgain,
    showSignOutConfirmation,
    handleFreshFragment,
    confirmFreshFragment,
    closeFreshFragmentConfirmation,
    handleCleanSlate,
    confirmCleanSlate,
    closeCleanSlateConfirmation,
    confirmSignOut,
    closeSignOutConfirmation,
  };
}
