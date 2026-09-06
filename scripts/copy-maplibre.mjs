// Copia el worker (módulo ES) de MapLibre a public/ para servirlo con el MIME correcto
// (Turbopack no resuelve el worker relativo a import.meta.url). Se ejecuta en postinstall.
import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const src = path.resolve("node_modules/maplibre-gl/dist");
const dst = path.resolve("public/maplibre");
mkdirSync(dst, { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) copyFileSync(path.join(src, f), path.join(dst, f));
console.log("[maplibre] worker copiado a public/maplibre");
