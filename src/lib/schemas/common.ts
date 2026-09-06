import { z } from "zod";

/**
 * Convención: los tipos de dominio usan snake_case, idéntico a las columnas de
 * PostgreSQL y a la API JSON. Una sola forma para DB → servidor → cliente/app móvil.
 */

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha YYYY-MM-DD");
export const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Hora HH:MM");
export const isoDateTime = z.string().min(10);
export const slug = z.string().min(1).max(120).regex(/^[a-z0-9-]+$/);
export const latitude = z.number().min(-90).max(90);
export const longitude = z.number().min(-180).max(180);
export const url = z.string().url();
export const nullableUrl = z.string().url().nullable();

export const SourceType = z.enum(["api", "open_data", "gtfs", "rss", "json", "html", "manual", "curated", "demo"]);
export type SourceType = z.infer<typeof SourceType>;

/** Procedencia obligatoria para todo dato externo. */
export const provenance = {
  source_id: z.string().min(1),
  source_name: z.string().min(1),
  source_url: z.string().nullable(),
  source_external_id: z.string().nullable(),
  source_hash: z.string().nullable(),
  scraped_at: isoDateTime.nullable(),
  source_updated_at: isoDateTime.nullable(),
};

export const ProvenanceSchema = z.object(provenance);
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const timestamps = {
  created_at: isoDateTime.optional(),
  updated_at: isoDateTime.optional(),
};

export const Locale = z.enum(["es", "va", "en"]);
export type Locale = z.infer<typeof Locale>;

export const LocationPrecision = z.enum(["EXACT", "APPROXIMATE", "DISTRICT_ONLY"]);
export type LocationPrecision = z.infer<typeof LocationPrecision>;

export type Paginated<T> = { items: T[]; total: number; page: number; page_size: number };
