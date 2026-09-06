import { z } from "zod";
import { latitude, longitude } from "./common";

/** Dirección oficial (Catastro INSPIRE): calle + número con coordenadas de la entrada. */
export const AddressSchema = z.object({
  id: z.string(), // localId del Catastro
  street_id: z.string(),
  street: z.string(), // nombre para mostrar: «Calle Adzaneta»
  street_search: z.string(), // normalizado sin acentos, con tipo de vía expandido y variantes
  number: z.string(), // designador: «12», «12B», «S-N»
  postcode: z.string().nullable(),
  latitude,
  longitude,
  source_id: z.string().default("catastro_addresses"),
});
export type Address = z.infer<typeof AddressSchema>;

export const StreetSchema = z.object({
  id: z.string(),
  name: z.string(),
  search: z.string(),
  postcodes: z.array(z.string()).default([]),
  addresses: z.number().int().default(0),
  latitude,
  longitude,
  source_id: z.string().default("catastro_addresses"),
});
export type Street = z.infer<typeof StreetSchema>;

export interface AddressSuggestion {
  type: "address" | "street";
  id: string;
  label: string;
  sublabel: string | null;
  latitude: number;
  longitude: number;
  score: number;
}
