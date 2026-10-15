/**
 * Descarga las fotos de Wikimedia Commons referenciadas en el contenido estático (categorías, transporte, guías),
 * las convierte a WebP y las guarda en public/media/, reescribiendo las URL a rutas locales. Los créditos
 * (credit/credit_url) se conservan. Evita los 429 de upload.wikimedia.org al optimizador de imágenes.
 *   npx tsx scripts/fetch-static-media.ts
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const FILES = ["src/content/category-media.ts", "src/content/transport-media.ts", "src/content/guides.ts", "src/lib/data/seed-demo.ts", "src/app/page.tsx"];
const UA = "CastellonAhora/1.0 (+https://castellon-ahora.vercel.app; contacto)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(url: string): Promise<Buffer> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429) throw new Error(`${res.status} ${url}`);
    await sleep(3000 * (attempt + 1)); // Commons limita por ráfagas: esperar y reintentar
  }
  throw new Error(`429 persistente ${url}`);
}

async function main() {
  const sharp = (await import("sharp")).default;
  for (const file of FILES) {
    let src = readFileSync(file, "utf8");
    const urls = [...new Set(src.match(/https:\/\/upload\.wikimedia\.org\/[^"']+/g) ?? [])];
    for (const url of urls) {
      const name = createHash("sha1").update(url).digest("hex").slice(0, 16) + ".webp";
      const out = path.join("public/media", name);
      if (!existsSync(out)) {
        const bytes = await download(url);
        const webp = await sharp(bytes).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
        writeFileSync(out, webp);
        console.log(`${file}: ${url.split("/").pop()?.slice(0, 50)} -> /media/${name} (${Math.round(webp.length / 1024)} KB)`);
        await sleep(1100);
      }
      src = src.split(url).join(`/media/${name}`);
    }
    writeFileSync(file, src);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
