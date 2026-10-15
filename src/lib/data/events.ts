import "server-only";
import { withinRadius, type LatLng } from "@/lib/geo";
import { EventSchema, type Event, type EventQuery } from "@/lib/schemas";
import { humanizeTitle, normalizeForSearch } from "@/lib/text";
import { getTodayInCastellon, overlaps } from "@/lib/time";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { getMemoryStore } from "./memory-store";
import { ensureFresh, ensureFreshDb, isDbMode } from "./sync";
import { likeEscape, parseRow, parseRows } from "./util";

const EVENT_TTL_MINUTES = 120;

/** Presentación: títulos legibles (la agenda oficial los publica en mayúsculas); el dato almacenado no cambia. */
function present(e: Event): Event {
  return { ...e, title: humanizeTitle(e.title) };
}

async function memoryEvents(): Promise<Event[]> {
  await ensureFresh("castello_tourism_agenda", EVENT_TTL_MINUTES);
  return [...getMemoryStore().events.values()];
}

export async function getEvents(query: Partial<EventQuery> = {}): Promise<Event[]> {
  const { today } = getTodayInCastellon();
  const from = query.from ?? today;
  const to = query.to ?? "2999-12-31";
  const limit = query.limit ?? 60;
  const q = query.q ? normalizeForSearch(query.q) : null;

  if (isDbMode()) {
    await ensureFreshDb("castello_tourism_agenda", EVENT_TTL_MINUTES);
    const db = getSupabaseAdmin()!;
    return memo(`events:${JSON.stringify({ ...query, from, to })}`, TTL.short, async () => {
      let sel = db.from("events").select("*").eq("status", "PUBLISHED").lte("start_date", to).order("start_date").order("start_time", { nullsFirst: false }).limit(limit);
      // end_date >= from  OR (end_date is null AND start_date >= from)
      sel = sel.or(`end_date.gte.${from},and(end_date.is.null,start_date.gte.${from})`);
      if (query.category) sel = sel.eq("category", query.category);
      if (query.free) sel = sel.eq("is_free", true);
      if (query.q) sel = sel.ilike("title", `%${likeEscape(query.q)}%`);
      if (query.updated_since) sel = sel.gte("updated_at", query.updated_since);
      const { data, error } = await sel;
      if (error) throw new Error(error.message);
      return parseRows(EventSchema, data, "events").map(present);
    });
  }

  const all = await memoryEvents();
  return all
    .filter((e) => e.status === "PUBLISHED" && overlaps(e.start_date, e.end_date, from, to))
    .filter((e) => !query.category || e.category === query.category)
    .filter((e) => !query.free || e.is_free)
    .filter((e) => !q || normalizeForSearch(`${e.title} ${e.venue ?? ""} ${e.description ?? ""}`).includes(q))
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || (a.start_time ?? "99").localeCompare(b.start_time ?? "99"))
    .slice(0, limit)
    .map(present);
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("events").select("*").eq("slug", slug).maybeSingle();
    const e = parseRow(EventSchema, data, "event");
    return e ? present(e) : null;
  }
  const all = await memoryEvents();
  const found = all.find((e) => e.slug === slug);
  return found ? present(found) : null;
}

export async function getTodayEvents(limit = 12): Promise<Event[]> {
  const { today } = getTodayInCastellon();
  return getEvents({ from: today, to: today, limit });
}

export async function getTomorrowEvents(limit = 12): Promise<Event[]> {
  const { tomorrow } = getTodayInCastellon();
  return getEvents({ from: tomorrow, to: tomorrow, limit });
}

export async function getWeekendEvents(limit = 12): Promise<Event[]> {
  const { today, weekend } = getTodayInCastellon();
  // Si ya estamos en fin de semana, no mostrar los días ya pasados
  return getEvents({ from: weekend.start > today ? weekend.start : today, to: weekend.end, limit });
}

export async function getWeekEvents(limit = 30): Promise<Event[]> {
  const { today, week } = getTodayInCastellon();
  return getEvents({ from: today, to: week.end, limit });
}

export async function getFreeEvents(limit = 12): Promise<Event[]> {
  return getEvents({ free: true, limit });
}

export async function getEventsNear(center: LatLng, radiusM = 1500, limit = 20): Promise<Array<Event & { distance_m: number }>> {
  const events = await getEvents({ limit: 300 });
  return withinRadius(events, center, radiusM)
    .slice(0, limit)
    .map((x) => ({ ...x.item, distance_m: Math.round(x.distance) }));
}

/** Slugs para sitemap (eventos vigentes). */
export async function getEventSlugs(): Promise<Array<{ slug: string; updated_at?: string }>> {
  const events = await getEvents({ limit: 500 });
  return events.map((e) => ({ slug: e.slug, updated_at: e.updated_at }));
}

export async function getEventsLastSync(): Promise<string | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("source_sync_runs").select("finished_at").eq("source_id", "castello_tourism_agenda").neq("status", "RUNNING").order("started_at", { ascending: false }).limit(1).maybeSingle();
    return (data as { finished_at: string | null } | null)?.finished_at ?? null;
  }
  const t = getMemoryStore().syncedAt.get("castello_tourism_agenda");
  return t ? new Date(t).toISOString() : null;
}
