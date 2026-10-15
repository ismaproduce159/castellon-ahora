import type { Event, WeatherDay } from "@/lib/schemas";
import { addDays, formatDate, type IsoDate } from "@/lib/time";

export interface WeekendDays {
  friday: IsoDate;
  saturday: IsoDate;
  sunday: IsoDate;
}

/** Viernes, sábado y domingo del fin de semana a partir de su rango [viernes, domingo]. */
export function weekendDays(weekend: { start: IsoDate; end: IsoDate }): WeekendDays {
  return { friday: weekend.start, saturday: addDays(weekend.start, 1), sunday: weekend.end };
}

/** «17–19 oct» o «30 oct – 1 nov» cuando cambia de mes. */
export function formatWeekendRange(weekend: { start: IsoDate; end: IsoDate }, locale = "es"): string {
  const sameMonth = weekend.start.slice(0, 7) === weekend.end.slice(0, 7);
  const start = formatDate(weekend.start, locale, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  const end = formatDate(weekend.end, locale, { day: "numeric", month: "short" });
  return `${start}–${end}`;
}

/** Eventos que se celebran (total o parcialmente) un día concreto. */
export function eventsOnDay(events: Event[], day: IsoDate): Event[] {
  return events.filter((e) => e.start_date <= day && (e.end_date ?? e.start_date) >= day);
}

function weatherLine(label: string, day: WeatherDay | undefined): string | null {
  if (!day) return null;
  const parts: string[] = [];
  if (day.sky) parts.push(day.sky.toLowerCase());
  if (day.temp_max !== null) parts.push(`${Math.round(day.temp_max)}°${day.temp_min !== null ? `/${Math.round(day.temp_min)}°` : ""}`);
  if (day.rain_probability !== null && day.rain_probability >= 30) parts.push(`${day.rain_probability} % de lluvia`);
  return parts.length ? `${label} ${parts.join(", ")}` : null;
}

/**
 * Texto listo para WhatsApp con solo datos reales: número de eventos, previsión del sábado y domingo
 * si existe, promociones activas y el enlace. Sin previsión ni promociones, se omiten esas líneas.
 */
export function buildWeekendShareText(input: { weekend: { start: IsoDate; end: IsoDate }; events: Event[]; saturday?: WeatherDay; sunday?: WeatherDay; promotions: number; url: string }): string {
  const lines: string[] = [`Planes para este fin de semana en Castellón (${formatWeekendRange(input.weekend)})`];
  const n = input.events.length;
  lines.push(n === 0 ? "La agenda oficial todavía no recoge eventos para estas fechas." : n === 1 ? "1 evento en la agenda oficial." : `${n} eventos en la agenda oficial.`);
  const highlights = input.events.slice(0, 3).map((e) => `• ${e.title}`);
  lines.push(...highlights);
  const weather = [weatherLine("Sábado:", input.saturday), weatherLine("Domingo:", input.sunday)].filter((x): x is string => Boolean(x));
  if (weather.length) lines.push(`Tiempo · ${weather.join(" · ")}`);
  if (input.promotions > 0) lines.push(input.promotions === 1 ? "1 promoción exclusiva enseñando la web." : `${input.promotions} promociones exclusivas enseñando la web.`);
  lines.push(input.url);
  return lines.join("\n");
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
