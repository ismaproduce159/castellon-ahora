import "server-only";
import type { Address, AddressSuggestion, Street } from "@/lib/schemas";
import { normalizeForSearch } from "@/lib/text";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { getMemoryStore } from "./memory-store";
import { isDbMode } from "./sync";
import { fuzzyScore } from "./search";

/** «carrer major 12», «Mayor, 12», «av del mar 5 bis» → { street: "major", number: "12" } */
export function parseAddressQuery(q: string): { street: string; number: string | null } {
  const norm = normalizeForSearch(q).replace(/[,;]/g, " ").replace(/\s+/g, " ").trim();
  const m = norm.match(/^(.*?)(?:\s+n(?:º|umero|\.)?\s*)?(\d{1,4}\s?[a-z]?)(?:\s+(?:bis|dup|piso|pta|puerta|esc|escalera|[0-9]+[a-z]?)\b.*)?$/i);
  if (m && m[1].trim().length >= 2) return { street: m[1].trim(), number: m[2].replace(/\s+/g, "").toUpperCase() };
  return { street: norm, number: null };
}

const STOPWORDS = /^(calle|carrer|c\/|c|cl|av|avda|avenida|avinguda|plaza|placa|plaça|pl|pz|camino|cami|camí|cm|ronda|rd|paseo|passeig|ps|de|del|la|el|los|las|d)$/;

/** Equivalencias valenciano ↔ castellano frecuentes en el callejero (el Catastro publica en castellano sin acentos). */
const WORD_VARIANTS: string[][] = [
  ["major", "mayor"], ["sant", "san"], ["santa", "santa"], ["nou", "nuevo"], ["nova", "nueva"], ["vell", "viejo"], ["vella", "vieja"], ["riu", "rio"], ["mar", "mar"], ["pintor", "pintor"],
  ["escultor", "escultor"], ["metge", "medico"], ["mestre", "maestro"], ["bisbe", "obispo"], ["rei", "rey"], ["reina", "reina"], ["germans", "hermanos"], ["germanes", "hermanas"], ["joan", "juan"], ["josep", "jose"],
  ["pere", "pedro"], ["vicent", "vicente"], ["francesc", "francisco"], ["miquel", "miguel"], ["jaume", "jaime"], ["lluis", "luis"], ["ferran", "fernando"], ["enric", "enrique"], ["antoni", "antonio"], ["esteve", "esteban"],
  ["comte", "conde"], ["marques", "marques"], ["doctor", "doctor"], ["enginyer", "ingeniero"], ["arquitecte", "arquitecto"], ["poeta", "poeta"], ["cavallers", "caballeros"], ["ensenyança", "enseñanza"], ["ensenanca", "ensenanza"],
];

export function queryVariants(core: string): string[] {
  const out = new Set<string>([core]);
  const words = core.split(" ");
  words.forEach((w, i) => {
    for (const group of WORD_VARIANTS) {
      if (!group.includes(w)) continue;
      for (const alt of group) {
        if (alt === w) continue;
        const copy = [...words];
        copy[i] = alt;
        out.add(copy.join(" "));
      }
    }
  });
  return [...out].slice(0, 3);
}

/** Sugerencias de calles y direcciones a partir de lo que escribe el usuario (≥ 2 letras). */
export async function suggestAddresses(q: string, limit = 6): Promise<AddressSuggestion[]> {
  const { street, number } = parseAddressQuery(q);
  const words = street.split(" ").filter((w) => w && !STOPWORDS.test(w));
  const core = (words.length ? words.join(" ") : street).trim();
  if (core.length < 2) return [];

  const variants = queryVariants(core);
  let streets: Street[];
  if (isDbMode()) {
    streets = await memo(`streets:${variants.join("|")}`, TTL.medium, async () => {
      const merged = new Map<string, Street & { score: number }>();
      for (const v of variants) {
        const { data, error } = await getSupabaseAdmin()!.rpc("suggest_streets", { q: v, max_rows: limit });
        if (error) throw new Error(error.message);
        for (const r of (data ?? []) as Array<{ id: string; name: string; postcodes: string[] | null; addresses: number; latitude: number; longitude: number; score: number }>) {
          const prev = merged.get(r.id);
          if (!prev || prev.score < r.score) merged.set(r.id, { id: r.id, name: r.name, search: "", postcodes: r.postcodes ?? [], addresses: r.addresses, latitude: r.latitude, longitude: r.longitude, source_id: "catastro_addresses", score: r.score });
        }
      }
      // Se descartan coincidencias débiles (ruido de trigramas) salvo que sean lo único disponible
      const ranked = [...merged.values()].sort((a, b) => b.score - a.score || b.addresses - a.addresses);
      return ranked.filter((r, i) => r.score >= 0.6 || (i === 0 && r.score >= 0.45)).slice(0, limit);
    });
  } else {
    streets = [...getMemoryStore().streets.values()]
      .map((s) => ({ s, score: Math.max(...variants.map((v) => (s.search.includes(v) ? (s.search.startsWith(v) ? 1 : 0.8) : fuzzyScore(s.search, v)))) }))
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
