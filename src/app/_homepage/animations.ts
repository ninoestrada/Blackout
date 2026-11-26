/**
 * Defines the animations used on Blackout's homepage.
 * Includes text reveals, strikethroughs, underlines, and fade-ins.
 */

import type { MotionProps } from "motion/react";

/**
 * Reveals text from left to right.
 *
 * @param reducedMotion - Whether reduced motion is preferred.
 * @param duration - Animation duration in seconds.
 * @param delay - Animation delay in seconds.
 * @returns The text reveal animation settings.
 */
export function revealTextAnimation(
  reducedMotion: boolean,
  duration: number,
  delay = 0,
): MotionProps {
  return {
    initial: reducedMotion ? false : { clipPath: "inset(-15% 100% -20% -5%)" },
    animate: {
      clipPath: "inset(-15% -5% -20% -5%)",
    },
    transition: {
      duration: reducedMotion ? 0 : duration,
      delay: reducedMotion ? 0 : delay,
      ease: "easeInOut",
    },
  };
}

/**
 * Animates a strikethrough or underline from left to right.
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

/**
 * Fades an element into view.
 *
 * @param reducedMotion - Whether reduced motion is preferred.
 * @param duration - Animation duration in seconds.
 * @param delay - Animation delay in seconds.
 * @returns The fade-in animation settings.
 */
export function fadeInAnimation(
  reducedMotion: boolean,
  duration: number,
  delay = 0,
): MotionProps {
  return {
    initial: reducedMotion ? false : { opacity: 0 },
    animate: { opacity: 1 },
    transition: {
      duration: reducedMotion ? 0 : duration,
      delay: reducedMotion ? 0 : delay,
    },
  };
}
