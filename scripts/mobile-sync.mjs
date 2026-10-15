/**
 * Prepara la app nativa: escribe la URL del servidor en mobile/www/config.js (pantalla «Sin conexión»)
 * y ejecuta `npx cap sync` para las plataformas indicadas.
 *   node scripts/mobile-sync.mjs            → android + ios contra producción
 *   CAP_SERVER_URL=http://10.0.2.2:3000 node scripts/mobile-sync.mjs android   → emulador contra el servidor local
 * Capacitor 8 necesita Node ≥ 22.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const url = (process.env.CAP_SERVER_URL || "https://castellon-ahora.vercel.app").replace(/\/$/, "");
writeFileSync(
  "mobile/www/config.js",
  `// Generado por scripts/mobile-sync.mjs a partir de CAP_SERVER_URL. No editar a mano.\nwindow.CASTELLON_AHORA = { serverUrl: ${JSON.stringify(url)} };\n`,
);
const platforms = process.argv.slice(2);
for (const p of platforms.length ? platforms : ["android", "ios"]) {
  console.log(`cap sync ${p} → ${url}`);
  execFileSync("npx", ["cap", "sync", p], { stdio: "inherit", env: { ...process.env, CAP_SERVER_URL: url } });
}
