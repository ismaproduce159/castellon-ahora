import { z } from "zod";
import { isoDate, isoDateTime, latitude, longitude } from "./common";

export const TRANSPORT_KINDS = ["URBANO", "INTERURBANO", "TRAM", "CERCANIAS"] as const;
export const TransportKind = z.enum(TRANSPORT_KINDS);
export type TransportKind = z.infer<typeof TransportKind>;

export const TRANSPORT_KIND_LABELS: Record<TransportKind, string> = {
  URBANO: "Autobús urbano",
  INTERURBANO: "Autobús interurbano",
  TRAM: "TRAM",
  CERCANIAS: "Cercanías",
};

export const AgencySchema = z.object({
  id: z.string(), // `${feed_id}:${agency_id}`
  feed_id: z.string(),
  agency_id: z.string(),
  name: z.string(),
  url: z.string().nullable(),
  timezone: z.string().default("Europe/Madrid"),
  kind: TransportKind,
});
export type TransportAgency = z.infer<typeof AgencySchema>;

export const RouteSchema = z.object({
  id: z.string(), // `${feed_id}:${route_id}`
  feed_id: z.string(),
  route_id: z.string(),
  agency_id: z.string(),
  agency_name: z.string().nullable(),
  short_name: z.string(),
  long_name: z.string(),
  route_type: z.number().int(),
  kind: TransportKind,
  color: z.string().nullable(),
  text_color: z.string().nullable(),
  /** Municipios servidos detectados a partir de nombres de paradas */
  municipalities: z.array(z.string()).default([]),
});
export type TransportRoute = z.infer<typeof RouteSchema>;

export const StopSchema = z.object({
  id: z.string(), // `${feed_id}:${stop_id}`
  feed_id: z.string(),
  stop_id: z.string(),
  name: z.string(),
  latitude,
  longitude,
  kind: TransportKind,
  municipality: z.string().nullable(),
  route_short_names: z.array(z.string()).default([]),
});
export type TransportStop = z.infer<typeof StopSchema>;

export const DepartureSchema = z.object({
  stop_id: z.string(),
  route_id: z.string(),
  route_short_name: z.string(),
  route_long_name: z.string(),
  kind: TransportKind,
  headsign: z.string().nullable(),
  trip_id: z.string(),
  /** Hora programada HH:MM (hora local) */
  time: z.string(),
  /** Segundos desde medianoche del día de servicio */
  seconds: z.number().int(),
  service_date: isoDate,
  realtime: z.boolean().default(false),
  /** Retraso en segundos según GTFS-RT (negativo = adelanto); null si no hay dato */
  delay_seconds: z.number().int().nullable().default(null),
  /** Hora prevista HH:MM con el retraso aplicado */
  expected_time: z.string().nullable().default(null),
  expected_seconds: z.number().int().nullable().default(null),
  cancelled: z.boolean().default(false),
});
export type Departure = z.infer<typeof DepartureSchema>;

export const LiveVehicleSchema = z.object({
  id: z.string(),
  feed_id: z.string(),
  kind: TransportKind,
  route_id: z.string().nullable(),
  route_short_name: z.string().nullable(),
  route_long_name: z.string().nullable(),
  route_color: z.string().nullable(),
  headsign: z.string().nullable(),
  trip_id: z.string().nullable(),
  label: z.string().nullable(),
  latitude,
  longitude,
  bearing: z.number().nullable(),
  speed_kmh: z.number().nullable(),
  status: z.enum(["INCOMING_AT", "STOPPED_AT", "IN_TRANSIT_TO"]).nullable(),
  stop_id: z.string().nullable(),
  stop_name: z.string().nullable(),
  delay_seconds: z.number().int().nullable(),
  timestamp: isoDateTime.nullable(),
});
export type LiveVehicle = z.infer<typeof LiveVehicleSchema>;

export const TransportAlertSchema = z.object({
  id: z.string(),
  kind: TransportKind,
  title: z.string(),
  body: z.string().nullable(),
  route_short_names: z.array(z.string()).default([]),
  valid_from: isoDateTime.nullable(),
  valid_until: isoDateTime.nullable(),
  published_at: isoDateTime.nullable(),
  source_id: z.string(),
  source_name: z.string(),
  source_url: z.string().nullable(),
  source_external_id: z.string().nullable(),
  scraped_at: isoDateTime.nullable(),
});
export type TransportAlert = z.infer<typeof TransportAlertSchema>;

export const StopsNearQuerySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  radius: z.coerce.number().int().min(50).max(5000).default(500),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});
