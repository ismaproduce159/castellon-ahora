import "server-only";
import { StreetSchema, type Address, type AddressSuggestion, type Street } from "@/lib/schemas";
import { normalizeForSearch } from "@/lib/text";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { getMemoryStore } from "./memory-store";
import { isDbMode } from "./sync";
import { parseRows } from "./util";
import { fuzzyScore } from "./search";

/** «carrer major 12», «Mayor, 12», «av del mar 5 bis» → { street: "major", number: "12" } */
export function parseAddressQuery(q: string): { street: string; number: string | null } {
  const norm = normalizeForSearch(q).replace(/[,;]/g, " ").replace(/\s+/g, " ").trim();
  const m = norm.match(/^(.*?)(?:\s+n(?:º|umero|\.)?\s*)?(\d{1,4}\s?[a-z]?)(?:\s+(?:bis|dup|piso|pta|puerta|esc|escalera|[0-9]+[a-z]?)\b.*)?$/i);
  if (m && m[1].trim().length >= 2) return { street: m[1].trim(), number: m[2].replace(/\s+/g, "").toUpperCase() };
  return { street: norm, number: null };
}

const STOPWORDS = /^(calle|carrer|c\/|c|cl|av|avda|avenida|avinguda|plaza|placa|plaça|pl|pz|camino|cami|camí|cm|ronda|rd|paseo|passeig|ps|de|del|la|el|los|las|d)$/;

/** Sugerencias de calles y direcciones a partir de lo que escribe el usuario (≥ 2 letras). */
export async function suggestAddresses(q: string, limit = 6): Promise<AddressSuggestion[]> {
  const { street, number } = parseAddressQuery(q);
  const words = street.split(" ").filter((w) => w && !STOPWORDS.test(w));
  const core = (words.length ? words.join(" ") : street).trim();
  if (core.length < 2) return [];

  let streets: Street[];
  if (isDbMode()) {
    streets = await memo(`streets:${core}`, TTL.medium, async () => {
      const { data, error } = await getSupabaseAdmin()!.rpc("suggest_streets", { q: core, max_rows: limit });
      if (error) throw new Error(error.message);
      return parseRows(StreetSchema.omit({ search: true, source_id: true }).extend({ score: StreetSchema.shape.addresses.optional() }).passthrough(), data, "streets").map((r) => ({ ...r, search: "", source_id: "catastro_addresses" }) as Street);
    });
  } else {
    streets = [...getMemoryStore().streets.values()]
      .map((s) => ({ s, score: s.search.includes(core) ? (s.search.startsWith(core) ? 1 : 0.8) : fuzzyScore(s.search, core) }))
      .filter((x) => x.score >= 0.4)
      .sort((a, b) => b.score - a.score || b.s.addresses - a.s.addresses)
      .slice(0, limit)
      .map((x) => x.s);
  }
  if (!streets.length) return [];

  if (number) {
    const addresses = await addressesFor(streets.map((s) => s.id), number);
    const exact: AddressSuggestion[] = addresses.map((a) => ({ type: "address", id: a.id, label: `${a.street}, ${a.number}`, sublabel: [a.postcode, "Castelló de la Plana"].filter(Boolean).join(" · "), latitude: a.latitude, longitude: a.longitude, score: 1 }));
    if (exact.length) return exact.slice(0, limit);
  }
  return streets.map((s, i) => ({ type: "street", id: s.id, label: s.name, sublabel: [s.postcodes.slice(0, 2).join("/"), `${s.addresses} números`].filter(Boolean).join(" · "), latitude: s.latitude, longitude: s.longitude, score: 1 - i * 0.05 }));
}

async function addressesFor(streetIds: string[], number: string): Promise<Address[]> {
  const n = number.toUpperCase();
  const variants = [...new Set([n, n.replace(/[A-Z]$/, "")].filter(Boolean))];
  if (isDbMode()) {
    const { data, error } = await getSupabaseAdmin()!.from("addresses").select("*").in("street_id", streetIds).in("number", variants).limit(20);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Address[];
    // Orden: coincidencia exacta primero, luego el orden de las calles sugeridas
    return rows.sort((a, b) => Number(b.number === n) - Number(a.number === n) || streetIds.indexOf(a.street_id) - streetIds.indexOf(b.street_id));
  }
  const ids = new Set(streetIds);
  return [...getMemoryStore().addresses.values()].filter((a) => ids.has(a.street_id) && variants.includes(a.number)).sort((a, b) => streetIds.indexOf(a.street_id) - streetIds.indexOf(b.street_id)).slice(0, 20);
}

export async function countAddresses(): Promise<number> {
  if (isDbMode()) {
    const { count } = await getSupabaseAdmin()!.from("addresses").select("id", { count: "exact", head: true });
    return count ?? 0;
  }
  return getMemoryStore().addresses.size;
}
