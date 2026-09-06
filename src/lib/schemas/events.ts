import { z } from "zod";
import { hhmm, isoDate, isoDateTime, latitude, longitude, provenance, timestamps } from "./common";

export const EVENT_CATEGORIES = [
  "cultura",
  "musica",
  "teatro",
  "exposiciones",
  "fiestas",
  "deporte",
  "familia",
  "gastronomia",
  "ciencia",
  "naturaleza",
  "formacion",
  "otros",
] as const;

export const EventCategory = z.enum(EVENT_CATEGORIES);
export type EventCategory = z.infer<typeof EventCategory>;

export const EventSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string().min(2),
  description: z.string().nullable(),
  short_description: z.string().nullable(),
  start_date: isoDate,
  end_date: isoDate.nullable(),
  start_time: hhmm.nullable(),
  end_time: hhmm.nullable(),
  venue: z.string().nullable(),
  address: z.string().nullable(),
  latitude: latitude.nullable(),
  longitude: longitude.nullable(),
  category: EventCategory,
  price: z.string().nullable(),
  is_free: z.boolean().default(false),
  ticket_url: z.string().nullable(),
  image_url: z.string().nullable(),
  language: z.string().default("es"),
  official_source: z.boolean().default(true),
  featured: z.boolean().default(false),
  status: z.enum(["PUBLISHED", "HIDDEN"]).default("PUBLISHED"),
  ...provenance,
  ...timestamps,
});

export type Event = z.infer<typeof EventSchema>;
export type EventInput = z.input<typeof EventSchema>;

/** Normaliza texto de categoría de una fuente externa a nuestra taxonomía. */
export function mapEventCategory(raw: string | null | undefined): EventCategory {
  const s = (raw ?? "").toLowerCase();
  if (/(m[uú]sica|concert|concierto)/.test(s)) return "musica";
  if (/(teatro|teatre|danza|dansa)/.test(s)) return "teatro";
  if (/(expo)/.test(s)) return "exposiciones";
  if (/(fiesta|festa|tradici)/.test(s)) return "fiestas";
  if (/(deport|esport)/.test(s)) return "deporte";
  if (/(famil|infantil|niñ|xiquet)/.test(s)) return "familia";
  if (/(gastro|tapa|vino|vi\b)/.test(s)) return "gastronomia";
  if (/(cienc|planet|astro)/.test(s)) return "ciencia";
  if (/(natur|senderis|ruta)/.test(s)) return "naturaleza";
  if (/(curso|taller|formaci|conferenc)/.test(s)) return "formacion";
  if (/(cultur|literat|cine|libro)/.test(s)) return "cultura";
  return "otros";
}

export const EventQuerySchema = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  category: EventCategory.optional(),
  free: z.coerce.boolean().optional(),
  q: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(60),
  updated_since: isoDateTime.optional(),
});
export type EventQuery = z.infer<typeof EventQuerySchema>;
