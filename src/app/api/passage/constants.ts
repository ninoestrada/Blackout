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

export const WIKISOURCE_API_URL = "https://en.wikisource.org/w/api.php";

export const WIKISOURCE_BOOK_QUERY =
  'incategory:"Novels" incategory:"PD-old-80-US|PD-old-60-US|PD-old-75-US|PD-US|PD-old-50-US|PD-old-95-US|PD-old-70-US" -incategory:"Versions pages"';

export const WIKISOURCE_USER_AGENT =
  "Blackout/1.0 (https://github.com/ninoestrada/Blackout)";
