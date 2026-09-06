import { readFileSync } from "node:fs";
import path from "node:path";

/** Carga .env.local / .env en scripts (Next.js no lo hace fuera del servidor). */
export function loadEnv(root = process.cwd()) {
  for (const file of [".env", ".env.local"]) {
    try {
      const text = readFileSync(path.join(root, file), "utf8");
      for (const line of text.split("\n")) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
        if (!m || line.trim().startsWith("#")) continue;
        let v = m[2];
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        if (process.env[m[1]] === undefined) process.env[m[1]] = v;
      }
    } catch {
      /* archivo opcional */
    }
  }
}
