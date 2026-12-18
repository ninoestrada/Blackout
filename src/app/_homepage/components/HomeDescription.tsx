/**
 * Blackout's homepage description.
 * Reveals selected words before revealing the full description.
 */

"use client";

import { Fragment } from "react";
import { motion, useReducedMotion } from "motion/react";

import {
  blackoutRevealAnimation,
  springEntranceAnimation,
} from "../animations";

import styles from "../../page.module.css";

const lines = [
  "This workspace lets you take any text,",
  "remove what you don't want,",
  "and reveal what was there all along.",
];

const poemWords = new Set(["text,", "remove", "reveal", "all", "along."]);

const revealOffsets = [
  0.15, 0.48, 0.05, 0.3, 0.62, 0.2, 0.5, 0.1, 0.4, 0.05, 0.3, 0.5, 0.15, 0.65,
  0.2, 0.4, 0.1, 0.55, 0.25, 0.3,
];

/**
 * Renders the homepage description.
 *
 * @returns The homepage description.
 */
export default function HomeDescription() {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <motion.p {...springEntranceAnimation(shouldReduceMotion, 0.35)}>
      {lines.map((line, lineIndex) => (
        <Fragment key={line}>
          {line.split(" ").map((word, wordIndex) => {
            const index =
              lines
                .slice(0, lineIndex)
                .reduce(
                  (total, previousLine) =>
                    total + previousLine.split(" ").length,
                  0,
                ) + wordIndex;

            const delay = poemWords.has(word)
              ? 1.25 + index * 0.025
              : 2.05 + revealOffsets[index % revealOffsets.length] * 0.65;

            return (
              <Fragment key={`${word}-${wordIndex}`}>
                {wordIndex > 0 && " "}

                <span className={styles["description-word"]}>
                  {word}

                  <motion.span
                    aria-hidden="true"
                    className={styles["description-blackout"]}
                    {...blackoutRevealAnimation(shouldReduceMotion, 0.6, delay)}
                  />
                </span>
              </Fragment>
            );
          })}

          {lineIndex < lines.length - 1 && <br />}
        </Fragment>
      ))}
    </motion.p>
  );
}
