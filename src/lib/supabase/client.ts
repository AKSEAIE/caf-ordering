import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

// Browser client: anon key, session in cookies, subject to RLS.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
