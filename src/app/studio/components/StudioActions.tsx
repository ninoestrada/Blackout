/**
 * Blackout's Studio action buttons.
 * Lets users load new text, clear their edits, save poems, and export them as PNGs.
 */

"use client";

import { motion, useReducedMotion } from "motion/react";

import { buttonAnimation, springEntranceAnimation } from "@/lib/animations";

import styles from "../page.module.css";

type StudioActionsProps = {
  disabled: boolean;

  poemId?: string;
  savedPoemId: string | null;

  isSaving: boolean;
  isExporting: boolean;

  onFreshFragment: () => void;
  onCleanSlate: () => void;
  onSave: () => void;
  onExport: () => void;
};

/**
 * Displays the Studio's main action buttons.
 *
 * @returns The Studio actions.
 */
export default function StudioActions({
  disabled,
  poemId,
  savedPoemId,
  isSaving,
  isExporting,
  onFreshFragment,
  onCleanSlate,
  onSave,
  onExport,
}: StudioActionsProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <motion.div
      className={styles.studioActions}
      {...springEntranceAnimation(shouldReduceMotion, 0.15, 10, 70, 18)}
    >
      {!poemId && (
        <motion.button
          type="button"
          className={styles.secondaryButton}
          onClick={onFreshFragment}
          disabled={disabled || isSaving}
          {...buttonAnimation(disabled || isSaving)}
        >
          Fresh Fragment
        </motion.button>
      )}

      <motion.button
        type="button"
        className={styles.secondaryButton}
        onClick={onCleanSlate}
        disabled={disabled || isSaving}
        {...buttonAnimation(disabled || isSaving)}
      >
        Clean Slate
      </motion.button>

      <motion.button
        type="button"
        className={styles.primaryButton}
        onClick={onSave}
        disabled={disabled || isSaving}
        {...buttonAnimation(disabled || isSaving)}
      >
        {isSaving ? "Saving..." : savedPoemId ? "Save Changes" : "Save"}
      </motion.button>

      <motion.button
        type="button"
        className={styles.secondaryButton}
        onClick={onExport}
        disabled={disabled || isExporting}
        {...buttonAnimation(disabled || isExporting)}
      >
        {isExporting ? "Exporting..." : "Export PNG"}
      </motion.button>
    </motion.div>
  );
}
