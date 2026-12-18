/**
 * Displays messages and notifications in Blackout's Studio.
 * Includes save confirmations, export errors, and fragment errors.
 */

import styles from "../page.module.css";

/**
 * Properties used to display Studio messages.
 */
type StudioMessagesProps = {
  saveMessage: string | null;
  exportError: string | null;
  error: string | null;
  onRetry: () => void | Promise<void>;
};

/**
 * Displays feedback about saving, exporting, and failed fragment requests.
 *
 * @param props - The messages and retry callback.
 * @returns The Studio's message and notification elements.
 */
export default function StudioMessages({
  saveMessage,
  exportError,
  error,
  onRetry,
}: StudioMessagesProps) {
  return (
    <>
      {saveMessage && (
        <div className={styles.toast} role="status">
          {saveMessage}
        </div>
      )}

      {exportError && (
        <div className={styles.toast} role="alert">
          {exportError}
        </div>
      )}

      {error && (
        <div className={styles.statusMessage}>
          <div className={styles.errorContent}>
            <p>{error}</p>

            <button
              className={`${styles.fragmentButton} ${styles.retryButton}`}
              onClick={() => {
                void onRetry();
              }}
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </>
  );
}
