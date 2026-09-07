import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { fetchBuffer } from "@/lib/http";
import { logger } from "@/lib/logger";

/**
 * Copia de las imágenes de fuentes oficiales (noticias del Ayuntamiento, etc.) en nuestro Storage.
 * Motivo: el optimizador de imágenes de Vercel no consigue conectar con castello.es y las URL
 * oficiales sin extensión ni caché caducan. La copia se cita con la fuente de la noticia.
 * Idempotente: la ruta se deriva de la URL original (sha1), así una imagen se descarga una sola vez.
 */
export const SOURCE_IMAGES_BUCKET = "source-images";
const MAX_BYTES = 8 * 1024 * 1024;

export function mirroredPath(url: string, folder: string): string {
  return `${folder}/${createHash("sha1").update(url).digest("hex")}.webp`;
}

export function isMirrored(url: string | null | undefined): boolean {
  return Boolean(url && /\/storage\/v1\/object\/public\/source-images\//.test(url));
}

export async function mirrorImageToStorage(db: SupabaseClient, url: string, folder: string): Promise<string | null> {
  const path = mirroredPath(url, folder);
  const storage = db.storage.from(SOURCE_IMAGES_BUCKET);
  const publicUrl = storage.getPublicUrl(path).data.publicUrl;
  try {
    // ¿Ya existe? (una petición ligera antes de descargar de la fuente)
    const dir = path.slice(0, path.lastIndexOf("/"));
    const file = path.slice(path.lastIndexOf("/") + 1);
    const { data: existing } = await storage.list(dir, { search: file, limit: 1 });
    if (existing?.some((f) => f.name === file)) return publicUrl;

    const bytes = await fetchBuffer(url, { timeoutMs: 20000, retries: 1, minIntervalMs: 500 });
    if (bytes.byteLength > MAX_BYTES) throw new Error(`imagen demasiado grande (${bytes.byteLength} bytes)`);
    const meta = await sharp(bytes).metadata();
    if (!meta.width || !meta.height) throw new Error("no es una imagen");
    const webp = await sharp(bytes).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    const { error } = await storage.upload(path, webp, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
    if (error) throw new Error(error.message);
    return publicUrl;
  } catch (err) {
    logger.warn("images.mirror_failed", { url: url.slice(0, 120), error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

/** Reemplaza en una tabla las imágenes que aún apuntan a la fuente por su copia en Storage (lotes). */
async function mirrorTableImages(db: SupabaseClient, table: "news" | "places", folder: string, orderBy: string, limit: number): Promise<{ checked: number; mirrored: number; failed: number }> {
  const { data, error } = await db.from(table).select("id, image_url").not("image_url", "is", null).not("image_url", "like", "%/storage/v1/object/public/source-images/%").not("image_url", "like", "/media/%").order(orderBy, { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<{ id: string; image_url: string }>;
  let mirrored = 0;
  let failed = 0;
  for (const r of rows) {
    const copy = await mirrorImageToStorage(db, r.image_url, folder);
    if (!copy) {
      failed++;
      continue;
    }
    const { error: e } = await db.from(table).update({ image_url: copy }).eq("id", r.id);
    if (e) failed++;
    else mirrored++;
  }
  return { checked: rows.length, mirrored, failed };
}

/** Noticias: fotos del Ayuntamiento (Vercel no alcanza castello.es y el optimizador las necesita). */
export function mirrorNewsImages(db: SupabaseClient, limit = 60) {
  return mirrorTableImages(db, "news", "news", "published_at", limit);
}

/** Lugares: fotos libres de Wikimedia Commons (upload.wikimedia.org devuelve 429 al optimizador sin User-Agent). */
export function mirrorPlaceImages(db: SupabaseClient, limit = 60) {
  return mirrorTableImages(db, "places", "places", "updated_at", limit);
}
