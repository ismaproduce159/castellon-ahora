/**
 * Utilidades de tiempo ancladas a Europe/Madrid.
 * Nunca usar UTC directamente para decidir "hoy", "mañana" o "fin de semana".
 * Las fechas de eventos se manejan como cadenas ISO YYYY-MM-DD (fecha civil local).
 */
export const TIMEZONE = "Europe/Madrid";

export type IsoDate = string; // YYYY-MM-DD

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  weekday: "short",
});

export interface MadridParts {
  isoDate: IsoDate;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = domingo ... 6 = sábado */
  weekday: number;
  /** "HH:MM" */
  time: string;
}

const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function toMadridParts(date: Date = new Date()): MadridParts {
  const parts = Object.fromEntries(
    partsFmt.formatToParts(date).map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  const hour = Number(parts.hour === "24" ? "0" : parts.hour);
  return {
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour,
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: WEEKDAYS[parts.weekday] ?? 0,
    time: `${String(hour).padStart(2, "0")}:${parts.minute}`,
  };
}

/** Suma días a una fecha civil YYYY-MM-DD (aritmética de calendario, sin TZ). */
export function addDays(iso: IsoDate, days: number): IsoDate {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Día de la semana (0 domingo) de una fecha civil. */
export function weekdayOf(iso: IsoDate): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export interface TodayInCastellon {
  now: Date;
  today: IsoDate;
  tomorrow: IsoDate;
  /** Viernes-domingo de la semana actual (si ya es fin de semana, el actual). */
  weekend: { start: IsoDate; end: IsoDate };
  /** Lunes-domingo de la semana actual */
  week: { start: IsoDate; end: IsoDate };
  parts: MadridParts;
}

/** Contexto temporal local. Fuente única de verdad para "Hoy" en la app. */
export function getTodayInCastellon(now: Date = new Date()): TodayInCastellon {
  const parts = toMadridParts(now);
  const today = parts.isoDate;
  const wd = parts.weekday; // 0..6
  // Distancia al viernes: si es sábado/domingo el fin de semana ya empezó
  const daysToFriday = wd === 0 ? -2 : wd === 6 ? -1 : 5 - wd;
  const weekendStart = addDays(today, daysToFriday);
  const weekendEnd = addDays(weekendStart, 2);
  const daysToMonday = wd === 0 ? -6 : 1 - wd;
  const weekStart = addDays(today, daysToMonday);
  return {
    now,
    today,
    tomorrow: addDays(today, 1),
    weekend: { start: weekendStart, end: weekendEnd },
    week: { start: weekStart, end: addDays(weekStart, 6) },
    parts,
  };
}

/** ¿Un rango [start,end] de fechas civiles solapa con [from,to]? */
export function overlaps(start: IsoDate, end: IsoDate | null, from: IsoDate, to: IsoDate): boolean {
  const e = end ?? start;
  return start <= to && e >= from;
}

export function isValidIsoDate(s: unknown): s is IsoDate {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

/** "20260905" → "2026-09-05" ; "05/09/2026" → "2026-09-05" */
export function parseSpanishDate(input: string | null | undefined): IsoDate | null {
  if (!input) return null;
  const s = input.trim();
  let m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

const LOCALE_MAP: Record<string, string> = { es: "es-ES", va: "ca-ES-valencia", en: "en-GB" };

export function formatDate(
  iso: IsoDate | string | Date,
  locale: string = "es",
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
): string {
  const d = typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return new Intl.DateTimeFormat(LOCALE_MAP[locale] ?? locale, { timeZone: TIMEZONE, ...opts }).format(d);
}

export function formatDateTime(date: string | Date, locale = "es"): string {
  return new Intl.DateTimeFormat(LOCALE_MAP[locale] ?? locale, {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

/** "hace 5 min", "hace 2 h", "hace 3 días" */
export function timeAgo(date: string | Date | null | undefined, locale = "es"): string {
  if (!date) return "";
  const diff = Date.now() - new Date(date).getTime();
  const min = Math.round(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE_MAP[locale] ?? locale, { numeric: "auto" });
  if (min < 1) return rtf.format(0, "minute");
  if (min < 60) return rtf.format(-min, "minute");
  const h = Math.round(min / 60);
  if (h < 24) return rtf.format(-h, "hour");
  const d = Math.round(h / 24);
  return rtf.format(-d, "day");
}

/** Convierte "HH:MM:SS" GTFS (puede superar 24h) a segundos desde medianoche. */
export function gtfsTimeToSeconds(t: string): number {
  const [h, m, s] = t.split(":").map(Number);
  return h * 3600 + m * 60 + (s || 0);
}

export function secondsToHHMM(sec: number): string {
  const h = Math.floor(sec / 3600) % 24;
  const m = Math.floor((sec % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
