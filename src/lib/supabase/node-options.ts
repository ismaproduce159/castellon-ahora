import type { SupabaseClientOptions } from "@supabase/supabase-js";

/** Opciones para clientes de servidor: en Node < 22 no existe WebSocket global y realtime-js lo requiere. */
export async function serverClientOptions(): Promise<SupabaseClientOptions<"public">> {
  const opts: SupabaseClientOptions<"public"> = { auth: { persistSession: false, autoRefreshToken: false } };
  if (typeof globalThis.WebSocket === "undefined") {
    const ws = await import("ws");
    opts.realtime = { transport: ws.default as unknown as typeof WebSocket };
  }
  return opts;
}
