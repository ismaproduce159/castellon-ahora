import type { SourceDefinition } from "@/lib/schemas";
import { AEMET_SOURCE, OPEN_METEO_SOURCE, createAemetAdapter } from "./aemet";
import { CASTELLO_AGENDA_SOURCE, createCastelloAgendaAdapter } from "./castello-agenda";
import { CASTELLO_NEWS_SOURCE, createCastelloNewsAdapter } from "./castello-news";
import { CASTELLO_TOURISM_SOURCE, createCastelloTourismAdapter } from "./castello-tourism";
import { GVA_GTFS_SOURCE, createGvaGtfsAdapter } from "./gtfs-gva";
import { RENFE_GTFS_SOURCE, createRenfeGtfsAdapter } from "./gtfs-renfe";
import { URBAN_GTFS_SOURCE, createUrbanGtfsAdapter } from "./gtfs-urban";
import { BUSINESS_PROMOTION_SOURCE, RENTAL_MANUAL_SOURCE } from "./manual";
import { METEOALARM_SOURCE } from "./meteoalarm";
import { RENFE_SOURCE, createRenfeAlertsAdapter } from "./renfe";
import { OSM_PLACES_SOURCE, createOsmPlacesAdapter } from "./osm-places";
import { CATASTRO_ADDRESSES_SOURCE, createCatastroAddressesAdapter } from "./catastro-addresses";
import { TUCS_ALERTS_SOURCE, createTucsAlertsAdapter } from "./tucs-alerts";
import type { SourceAdapter } from "./types";

/** Todas las fuentes conocidas (automáticas y manuales) para documentación y panel. */
export const SOURCE_DEFINITIONS: SourceDefinition[] = [
  CASTELLO_TOURISM_SOURCE,
  CASTELLO_AGENDA_SOURCE,
  CASTELLO_NEWS_SOURCE,
  TUCS_ALERTS_SOURCE,
  GVA_GTFS_SOURCE,
  URBAN_GTFS_SOURCE,
  RENFE_GTFS_SOURCE,
  AEMET_SOURCE,
  OPEN_METEO_SOURCE,
  METEOALARM_SOURCE,
  RENFE_SOURCE,
  OSM_PLACES_SOURCE,
  CATASTRO_ADDRESSES_SOURCE,
  RENTAL_MANUAL_SOURCE,
  BUSINESS_PROMOTION_SOURCE,
];

export type SyncableSourceId =
  | "castello_tourism_agenda"
  | "castello_agenda"
  | "castello_news"
  | "tucs_alerts"
  | "gtfs_gva"
  | "gtfs_urban"
  | "gtfs_renfe"
  | "aemet"
  | "renfe_alerts"
  | "osm_places"
  | "catastro_addresses";

export interface AdapterFactoryOptions {
  /** Modo ligero (desarrollo sin Supabase): menos páginas de detalle. */
  light?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createAdapter(id: SyncableSourceId, opts: AdapterFactoryOptions = {}): SourceAdapter<any, any, any> {
  switch (id) {
    case "castello_tourism_agenda":
      return createCastelloTourismAdapter(opts.light ? { maxDetailPages: 24, minIntervalMs: 350 } : {});
    case "castello_agenda":
      return createCastelloAgendaAdapter();
    case "castello_news":
      return createCastelloNewsAdapter(opts.light ? { maxDetailPages: 6 } : {});
    case "tucs_alerts":
      return createTucsAlertsAdapter();
    case "gtfs_gva":
      return createGvaGtfsAdapter({ includeShapes: !opts.light });
    case "gtfs_urban":
      return createUrbanGtfsAdapter({ includeShapes: !opts.light });
    case "gtfs_renfe":
      return createRenfeGtfsAdapter();
    case "aemet":
      return createAemetAdapter();
    case "renfe_alerts":
      return createRenfeAlertsAdapter();
    case "osm_places":
      return createOsmPlacesAdapter();
    case "catastro_addresses":
      return createCatastroAddressesAdapter();
  }
}

export const SYNC_GROUPS: Record<string, SyncableSourceId[]> = {
  events: ["castello_tourism_agenda", "castello_agenda"],
  tourism: ["castello_tourism_agenda"],
  news: ["castello_news"],
  transport: ["tucs_alerts", "renfe_alerts"],
  gtfs: ["gtfs_gva", "gtfs_urban", "gtfs_renfe"],
  weather: ["aemet"],
  places: ["osm_places"],
  addresses: ["catastro_addresses"],
  all: ["castello_tourism_agenda", "castello_agenda", "castello_news", "tucs_alerts", "renfe_alerts", "aemet", "gtfs_gva", "gtfs_urban", "gtfs_renfe", "osm_places", "catastro_addresses"],
};

export function getSourceDefinition(id: string): SourceDefinition | undefined {
  return SOURCE_DEFINITIONS.find((s) => s.id === id);
}
