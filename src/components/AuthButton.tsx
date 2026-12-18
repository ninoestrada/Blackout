/**
 * Blackout's authentication button.
 * Handles Google sign-in and sign-out.
 */

"use client";

import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useRef } from "react";

import { buttonAnimation } from "@/lib/animations";
import { supabase } from "@/lib/supabase";

type AuthButtonProps = {
  /** Whether the user is signed in. */
  isSignedIn: boolean;
};

/**
 * Renders a sign-in or sign-out button.
 *
 * @returns The authentication button.
 */
export default function AuthButton({ isSignedIn }: AuthButtonProps) {
  const router = useRouter();
  const isSigningOutRef = useRef(false);

  /**
   * Starts Google sign-in and remembers which page to return to after signing in.
   */
  async function handleSignIn() {
    const returnPath = window.location.pathname + window.location.search;

    window.dispatchEvent(new Event("blackout:before-auth"));

    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", returnPath);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
      },
    });

    if (error) {
      console.error("Error signing in:", error.message);
    }
  }

  /**
   * Signs out the current user, clears the stored draft,
   * and redirects to the homepage.
   */
  async function signOut() {
    if (isSigningOutRef.current) return;

    isSigningOutRef.current = true;

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Error signing out:", error.message);
        return;
      }

      sessionStorage.removeItem("blackout:studio-before-auth");

      router.replace("/");
    } finally {
      isSigningOutRef.current = false;
    }
  }

  /**
   * Asks for confirmation before signing out if needed.
   */
  function handleSignOut() {
    if (isSigningOutRef.current) return;

    const event = new CustomEvent("blackout:before-sign-out", {
      cancelable: true,
      detail: signOut,
    });

    if (window.dispatchEvent(event)) {
      void signOut();
    }
  }

  return isSignedIn ? (
    <motion.button
      type="button"
      className="primary-button"
      onClick={handleSignOut}
      {...buttonAnimation()}
    >
      Sign out
    </motion.button>
  ) : (
    <motion.button
      type="button"
      className="primary-button"
      onClick={handleSignIn}
      {...buttonAnimation()}
    >
      Sign in
    </motion.button>
  );
}
