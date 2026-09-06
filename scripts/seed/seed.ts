/**
 * Carga en Supabase los lugares curados, playas, zonas y (opcionalmente) datos DEMO.
 *   npm run db:seed            → curados + playas + zonas
 *   npm run db:seed -- --demo  → además alquileres y promociones DEMO (is_demo=true)
 */
import { loadEnv } from "../lib/load-env";
loadEnv();

async function main() {
  const { createClient } = await import("@supabase/supabase-js");
  const { BEACHES, CURATED_PLACES, DEMO_PROMOTIONS, DEMO_RENTALS, RENTAL_ZONES } = await import("../../src/lib/data/seed-demo");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY");
  const { serverClientOptions } = await import("../../src/lib/supabase/node-options");
  const db = createClient(url, key, await serverClientOptions());
  const demo = process.argv.includes("--demo");

  const up = async (table: string, rows: unknown[], onConflict = "id") => {
    const { error } = await db.from(table).upsert(rows as Record<string, unknown>[], { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
    console.log(`[seed] ${table}: ${rows.length}`);
  };
  await up("rental_zones", RENTAL_ZONES, "slug");
  await up("places", CURATED_PLACES);
  await up("beaches", BEACHES);
  if (demo) {
    // En memoria los ids demo son cadenas; en PostgreSQL las tablas usan uuid → uuid determinista por nombre
    const { createHash } = await import("node:crypto");
    const uuidFrom = (name: string) => {
      const h = createHash("sha256").update(`castellon-ahora-demo:${name}`).digest("hex");
      return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
    };
    await up("rental_listings", DEMO_RENTALS.map(({ images: _i, ...r }) => { void _i; return { ...r, id: uuidFrom(r.id) }; }));
    await up("promotions", DEMO_PROMOTIONS.map((p) => ({ ...p, id: uuidFrom(p.id) })));
    console.log("[seed] datos DEMO cargados (is_demo=true). Elimínalos antes de producción: delete from rental_listings where is_demo; delete from promotions where is_demo;");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
