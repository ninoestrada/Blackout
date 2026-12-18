/**
 * Blackout's homepage actions.
 * Displays the workspace link and quote with entrance animations.
 */

"use client";

import { motion, useReducedMotion } from "motion/react";
import { Victor_Mono } from "next/font/google";

import PrimaryLink from "@/components/PrimaryLink";

import { springEntranceAnimation } from "../animations";

import styles from "../../page.module.css";

const victorMono = Victor_Mono({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["400"],
});

/**
 * Renders the homepage actions.
 *
 * @returns The homepage actions.
 */
export default function HomeActions() {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <div className={styles["landing-actions"]}>
      <motion.div {...springEntranceAnimation(shouldReduceMotion, 0.6)}>
        <PrimaryLink href="/studio">Enter Workspace</PrimaryLink>
      </motion.div>

      <motion.blockquote
        className={victorMono.className}
        {...springEntranceAnimation(shouldReduceMotion, 0.75)}
      >
        When in doubt, black it out.
        <br />— Frank Miller
      </motion.blockquote>
    </div>
  );
}
