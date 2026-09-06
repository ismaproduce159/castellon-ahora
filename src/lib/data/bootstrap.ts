import "server-only";
import { getMemoryStore, type MemoryStore } from "./memory-store";
import { CURATED_PLACES, DEMO_PROMOTIONS, DEMO_RENTALS } from "./seed-demo";

/**
 * Modo memoria: carga lugares curados y datos DEMO (marcados) una sola vez.
 * En modo base de datos no hace nada: los datos se cargan con `npm run db:seed`.
 */
export function ensureSeeded(): MemoryStore {
  const store = getMemoryStore();
  if (store.seeded) return store;
  for (const p of CURATED_PLACES) store.places.set(p.id, p);
  for (const r of DEMO_RENTALS) store.rentals.set(r.id, r);
  for (const p of DEMO_PROMOTIONS) store.promotions.set(p.id, p);
  store.seeded = true;
  return store;
}
