/**
 * Blackout's book seed script.
 * Populates the database with a fixed collection of backup books.
 */

import { createClient } from "@supabase/supabase-js";

const BACKUP_BOOKS = [
  { id: 64317, title: "The Great Gatsby" },
  { id: 67138, title: "The Sun Also Rises" },
  { id: 75201, title: "A Farewell to Arms" },
  { id: 75170, title: "The Sound and the Fury" },
  { id: 77600, title: "The Maltese Falcon" },
  { id: 174, title: "The Picture of Dorian Gray" },
  { id: 84, title: "Frankenstein" },
  { id: 11, title: "Alice's Adventures in Wonderland" },
  { id: 600, title: "Notes from Underground" },
  { id: 71865, title: "Mrs. Dalloway" },
];

/**
 * Downloads and stores the backup books in the database.
 *
 * @throws If the database configuration is missing,
 * or a book fails to download or save.
 */
async function seedBooks(): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Missing Supabase configuration.");
  }

  if (supabaseUrl !== "http://127.0.0.1:54321") {
    throw new Error("This script must use the local database.");
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  for (const book of BACKUP_BOOKS) {
    const bookTextUrl = `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.txt`;

    console.log(`Downloading ${book.title}...`);

    const response = await fetch(bookTextUrl, {
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`Failed to download ${book.title}.`);
    }

    const contentType = response.headers.get("content-type");

    if (!contentType?.includes("text/plain")) {
      throw new Error(`Invalid text format for ${book.title}.`);
    }

    const downloadedText = await response.text();

    const bookText = downloadedText
      .replace(
        /^[\s\S]*?\*\*\* START OF THE PROJECT GUTENBERG EBOOK[^\n]*\n/i,
        "",
      )
      .replace(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK[\s\S]*$/i, "")
      .trim();

    if (bookText.split(/\s+/).length < 200) {
      throw new Error(`Not enough text in ${book.title}.`);
    }

    const { error } = await supabase.from("books").upsert(
      {
        book_text: bookText,
        gutenberg_id: book.id,
        source_url: bookTextUrl,
        title: book.title,
      },
      {
        ignoreDuplicates: true,
        onConflict: "gutenberg_id",
      },
    );

    if (error) {
      throw new Error(`Failed to save ${book.title}: ${error.message}`);
    }

    console.log(`Processed ${book.title}.`);
  }

  console.log("Backup book collection is ready.");
}

seedBooks().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
