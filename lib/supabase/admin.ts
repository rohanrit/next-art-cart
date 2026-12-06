import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./env";

export function createSupabaseAdminClient() {
  const { url, publishableKey } = getSupabasePublicConfig();

  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}