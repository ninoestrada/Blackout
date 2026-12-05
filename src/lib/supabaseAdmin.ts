/**
 * Blackout's Supabase admin client.
 * Handles privileged database operations from the server.
 */

import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Creates a Supabase client for database operations that require admin access.
 *
 * @returns The Supabase admin client.
 * @throws If the Supabase URL or secret key is missing.
 */
export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Missing Supabase configuration.");
  }

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
