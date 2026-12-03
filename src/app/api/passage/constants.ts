/**
 * Blackout's passage API settings.
 * Defines API URLs, book formats, passage lengths, and request timeouts.
 */

/** The URL for retrieving English-language books. */
export const GUTENDEX_API_URL = "https://gutendex.com/books/?languages=en";

/** The plain-text format used to download books. */
export const BOOK_TEXT_FORMAT = "text/plain; charset=utf-8";

/** The default number of words in a passage. */
export const DEFAULT_PASSAGE_LENGTH = 200;

/** The maximum time to wait for a request in milliseconds. */
export const REQUEST_TIMEOUT = 5000;
