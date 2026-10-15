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

/** Palabras que van en minúscula dentro de un título (castellano y valenciano). */
const TITLE_SMALL_WORDS = new Set([
  "a", "al", "als", "amb", "ante", "bajo", "con", "contra", "d", "de", "del", "dels", "desde", "durante", "e", "el", "els", "en", "entre",
  "hacia", "hasta", "i", "la", "las", "les", "lo", "los", "mediante", "ni", "o", "para", "per", "por", "que", "segons", "según", "sin", "sobre",
  "tras", "u", "un", "una", "unas", "uno", "unos", "y",
]);
/** Siglas habituales en la agenda que deben conservarse en mayúsculas. */
const TITLE_ACRONYMS = new Set(["UJI", "DJ", "DJS", "TV", "ONG", "UE", "EEUU", "USA", "UK", "VIP", "CD", "CB", "CF", "FC", "RTVE", "CEU", "UCH", "IVAM", "MACBA", "UNED", "AMPA", "CEIP", "IES", "3D", "4K"]);
const ROMAN = /^[IVXLCDM]+$/;

function capitalizeToken(token: string): string {
  // Capitaliza la primera letra de cada parte (guiones, apóstrofos: "l'alcora" → "L'Alcora")
  return token.replace(/(^|[-'’/])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase("es"));
}

/**
 * Convierte un título escrito ÍNTEGRAMENTE EN MAYÚSCULAS (habitual en agendas oficiales) a un título legible:
 * "XII MARCHA CONTRA EL CÁNCER DE MAMA" → "XII Marcha contra el Cáncer de Mama". Los títulos con mayúsculas y
 * minúsculas mezcladas se devuelven tal cual (solo se normalizan los espacios): el dato de origen no se altera.
 */
export function humanizeTitle(input: string | null | undefined): string {
  const text = (input ?? "").replace(/\s+/g, " ").trim();
  const letters = text.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4) return text;
  const upper = letters.replace(/[^\p{Lu}]/gu, "").length;
  if (upper / letters.length < 0.9) return text;
  const tokens = text.split(" ");
  let startOfPhrase = true;
  return tokens
    .map((raw, i) => {
      const core = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      let out: string;
      if (!core) out = raw;
      else if (ROMAN.test(core) || TITLE_ACRONYMS.has(core) || /\d/.test(core)) out = raw;
      else {
        const lower = raw.toLocaleLowerCase("es");
        const small = TITLE_SMALL_WORDS.has(core.toLocaleLowerCase("es"));
        out = small && !startOfPhrase && i > 0 ? lower : capitalizeToken(lower);
      }
      startOfPhrase = /[.:!?¡¿«("]$/.test(raw) || /[.:!?]$/.test(core === raw ? "" : raw);
      return out;
    })
    .join(" ");
}
