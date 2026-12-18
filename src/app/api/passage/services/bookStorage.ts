/**
 * Blackout's book storage service.
 * Retrieves backup books from the database.
 */
import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabaseAdmin";

/**
 * Retrieves the text of a randomly selected backup book.
 *
 * @returns The full text of the selected book.
 * @throws If the books cannot be retrieved or no backup books are available.
 */
export async function fetchStoredBookText(): Promise<string> {
  const supabase = createSupabaseAdminClient();

  const { data: books, error } = await supabase
    .from("books")
    .select("gutenberg_id");

  if (error) {
    throw new Error(`Failed to retrieve backup books: ${error.message}`);
  }

  if (!books?.length) {
    throw new Error("No backup books available.");
  }

  const randomIndex = Math.floor(Math.random() * books.length);
  const selectedBook = books[randomIndex];

  const { data: book, error: bookError } = await supabase
    .from("books")
    .select("book_text")
    .eq("gutenberg_id", selectedBook.gutenberg_id)
    .single();

  if (bookError) {
    throw new Error(`Failed to retrieve backup book: ${bookError.message}`);
  }

  if (!book?.book_text?.trim()) {
    throw new Error("Backup book contains no text.");
  }

  return book.book_text;
}
