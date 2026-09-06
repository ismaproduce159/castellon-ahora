import { distanceMeters } from "@/lib/geo";
import { logger } from "@/lib/logger";

/**
 * Fotos con licencia libre para fichas: Wikidata (P18) + Wikimedia Commons.
 * Reglas: solo licencias libres (CC BY / CC BY-SA / CC0 / dominio público), coincidencia por
 * referencia explícita (etiquetas wikidata / wikimedia_commons de OpenStreetMap) o por nombre
 * + coordenadas (≤ 400 m). Nunca se asigna una foto sin esa verificación. Atribución obligatoria.
 */
const UA = process.env.SCRAPER_USER_AGENT || "CastellonAhoraBot/0.1 (+https://castellon-ahora.vercel.app)";
const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const MAX_DISTANCE_M = 400;
const FREE_LICENSE_RE = /^(cc[- ]|cc0|public domain|pd\b|no restrictions|attribution)/i;

export interface FreeImage {
  url: string; // miniatura (≈1200 px) en upload.wikimedia.org
  credit: string; // «Autor · Licencia · Wikimedia Commons»
  credit_url: string; // página del fichero en Commons
  title: string; // File:…
}

let lastCall = 0;
async function politeFetch<T>(url: string, minIntervalMs = 200): Promise<T> {
  const wait = lastCall + minIntervalMs - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 80)}`);
  return (await res.json()) as T;
}

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export function isFreeLicense(shortName: string | undefined | null): boolean {
  return Boolean(shortName && FREE_LICENSE_RE.test(shortName.trim()));
}

export function formatCredit(artist: string | null, license: string): string {
  const a = artist ? stripHtml(artist).slice(0, 80) : "";
  return [a || null, license, "Wikimedia Commons"].filter(Boolean).join(" · ");
}

interface ImageInfoResponse {
  query?: { pages?: Record<string, { title: string; imageinfo?: Array<{ thumburl?: string; descriptionurl?: string; url?: string; extmetadata?: Record<string, { value: string }> }> }> };
}

/** Datos de un fichero de Commons (miniatura, autor, licencia). `null` si no es libre o no es imagen. */
export async function resolveCommonsFile(fileTitle: string, width = 1200): Promise<FreeImage | null> {
  const title = fileTitle.startsWith("File:") ? fileTitle : `File:${fileTitle}`;
  if (!/\.(jpe?g|png|webp)$/i.test(title)) return null;
  const data = await politeFetch<ImageInfoResponse>(`${COMMONS_API}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${width}&iiextmetadatafilter=Artist|LicenseShortName&titles=${encodeURIComponent(title)}`);
  const page = Object.values(data.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!info?.thumburl) return null;
  const license = info.extmetadata?.LicenseShortName?.value ?? "";
  if (!isFreeLicense(license)) return null;
  // Commons devuelve a veces el host thumb.wikimedia.org; el canónico (y el permitido por next/image) es upload.wikimedia.org
  const url = info.thumburl.split("?")[0].replace("https://thumb.wikimedia.org/", "https://upload.wikimedia.org/");
  return { url, credit: formatCredit(info.extmetadata?.Artist?.value ?? null, license), credit_url: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`, title: page.title };
}

interface WikidataEntity {
  claims?: Record<string, Array<{ mainsnak?: { datavalue?: { value: unknown } } }>>;
}

async function wikidataEntity(id: string): Promise<{ image: string | null; coords: { lat: number; lon: number } | null } | null> {
  const data = await politeFetch<{ entities?: Record<string, WikidataEntity> }>(`https://www.wikidata.org/wiki/Special:EntityData/${id}.json`);
  const ent = data.entities?.[id];
  if (!ent) return null;
  const image = (ent.claims?.P18?.[0]?.mainsnak?.datavalue?.value as string | undefined) ?? null;
  const c = ent.claims?.P625?.[0]?.mainsnak?.datavalue?.value as { latitude: number; longitude: number } | undefined;
  return { image, coords: c ? { lat: c.latitude, lon: c.longitude } : null };
}

export interface ImageLookupInput {
  name: string;
  latitude: number | null;
  longitude: number | null;
  /** Etiquetas de OSM: wikidata (Q…), wikimedia_commons (File:… / Category:…), image (URL) */
  refs?: Record<string, string>;
}

/** ¿Está la entidad a menos de MAX_DISTANCE_M del lugar? Sin coordenadas en alguno de los dos, no se acepta. */
export function isNearby(a: { lat: number; lon: number } | null, b: { latitude: number | null; longitude: number | null }, maxM = MAX_DISTANCE_M): boolean {
  if (!a || b.latitude === null || b.longitude === null) return false;
  return distanceMeters({ latitude: a.lat, longitude: a.lon }, { latitude: b.latitude, longitude: b.longitude }) <= maxM;
}

/**
 * Busca una foto libre para un lugar. Orden: referencia explícita de OSM (wikimedia_commons / wikidata)
 * → búsqueda en Wikidata por nombre con verificación de coordenadas.
 */
export async function findFreeImage(input: ImageLookupInput): Promise<FreeImage | null> {
  const refs = input.refs ?? {};
  try {
    const commonsRef = refs.wikimedia_commons?.trim();
    if (commonsRef?.startsWith("File:")) {
      const img = await resolveCommonsFile(commonsRef);
      if (img) return img;
    }
    if (refs.image && /^https?:\/\/(upload|commons)\.wikimedia\.org\//.test(refs.image)) {
      const m = refs.image.match(/\/wiki\/(File:[^?#]+)/) ?? refs.image.match(/\/([^/]+\.(?:jpe?g|png))$/i);
      if (m) {
        const img = await resolveCommonsFile(decodeURIComponent(m[1]).replace(/_/g, " "));
        if (img) return img;
      }
    }
    if (refs.wikidata && /^Q\d+$/.test(refs.wikidata)) {
      const ent = await wikidataEntity(refs.wikidata);
      if (ent?.image) {
        const img = await resolveCommonsFile(ent.image);
        if (img) return img;
      }
    }
    // Búsqueda por nombre + coordenadas
    if (input.latitude === null || input.longitude === null) return null;
    for (const lang of ["es", "ca"]) {
      const s = await politeFetch<{ search?: Array<{ id: string }> }>(`${WIKIDATA_API}?action=wbsearchentities&format=json&language=${lang}&type=item&limit=4&search=${encodeURIComponent(input.name)}`);
      for (const hit of s.search ?? []) {
        const ent = await wikidataEntity(hit.id);
        if (!ent?.image || !isNearby(ent.coords, input)) continue;
        const img = await resolveCommonsFile(ent.image);
        if (img) return img;
      }
    }
    return null;
  } catch (err) {
    logger.warn("images.lookup_failed", { name: input.name, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}
