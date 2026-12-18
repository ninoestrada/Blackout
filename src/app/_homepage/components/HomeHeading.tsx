/**
 * Blackout's homepage heading.
 * Displays a staggered entrance and delayed strikethrough.
 */

"use client";

import { motion, useReducedMotion } from "motion/react";

import { drawLineAnimation, springEntranceAnimation } from "../animations";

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
        {...springEntranceAnimation(shouldReduceMotion)}
      >
        Start{" "}
        <span className={styles["marked-word"]}>
          black
          <motion.span
            aria-hidden="true"
            className={styles["strike-line"]}
            {...drawLineAnimation(shouldReduceMotion, 0.15, 4.5)}
          />
        </span>
        out
      </motion.span>

      <br />

      <motion.span
        className={styles["heading-part"]}
        {...springEntranceAnimation(shouldReduceMotion, 0.15)}
      >
        poetry.{" "}
        <span className={styles["underlined-word"]}>
          Here
          <span aria-hidden="true" className={styles["underline-line"]} />
        </span>
        .
      </motion.span>
    </h1>
  );
}
