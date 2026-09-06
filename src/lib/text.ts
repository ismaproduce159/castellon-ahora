import { createHash } from "node:crypto";

/** Slug URL-safe sin acentos: "Platja del Pinar" → "platja-del-pinar" */
export function slugify(input: string, maxLength = 90): string {
  const s = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s.slice(0, maxLength).replace(/-+$/g, "") || "item";
}

/** Hash estable (sha256 hex) para detección de cambios y deduplicación. */
export function stableHash(value: unknown): string {
  const json = typeof value === "string" ? value : JSON.stringify(sortKeys(value));
  return createHash("sha256").update(json).digest("hex");
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.keys(v as Record<string, unknown>)
        .sort()
        .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
    );
  }
  return v;
}

/** Elimina etiquetas HTML y shortcodes tipo [vc_row], decodifica entidades básicas y normaliza espacios. */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/\[\/?[a-z_]+[^\]]*\]/gi, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—",
  laquo: "«", raquo: "»", iexcl: "¡", iquest: "¿", eacute: "é", aacute: "á", iacute: "í", oacute: "ó", uacute: "ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", ccedil: "ç", egrave: "è", agrave: "à", ograve: "ò",
};

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => ENTITIES[name] ?? m);
}

export function truncate(s: string, max = 160): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).trim()}…`;
}

/** Normaliza para búsqueda: minúsculas, sin acentos. */
export function normalizeForSearch(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Token no predecible (URL-safe). */
export function randomToken(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Buffer.from(arr).toString("base64url");
}

export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.length < 9) return null;
  return digits.startsWith("+") ? digits : digits.length === 9 ? `+34${digits}` : `+${digits}`;
}
