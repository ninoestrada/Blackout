/**
 * Defines the animations used on Blackout's homepage.
 * Includes spring entrances, blackout reveals, and line animations.
 */

import type { MotionProps } from "motion/react";

export { springEntranceAnimation } from "@/lib/animations";

/**
 * Reveals text by removing its blackout covering.
 *
 * @param reducedMotion - Whether reduced motion is preferred.
 * @param duration - Animation duration in seconds.
 * @param delay - Animation delay in seconds.
 * @returns The blackout reveal animation settings.
 */
export function blackoutRevealAnimation(
  reducedMotion: boolean,
  duration: number,
  delay = 0,
): MotionProps {
  return {
    initial: reducedMotion ? false : { scaleY: 1 },
    animate: { scaleY: 0 },
    transition: {
      duration: reducedMotion ? 0 : duration,
      delay: reducedMotion ? 0 : delay,
      ease: [0.77, 0, 0.18, 1],
    },
  };
}

/**
 * Animates a line from left to right.
 *
 * @param reducedMotion - Whether reduced motion is preferred.
 * @param duration - Animation duration in seconds.
 * @param delay - Animation delay in seconds.
 * @returns The line animation settings.
 */
export function drawLineAnimation(
  reducedMotion: boolean,
  duration: number,
  delay = 0,
): MotionProps {
  return {
    initial: reducedMotion ? false : { scaleX: 0 },
    animate: { scaleX: 1 },
    transition: {
      duration: reducedMotion ? 0 : duration,
      delay: reducedMotion ? 0 : delay,
      ease: "easeOut",
    },
  };
}
