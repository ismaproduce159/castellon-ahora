/**
 * Visibilidad de los datos de demostración (filas `is_demo=true`, títulos con «[DEMO]»).
 * Sirven para desarrollo y para enseñar el producto, pero nunca deben salir en el sitio público:
 *  - en producción se ocultan siempre (listados, fichas, sitemap, «cerca de ti»);
 *  - `SHOW_DEMO_DATA=1` los fuerza (p. ej. en una preview de Vercel) y `SHOW_DEMO_DATA=0` los oculta en desarrollo.
 * El panel de administración sigue viéndolos para poder borrarlos.
 */
export function demoDataVisible(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.SHOW_DEMO_DATA === "1") return true;
  if (env.SHOW_DEMO_DATA === "0") return false;
  return env.NODE_ENV !== "production";
}

/** Quita los elementos de demostración cuando no deben mostrarse. */
export function withoutHiddenDemo<T extends { is_demo?: boolean | null }>(items: T[], env: NodeJS.ProcessEnv = process.env): T[] {
  return demoDataVisible(env) ? items : items.filter((i) => !i.is_demo);
}
