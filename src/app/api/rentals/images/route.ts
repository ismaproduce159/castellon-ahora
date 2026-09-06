import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { LIMITS } from "@/lib/config";
import { rateLimit } from "@/lib/data/leads";
import { addRentalImage, getRentalById } from "@/lib/data/rentals";
import { isDbMode } from "@/lib/data/sync";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const MAX_BYTES = 12 * 1024 * 1024;

/**
 * Subida de imágenes de un anuncio: compresión, WebP, thumbnail y eliminación de
 * metadatos EXIF (incluido GPS). Destino: Supabase Storage (bucket rental-images)
 * o, sin Supabase, public/uploads (solo desarrollo).
 */
export async function POST(req: Request) {
  return withHandler("rentals.images", async () => {
    if (!rateLimit(`images:${rateKeyFromRequest(req)}`, 40, 60 * 60000)) return fail("Demasiadas subidas", 429);
    const form = await req.formData();
    const listingId = String(form.get("listing_id") ?? "");
    const file = form.get("file");
    const position = Number(form.get("position") ?? 0);
    const cover = String(form.get("cover")) === "true";
    if (!listingId || !(file instanceof File)) return fail("Faltan datos");
    if (file.size > MAX_BYTES) return fail("Imagen demasiado grande (máx. 12 MB)");
    const listing = await getRentalById(listingId);
    if (!listing) return fail("Anuncio no encontrado", 404);
    if (listing.images.length >= LIMITS.rentalImagesMax) return fail(`Máximo ${LIMITS.rentalImagesMax} imágenes`);

    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input).metadata();
    if (!meta.format || !["jpeg", "png", "webp", "heif", "avif", "gif"].includes(meta.format)) return fail("Formato de imagen no soportado");
    // rotate() aplica la orientación EXIF y, al no llamar a withMetadata(), se descartan todos los metadatos (GPS incluido)
    const main = await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const thumb = await sharp(input).rotate().resize({ width: 480, height: 360, fit: "cover" }).webp({ quality: 72 }).toBuffer();
    const hash = createHash("sha256").update(main.data).digest("hex").slice(0, 32);
    const id = randomUUID();
    const base = `${listingId}/${id}`;

    let url: string;
    let thumbnailUrl: string;
    if (isDbMode()) {
      const storage = getSupabaseAdmin()!.storage.from("rental-images");
      const up1 = await storage.upload(`${base}.webp`, main.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (up1.error) return fail(`Storage: ${up1.error.message}`, 500);
      const up2 = await storage.upload(`${base}-thumb.webp`, thumb, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (up2.error) return fail(`Storage: ${up2.error.message}`, 500);
      url = storage.getPublicUrl(`${base}.webp`).data.publicUrl;
      thumbnailUrl = storage.getPublicUrl(`${base}-thumb.webp`).data.publicUrl;
    } else {
      // Solo desarrollo local: en producción el almacenamiento es Supabase Storage (sistema de archivos efímero en serverless)
      if (process.env.NODE_ENV === "production") return fail("Almacenamiento de imágenes no configurado (Supabase Storage)", 503);
      const dir = path.join(process.cwd(), "public", "uploads", "rentals", listingId);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, `${id}.webp`), main.data);
      await writeFile(path.join(dir, `${id}-thumb.webp`), thumb);
      url = `/uploads/rentals/${listingId}/${id}.webp`;
      thumbnailUrl = `/uploads/rentals/${listingId}/${id}-thumb.webp`;
    }
    await addRentalImage({ rental_listing_id: listingId, url, thumbnail_url: thumbnailUrl, width: main.info.width, height: main.info.height, position, cover, hash });
    return ok({ ok: true, url, thumbnail_url: thumbnailUrl }, { status: 201 });
  });
}
