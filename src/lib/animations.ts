/**
 * Defines shared animation settings for Blackout.
 * Ensures consistent animations across the application.
 */

import type { MotionProps } from "motion/react";

/**
 * Provides consistent hover and press animations for buttons.
 * Skips animations when a button is disabled.
 *
 * @param disabled - Whether the button is disabled.
 * @returns The button animation settings.
 */
export function buttonAnimation(disabled = false): MotionProps {
  return {
    whileHover: disabled ? undefined : { scale: 1.03 },
    whileTap: disabled ? undefined : { scale: 0.97 },
    transition: { duration: 0.15 },
  };
}

/**
 * Fades an element in while moving it upward.
 *
 * @param reducedMotion - Whether to skip the animation.
 * @param delay - Time before the animation starts, in seconds.
 * @param distance - How far the element moves, in pixels.
 * @param stiffness - How quickly the element moves.
 * @param damping - How much the element bounces.
 * @returns The animation settings.
 */
export function springEntranceAnimation(
  reducedMotion: boolean,
  delay = 0,
  distance = 22,
  stiffness = 120,
  damping = 20,
): MotionProps {
  return {
    initial: reducedMotion ? false : { opacity: 0, y: distance },
    animate: { opacity: 1, y: 0 },
    transition: reducedMotion
      ? { duration: 0 }
      : {
          type: "spring",
          stiffness,
          damping,
          delay,
        },
  };
}
