"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_PUBLIC } from "@/lib/config";

let client: SupabaseClient | null = null;

/** Cliente Supabase para componentes cliente (solo clave anónima). */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) client = createBrowserClient(SUPABASE_PUBLIC.url, SUPABASE_PUBLIC.anonKey);
  return client;
}
