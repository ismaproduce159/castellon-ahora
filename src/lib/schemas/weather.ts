import { z } from "zod";
import { isoDate, isoDateTime } from "./common";

export const WeatherDaySchema = z.object({
  date: isoDate,
  temp_max: z.number().nullable(),
  temp_min: z.number().nullable(),
  sky: z.string().nullable(), // descripción legible
  sky_code: z.string().nullable(), // código de la fuente (AEMET) o WMO (Open-Meteo)
  rain_probability: z.number().min(0).max(100).nullable(),
  wind_kmh: z.number().nullable(),
  wind_direction: z.string().nullable(),
  humidity: z.number().min(0).max(100).nullable(),
  uv_index: z.number().nullable(),
});
export type WeatherDay = z.infer<typeof WeatherDaySchema>;

export const WeatherWarningSchema = z.object({
  level: z.enum(["amarillo", "naranja", "rojo"]),
  phenomenon: z.string(),
  valid_from: isoDateTime.nullable(),
  valid_until: isoDateTime.nullable(),
  source_url: z.string().nullable(),
});

export const WeatherSnapshotSchema = z.object({
  id: z.string().optional(),
  location: z.string().default("Castelló de la Plana"),
  current_temp: z.number().nullable(),
  current_sky: z.string().nullable(),
  current_sky_code: z.string().nullable(),
  current_wind_kmh: z.number().nullable(),
  current_wind_direction: z.string().nullable(),
  current_humidity: z.number().nullable(),
  days: z.array(WeatherDaySchema),
  warnings: z.array(WeatherWarningSchema).default([]),
  sea: z
    .object({ wave_height_m: z.number().nullable(), sea_temp: z.number().nullable(), source: z.string() })
    .nullable()
    .default(null),
  source_id: z.string(),
  source_name: z.string(), // "AEMET" | "Open-Meteo"
  source_url: z.string().nullable(),
  fetched_at: isoDateTime,
  /** Fecha de elaboración según la fuente */
  source_updated_at: isoDateTime.nullable(),
});
export type WeatherSnapshot = z.infer<typeof WeatherSnapshotSchema>;
