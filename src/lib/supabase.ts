import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null when the project has no Supabase keys yet: the app then runs on device-only accounts. */
export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/** One row per user holding the whole app state as JSON (see supabase/schema.sql). */
export const TABLE = "user_data";
