/**
 * Blackout's homepage heading.
 * Displays the heading with text, strikethrough, and underline animations.
 */

"use client";

import { motion, useReducedMotion } from "motion/react";

import {
  drawLineAnimation,
  fadeInAnimation,
  revealTextAnimation,
} from "../animations";

import styles from "../../page.module.css";

/**
 * Renders the homepage heading.
 *
 * @returns The homepage heading.
 */
export default function HomeHeading() {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <h1>
      <motion.span
        className={styles["heading-part"]}
        {...revealTextAnimation(shouldReduceMotion, 0.6)}
      >
        Start{" "}
        <span className={styles["marked-word"]}>
          black
          <motion.span
            aria-hidden="true"
            className={styles["strike-line"]}
            {...drawLineAnimation(shouldReduceMotion, 0.15, 2.35)}
          />
        </span>
        out
      </motion.span>
      <br />
      <motion.span
        className={styles["heading-part"]}
        {...revealTextAnimation(shouldReduceMotion, 0.45, 0.2)}
      >
        poetry.
      </motion.span>{" "}
      <motion.span
        className={`${styles["heading-part"]} ${styles["underlined-word"]}`}
        {...revealTextAnimation(shouldReduceMotion, 0.3, 1.1)}
      >
        Here
        <motion.span
          aria-hidden="true"
          className={styles["underline-line"]}
          {...drawLineAnimation(shouldReduceMotion, 0.2, 1.65)}
        />
      </motion.span>
      <motion.span
        className={styles["heading-part"]}
        {...fadeInAnimation(shouldReduceMotion, 0.15, 1.45)}
      >
        .
      </motion.span>
    </h1>
  );
}
