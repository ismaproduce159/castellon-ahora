import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import WebSocketImpl from "ws";

/**
 * Cliente con SERVICE ROLE (salta RLS). Solo para scripts de sincronización,
 * cron y operaciones administrativas ya autorizadas. Nunca en el navegador.
 * Inicialización perezosa para no romper `next build` sin variables.
 */
let admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!admin) {
    admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      // Node < 22 no tiene WebSocket global; realtime-js lo exige al construir el cliente
      ...(typeof globalThis.WebSocket === "undefined" ? { realtime: { transport: WebSocketImpl as unknown as typeof WebSocket } } : {}),
    });
  }
  return admin;
}
