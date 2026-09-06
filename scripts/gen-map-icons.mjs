// Genera src/components/map/marker-icons.generated.ts con los trazados SVG (Phosphor, estilo fill)
// usados para los pines del mapa. Ejecutar tras cambiar la lista: node scripts/gen-map-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const ICONS = ["fork-knife", "fish", "coffee", "beer-stein", "martini", "music-notes", "bed", "shopping-bag", "palette", "bank", "tree", "umbrella", "camera", "barbell", "baby", "first-aid", "wrench", "bus", "tram", "train", "letter-circle-p", "calendar-blank", "tag", "key", "map-pin", "house", "navigation-arrow", "star"];
const dir = path.resolve("node_modules/@phosphor-icons/core/assets/fill");
const out = {};
for (const name of ICONS) {
  const svg = readFileSync(path.join(dir, `${name}-fill.svg`), "utf8");
  const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
  if (!paths.length) throw new Error(`sin path: ${name}`);
  out[name] = paths.join(" ");
}
const body = `// Generado por scripts/gen-map-icons.mjs a partir de @phosphor-icons/core (MIT). No editar a mano.\n// Trazados en un lienzo de 256×256.\nexport const MARKER_ICON_PATHS: Record<string, string> = ${JSON.stringify(out, null, 2)};\n`;
writeFileSync(path.resolve("src/components/map/marker-icons.generated.ts"), body);
console.log(`[map-icons] ${ICONS.length} iconos generados`);
