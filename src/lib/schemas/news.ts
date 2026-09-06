import { z } from "zod";
import { isoDateTime, provenance, timestamps } from "./common";

export const NEWS_PRIORITY_TOPICS = [
  "turismo", "fiestas", "cultura", "movilidad", "emergencias", "playas", "grao", "deportes", "eventos", "trafico", "servicios",
] as const;

export const NewsSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string().min(3),
  summary: z.string().nullable(),
  category: z.string().nullable(),
  topics: z.array(z.string()).default([]),
  published_at: isoDateTime,
  image_url: z.string().nullable(),
  official: z.boolean().default(true),
  /** Prioridad calculada por temas relevantes (turismo, fiestas, movilidad…) */
  priority: z.number().int().default(0),
  ...provenance,
  ...timestamps,
});
export type News = z.infer<typeof NewsSchema>;
export type NewsInput = z.input<typeof NewsSchema>;

const TOPIC_PATTERNS: Array<[string, RegExp]> = [
  ["turismo", /turis/i],
  ["fiestas", /(fiesta|festa|magdalena|gaiat|sant pere|fallas|falla)/i],
  ["cultura", /(cultur|museo|museu|teatro|teatre|concierto|exposici)/i],
  ["movilidad", /(movilidad|mobilitat|tucs|autob|tram|bici|carril)/i],
  ["emergencias", /(emergenc|alerta|incendi|temporal|aviso)/i],
  ["playas", /(playa|platja)/i],
  ["grao", /(grao|grau)/i],
  ["deportes", /(deport|esport|castalia|maratón|carrera|vuelta)/i],
  ["eventos", /(evento|esdeveniment|festival|feria|fira)/i],
  ["trafico", /(tráfico|trànsit|corte|tall de|obras|obres)/i],
  ["servicios", /(servicio|servei|ayuntamiento|ajuntament|municipal)/i],
];

export function detectTopics(text: string): string[] {
  return TOPIC_PATTERNS.filter(([, re]) => re.test(text)).map(([t]) => t);
}

export function newsPriority(topics: string[]): number {
  const weights: Record<string, number> = { emergencias: 5, movilidad: 4, fiestas: 4, playas: 3, grao: 3, turismo: 3, eventos: 3, cultura: 2, trafico: 3, deportes: 2, servicios: 1 };
  return topics.reduce((acc, t) => acc + (weights[t] ?? 0), 0);
}
