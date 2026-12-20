import { createClient } from "@supabase/supabase-js";

// Clean Supabase URL and key to strip accidental spaces, quotes, trailing slashes, or /rest/v1
const rawUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim().replace(/^["']|["']$/g, "");
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "")
  .trim()
  .replace(/^["']|["']$/g, "");

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing Supabase URL or Anon Key. Check your .env file!");
}

// Create and export the Supabase client for browser usage
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
