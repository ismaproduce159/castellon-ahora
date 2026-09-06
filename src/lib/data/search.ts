import "server-only";
import { normalizeForSearch } from "@/lib/text";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getBeaches } from "./beaches";
import { getEvents } from "./events";
import { getNews } from "./news";
import { getPlaces } from "./places";
import { listActivePromotions } from "./promotions";
import { listRentals } from "./rentals";
import { isDbMode } from "./sync";
import { getStops } from "./transport";

export type SearchEntityType = "event" | "place" | "rental" | "promotion" | "news" | "beach" | "stop";

export interface SearchResult {
  type: SearchEntityType;
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
  score: number;
}

/** Sinónimos bidireccionales (Grao/Grau, piso/apartamento, bar/restaurante, bus/autobús…). */
const SYNONYM_GROUPS: string[][] = [
  ["grao", "grau"],
  ["piso", "apartamento", "vivienda"],
  ["bar", "restaurante", "tapas"],
  ["bus", "autobus", "autobús", "tucs"],
  ["playa", "platja"],
  ["alquiler", "lloguer", "alquileres"],
  ["habitacion", "habitación", "room"],
  ["evento", "eventos", "agenda", "plan", "planes"],
  ["tram", "tranvia", "tranvía"],
  ["tren", "renfe", "cercanias", "cercanías"],
  ["tiempo", "clima", "oratge"],
  ["promocion", "promociones", "oferta", "ofertas", "descuento", "descuentos"],
];

export function expandQuery(q: string): string[] {
  const base = normalizeForSearch(q);
  const tokens = base.split(/\s+/).filter(Boolean);
  const variants = new Set<string>([base]);
  for (const t of tokens) {
    for (const group of SYNONYM_GROUPS) {
      const g = group.map(normalizeForSearch);
      if (g.includes(t)) for (const alt of g) variants.add(base.replace(t, alt));
    }
  }
  return [...variants];
}

/** Similitud simple tolerante a errores: bigramas de Dice + contención. */
export function fuzzyScore(text: string, query: string): number {
  const a = normalizeForSearch(text);
  const b = normalizeForSearch(query);
  if (!a || !b) return 0;
  if (a.includes(b)) return 1;
  const bigrams = (s: string) => {
    const set = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
    return set;
  };
  const A = bigrams(a);
  const B = bigrams(b);
  let inter = 0;
  for (const x of B) if (A.has(x)) inter++;
  return (2 * inter) / (A.size + B.size);
}

const ROUTES: Record<SearchEntityType, (slug: string) => string> = {
  event: (s) => `/eventos/${s}`,
  place: (s) => `/lugares/${s}`,
  rental: (s) => `/alquileres/${s}`,
  promotion: (s) => `/promociones/${s}`,
  news: () => `/noticias`,
  beach: (s) => `/playas/${s}`,
  stop: (s) => `/transporte/paradas/${encodeURIComponent(s)}`,
};

export async function searchAll(q: string, limit = 40): Promise<SearchResult[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  const variants = expandQuery(query);

  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const merged = new Map<string, SearchResult>();
    for (const v of variants.slice(0, 4)) {
      const { data } = await db.rpc("search_all", { q: v, max_rows: limit });
      for (const r of (data ?? []) as Array<{ entity_type: SearchEntityType; id: string; slug: string; title: string; subtitle: string | null; score: number }>) {
        const key = `${r.entity_type}:${r.id}`;
        if (!merged.has(key) || merged.get(key)!.score < r.score) merged.set(key, { type: r.entity_type, id: r.id, title: r.title, subtitle: r.subtitle, href: r.entity_type === "news" ? "/noticias" : ROUTES[r.entity_type](r.slug), score: r.score });
      }
    }
    return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  }

  const [events, places, rentals, promos, news, beaches, stops] = await Promise.all([
    getEvents({ limit: 400 }),
    getPlaces({ limit: 500 }),
    listRentals({ limit: 200 }),
    listActivePromotions({ limit: 200 }),
    getNews({ limit: 100 }),
    getBeaches(),
    getStops({ limit: 3000 }).catch(() => []),
  ]);
  const candidates: Array<{ type: SearchEntityType; id: string; slug: string; title: string; subtitle: string | null; text: string; href?: string }> = [
    ...events.map((e) => ({ type: "event" as const, id: e.id, slug: e.slug, title: e.title, subtitle: e.venue ?? e.start_date, text: `${e.title} ${e.venue ?? ""} ${e.category}` })),
    ...places.map((p) => ({ type: "place" as const, id: p.id, slug: p.slug, title: p.name, subtitle: p.category, text: `${p.name} ${p.category} ${p.district ?? ""}` })),
    ...rentals.items.map((r) => ({ type: "rental" as const, id: r.id, slug: r.slug, title: r.title, subtitle: `${r.price} €/mes`, text: `${r.title} ${r.district ?? ""} ${r.property_type}` })),
    ...promos.map((p) => ({ type: "promotion" as const, id: p.id, slug: p.slug, title: p.title, subtitle: p.business_name, text: `${p.title} ${p.business_name} ${p.category ?? ""}` })),
    ...news.map((n) => ({ type: "news" as const, id: n.id, slug: n.slug, title: n.title, subtitle: n.category, text: n.title, href: n.source_url ?? "/noticias" })),
    ...beaches.map((b) => ({ type: "beach" as const, id: b.id, slug: b.slug, title: b.name, subtitle: "Playa", text: b.name })),
    ...stops.map((s) => ({ type: "stop" as const, id: s.id, slug: s.id, title: s.name, subtitle: s.route_short_names.join(", "), text: `${s.name} ${s.municipality ?? ""}` })),
  ];
  const results: SearchResult[] = [];
  for (const c of candidates) {
    let best = 0;
    for (const v of variants) best = Math.max(best, fuzzyScore(c.text, v));
    if (best >= 0.34) results.push({ type: c.type, id: c.id, title: c.title, subtitle: c.subtitle, href: c.href ?? ROUTES[c.type](c.slug), score: best });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
