/**
 * Copia a Supabase Storage (bucket source-images) las fotos de lugares y noticias que aún apuntan a la fuente
 * (Wikimedia Commons, castello.es). Idempotente; el cron de imágenes hace lo mismo por lotes.
 *   npx tsx scripts/mirror-images.ts
 */
import { loadEnv } from "./lib/load-env";
loadEnv();

async function main() {
  const { createClient } = await import("@supabase/supabase-js");
  const { serverClientOptions } = await import("../src/lib/supabase/node-options");
  const { mirrorNewsImages, mirrorPlaceImages } = await import("../src/lib/images/mirror");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  const db = createClient(url, key, await serverClientOptions());
  for (const [name, fn] of [["places", mirrorPlaceImages], ["news", mirrorNewsImages]] as const) {
    for (let i = 0; i < 10; i++) {
      const r = await fn(db, 40);
      console.log(`[mirror] ${name}:`, r);
      if (r.checked === 0 || r.mirrored === 0) break;
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
