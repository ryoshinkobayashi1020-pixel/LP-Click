import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Plain anon-key client for unauthenticated tracking endpoints (/t/[id], /go/[id]).
// No session/cookies involved — RLS policies grant anon SELECT on lps and
// INSERT on access_logs/click_logs.
export function getSupabasePublicClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}
