import { z } from "zod";
import { isoDate, isoDateTime, latitude, longitude, timestamps } from "./common";

export const BeachDistinctionSchema = z.object({
  name: z.string(), // "Bandera Azul", "Q de Calidad Turística", "Bandera Qualitur", ...
  valid_from: isoDate.nullable(),
  valid_until: isoDate.nullable(),
  source_url: z.string().nullable(),
});

export const BeachSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  image_url: z.string().nullable(),
  image_credit: z.string().nullable().default(null),
  image_credit_url: z.string().nullable().default(null),
  latitude: latitude,
  longitude: longitude,
  length_m: z.number().int().nullable(),
  sand_type: z.string().nullable(),
  services: z.array(z.string()).default([]),
  accessibility: z.string().nullable(),
  parking: z.string().nullable(),
  transport: z.string().nullable(),
  distinctions: z.array(BeachDistinctionSchema).default([]),
  lifeguard_info: z.string().nullable(),
  lifeguard_valid_from: isoDate.nullable(),
  lifeguard_valid_until: isoDate.nullable(),
  sea_state: z.string().nullable(),
  sea_state_updated_at: isoDateTime.nullable(),
  source_url: z.string().nullable(),
  source_name: z.string().nullable(),
  last_updated: isoDateTime.nullable(),
  ...timestamps,
});
export type Beach = z.infer<typeof BeachSchema>;
