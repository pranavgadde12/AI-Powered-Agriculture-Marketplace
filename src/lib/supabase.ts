import { createClient } from "@supabase/supabase-js";

// Real Supabase credentials come from NEXT_PUBLIC_SUPABASE_URL and
// NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example). When they are not set,
// fall back to placeholder values so `next build` can prerender pages
// that import this module; auth calls will fail at runtime until real
// keys are configured — nothing here pretends to be a live backend.
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
