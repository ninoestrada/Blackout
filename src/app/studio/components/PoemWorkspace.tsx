/**
 * Blackout's poem workspace.
 * Displays the editable poem, blackout selections, and drawing canvas.
 */

"use client";

import { Highlighter } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { PointerEvent, RefObject } from "react";

import styles from "../page.module.css";
import type { Point, StudioTool } from "../types";

const COVER_SETTLE_DURATION_MS = 120;
const LOADING_MESSAGE_COVER_DELAY_MS = 80;
const LOADING_MESSAGE_COVER_DURATION_MS = 220;
const LOADING_MESSAGE_ENTRANCE_DURATION_MS = 220;
const LOADING_MESSAGE_EXIT_DURATION_MS = 140;
const LOADING_MESSAGE_HOLD_DURATION_MS = 40;
const LOADING_WORD_DURATION_MS = 380;
const MAX_LOADING_WORD_DELAY_MS = 650;
const MAX_REVEAL_DELAY_MS = 400;
const PASSAGE_LAYOUT_DURATION_MS = 200;
const PLACEHOLDER_WORD_COUNT = 200;
const WORD_REVEAL_DURATION_MS = 300;

const PREPARE_REVEAL_DURATION_MS =
  LOADING_MESSAGE_COVER_DELAY_MS +
  LOADING_MESSAGE_COVER_DURATION_MS +
  LOADING_MESSAGE_HOLD_DURATION_MS +
  LOADING_MESSAGE_EXIT_DURATION_MS +
  40;

const PASSAGE_SETTLE_DURATION_MS = PASSAGE_LAYOUT_DURATION_MS + 40;

const PLACEHOLDER_WORDS = [
  "the",
  "quiet",
  "morning",
  "and",
  "there",
  "was",
  "something",
  "in",
  "the",
  "stillness",
  "of",
  "a",
  "world",
  "that",
  "seemed",
  "to",
  "belong",
  "to",
  "another",
  "time",
];

const PLACEHOLDER_TOKENS = Array.from(
  { length: PLACEHOLDER_WORD_COUNT },
  (_, index) => PLACEHOLDER_WORDS[index % PLACEHOLDER_WORDS.length],
)
  .join(" ")
  .split(/(\s+)/);

type PoemWorkspaceProps = {
  title: string;
  setTitle: (title: string) => void;

  words: string[];
  loadingWords: string[];
  blackedOut: Set<number>;
  tool: StudioTool;
  toggleWord: (index: number) => void;

  fragmentVersion: number;
  isLoading: boolean;
  isPreparingReveal: boolean;
  isEditingReady: boolean;
  prefersReducedMotion: boolean;
  shouldRevealFragment: boolean;
  onRevealPrepared: (version: number) => void;
  onRevealComplete: (version: number) => void;

  poemExportRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;

  cursorPosition: Point | null;
  setCursorPosition: (position: Point | null) => void;
  drawingColor: string;

  startDrawing: (event: PointerEvent<HTMLCanvasElement>) => void;
  moveMarkerCursor: (event: PointerEvent<HTMLCanvasElement>) => void;
  continueDrawing: (event: PointerEvent<HTMLCanvasElement>) => void;
  stopDrawing: () => void;
};

/**
 * Displays the poem's editable text and drawing canvas.
 *
 * @returns The poem workspace JSX.
 */
export default function PoemWorkspace({
  title,
  setTitle,
  words,
  loadingWords,
  blackedOut,
  tool,
  toggleWord,
  fragmentVersion,
  isLoading,
  isPreparingReveal,
  isEditingReady,
  prefersReducedMotion,
  shouldRevealFragment,
  onRevealPrepared,
  onRevealComplete,
  poemExportRef,
  canvasRef,
  cursorPosition,
  setCursorPosition,
  drawingColor,
  startDrawing,
  moveMarkerCursor,
  continueDrawing,
  stopDrawing,
}: PoemWorkspaceProps) {
  const [settledFragmentVersion, setSettledFragmentVersion] = useState(0);

  const isDisplayingLoadingPassage = isLoading || isPreparingReveal;

  const shouldAnimateWords = shouldRevealFragment && !prefersReducedMotion;

  const isSettlingReveal =
    shouldAnimateWords &&
    !isDisplayingLoadingPassage &&
    settledFragmentVersion !== fragmentVersion;

  const isPassageTextHidden = isDisplayingLoadingPassage || isSettlingReveal;

  const hasLoadingPassage = loadingWords.some((word) => word.trim());

  const loadingPassageWords = hasLoadingPassage
    ? loadingWords
    : PLACEHOLDER_TOKENS;

  const displayedWords = isDisplayingLoadingPassage
    ? loadingPassageWords
    : words;

  const wordCount = displayedWords.filter((word) => word.trim()).length;
  const firstWordIndex = displayedWords.findIndex((word) => word.trim());

  const showWordCovers = isDisplayingLoadingPassage || shouldAnimateWords;

  const loadingWordDelayMs =
    MAX_LOADING_WORD_DELAY_MS / Math.max(wordCount - 1, 1);

  const revealWordDelayMs = MAX_REVEAL_DELAY_MS / Math.max(wordCount - 1, 1);

  const totalRevealDurationMs =
    WORD_REVEAL_DURATION_MS + revealWordDelayMs * Math.max(wordCount - 1, 0);

  const animationPhaseDurationMs = isPreparingReveal
    ? PREPARE_REVEAL_DURATION_MS
    : isSettlingReveal
      ? PASSAGE_SETTLE_DURATION_MS
      : totalRevealDurationMs;

  useEffect(() => {
    if (!shouldRevealFragment) return;

    if (prefersReducedMotion || wordCount === 0) {
      onRevealComplete(fragmentVersion);
      return;
    }

    const revealTimeout = window.setTimeout(() => {
      if (isPreparingReveal) {
        onRevealPrepared(fragmentVersion);
      } else if (isSettlingReveal) {
        setSettledFragmentVersion(fragmentVersion);
      } else {
        onRevealComplete(fragmentVersion);
      }
    }, animationPhaseDurationMs);

    return () => window.clearTimeout(revealTimeout);
  }, [
    animationPhaseDurationMs,
    fragmentVersion,
    isPreparingReveal,
    isSettlingReveal,
    onRevealComplete,
    onRevealPrepared,
    prefersReducedMotion,
    shouldRevealFragment,
    wordCount,
  ]);

  return (
    <div ref={poemExportRef} className={styles.poemExport} data-poem-export>
      <div
        className={`${styles.poemTitleContainer} ${
          isDisplayingLoadingPassage ? styles.loadingTitle : ""
        }`}
        aria-hidden={isDisplayingLoadingPassage || undefined}
      >
        <input
          type="text"
          className={styles.poemTitleInput}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Untitled"
          aria-label="Poem title"
          maxLength={100}
          disabled={!isEditingReady}
        />
      </div>

      <div className={styles.passageContainer}>
        <p
          className={`${styles.passage} ${
            isPassageTextHidden ? styles.loadingPassage : ""
          }`}
          aria-hidden={isDisplayingLoadingPassage || undefined}
        >
          {displayedWords.map((word, index) => {
            const wordIndex = Math.floor((index - firstWordIndex) / 2);

            const animationDurationMs = isLoading
              ? LOADING_WORD_DURATION_MS
              : isPreparingReveal
                ? COVER_SETTLE_DURATION_MS
                : isSettlingReveal
                  ? PASSAGE_LAYOUT_DURATION_MS
                  : WORD_REVEAL_DURATION_MS;

            const animationDelayMs = isLoading
              ? wordIndex * loadingWordDelayMs
              : isPreparingReveal || isSettlingReveal
                ? 0
                : wordIndex * revealWordDelayMs;

            return (
              <span
                key={index}
                className={
                  !isDisplayingLoadingPassage && blackedOut.has(index)
                    ? styles.blackedOut
                    : ""
                }
                onClick={() => {
                  if (isEditingReady && tool === "select") {
                    toggleWord(index);
                  }
                }}
              >
                {word}

                {showWordCovers && word.trim() && (
                  <motion.span
                    layout={!prefersReducedMotion}
                    layoutDependency={isDisplayingLoadingPassage}
                    aria-hidden="true"
                    className={styles.wordCover}
                    data-poem-ignore
                    initial={{
                      scaleY: isLoading && !prefersReducedMotion ? 0 : 1,
                      opacity: isSettlingReveal ? 0 : 1,
                    }}
                    animate={{
                      scaleY: isLoading
                        ? 1
                        : isPreparingReveal
                          ? [null, 1]
                          : isSettlingReveal
                            ? 1
                            : 0,
                      opacity: 1,
                    }}
                    transition={{
                      layout: {
                        type: "tween",
                        duration: prefersReducedMotion
                          ? 0
                          : PASSAGE_LAYOUT_DURATION_MS / 1000,
                        ease: [0.22, 1, 0.36, 1],
                      },
                      scaleY: {
                        duration: prefersReducedMotion
                          ? 0
                          : animationDurationMs / 1000,
                        delay: prefersReducedMotion
                          ? 0
                          : animationDelayMs / 1000,
                        ease: [0.77, 0, 0.18, 1],
                      },
                      opacity: {
                        duration: prefersReducedMotion
                          ? 0
                          : PASSAGE_LAYOUT_DURATION_MS / 1000,
                      },
                    }}
                  />
                )}
              </span>
            );
          })}
        </p>

        <AnimatePresence>
          {(isLoading || shouldAnimateWords) && (
            <motion.p
              key="loading-message"
              className={styles.loadingMessage}
              role="status"
              aria-hidden={!isLoading || undefined}
              data-poem-ignore
              style={{
                top: 128,
                x: "-50%",
                y: "-50%",
              }}
              initial={{
                opacity: prefersReducedMotion ? 1 : 0,
              }}
              animate={{
                opacity: isLoading ? 1 : 0,
              }}
              exit={{
                opacity: 0,
              }}
              transition={{
                duration: prefersReducedMotion
                  ? 0
                  : isLoading
                    ? LOADING_MESSAGE_ENTRANCE_DURATION_MS / 1000
                    : LOADING_MESSAGE_EXIT_DURATION_MS / 1000,
                delay:
                  prefersReducedMotion || isLoading
                    ? 0
                    : (LOADING_MESSAGE_COVER_DELAY_MS +
                        LOADING_MESSAGE_COVER_DURATION_MS +
                        LOADING_MESSAGE_HOLD_DURATION_MS) /
                      1000,
                ease: "easeInOut",
              }}
            >
              <span
                style={{
                  position: "relative",
                  display: "inline-block",
                }}
              >
                Loading fragment...
                <motion.span
                  aria-hidden="true"
                  className={styles.wordCover}
                  initial={{ scaleY: 0 }}
                  animate={{
                    scaleY: isLoading || prefersReducedMotion ? 0 : 1,
                  }}
                  transition={{
                    duration: prefersReducedMotion
                      ? 0
                      : LOADING_MESSAGE_COVER_DURATION_MS / 1000,
                    delay:
                      prefersReducedMotion || isLoading
                        ? 0
                        : LOADING_MESSAGE_COVER_DELAY_MS / 1000,
                    ease: [0.77, 0, 0.18, 1],
                  }}
                />
              </span>
            </motion.p>
          )}
        </AnimatePresence>

        {!isDisplayingLoadingPassage && (
          <canvas
            ref={canvasRef}
            className={`${styles.drawingCanvas} ${
              isEditingReady && tool === "draw"
                ? styles.drawingCanvasActive
                : ""
            }`}
            onPointerDown={isEditingReady ? startDrawing : undefined}
            onPointerMove={(event) => {
              if (!isEditingReady) return;

              moveMarkerCursor(event);
              continueDrawing(event);
            }}
            onPointerUp={stopDrawing}
            onPointerLeave={() => {
              stopDrawing();
              setCursorPosition(null);
            }}
          />
        )}

        {isEditingReady && tool === "draw" && cursorPosition && (
          <Highlighter
            className={styles.markerCursor}
            size={24}
            style={{
              left: cursorPosition.x,
              top: cursorPosition.y,
              color: drawingColor,
            }}
            data-poem-ignore
          />
        )}
      </div>
    </div>
  );
}
