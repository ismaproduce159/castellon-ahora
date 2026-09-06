import { z } from "zod";
import { latitude, longitude, provenance, SourceType, timestamps } from "./common";

export const PLACE_CATEGORIES = [
  { slug: "restaurantes", label: "Restaurantes", group: "comer" },
  { slug: "arroces", label: "Arroces", group: "comer" },
  { slug: "tapas", label: "Tapas", group: "comer" },
  { slug: "sushi", label: "Sushi", group: "comer" },
  { slug: "cafeterias", label: "Cafeterías", group: "comer" },
  { slug: "bares", label: "Bares", group: "ocio" },
  { slug: "beach-clubs", label: "Beach clubs", group: "ocio" },
  { slug: "pubs", label: "Pubs", group: "ocio" },
  { slug: "discotecas", label: "Discotecas", group: "ocio" },
  { slug: "hoteles", label: "Hoteles", group: "dormir" },
  { slug: "compras", label: "Compras", group: "servicios" },
  { slug: "cultura", label: "Cultura", group: "turismo" },
  { slug: "monumentos", label: "Monumentos", group: "turismo" },
  { slug: "museos", label: "Museos", group: "turismo" },
  { slug: "parques", label: "Parques", group: "turismo" },
  { slug: "playas", label: "Playas", group: "turismo" },
  { slug: "turismo", label: "Turismo", group: "turismo" },
  { slug: "deporte", label: "Deporte", group: "ocio" },
  { slug: "familias", label: "Familias", group: "ocio" },
  { slug: "salud", label: "Salud", group: "servicios" },
  { slug: "servicios", label: "Servicios", group: "servicios" },
  { slug: "transporte", label: "Transporte", group: "servicios" },
  { slug: "parking", label: "Parking", group: "servicios" },
] as const;

export type PlaceCategorySlug = (typeof PLACE_CATEGORIES)[number]["slug"];
export const PlaceCategory = z.enum(PLACE_CATEGORIES.map((c) => c.slug) as [PlaceCategorySlug, ...PlaceCategorySlug[]]);

export const OpeningHours = z.record(z.string(), z.string()); // { mon: "09:00-14:00, 17:00-20:00", ... }

export const PlaceSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string().min(2),
  description: z.string().nullable(),
  category: PlaceCategory,
  subcategory: z.string().nullable(),
  address: z.string().nullable(),
  postal_code: z.string().nullable(),
  district: z.string().nullable(),
  latitude: latitude.nullable(),
  longitude: longitude.nullable(),
  phone: z.string().nullable(),
  website: z.string().nullable(),
  instagram: z.string().nullable(),
  facebook: z.string().nullable(),
  opening_hours: OpeningHours.nullable(),
  price_range: z.enum(["€", "€€", "€€€", "€€€€"]).nullable(),
  image_url: z.string().nullable(),
  /** Atribución de la foto («Autor · Licencia · Wikimedia Commons») y enlace al fichero original */
  image_credit: z.string().nullable().default(null),
  image_credit_url: z.string().nullable().default(null),
  /** Última búsqueda de foto libre (para no repetirla cada semana) */
  image_checked_at: z.string().nullable().default(null),
  /** Referencias externas de OSM (wikidata, wikimedia_commons, image) que permiten localizar una foto libre */
  external_refs: z.record(z.string(), z.string()).default({}),
  featured: z.boolean().default(false),
  sponsored: z.boolean().default(false),
  verified: z.boolean().default(false),
  source_type: SourceType,
  source_last_updated: z.string().nullable(),
  business_id: z.string().nullable().default(null),
  status: z.enum(["PUBLISHED", "HIDDEN"]).default("PUBLISHED"),
  ...provenance,
  ...timestamps,
});

export type Place = z.infer<typeof PlaceSchema>;
export type PlaceInput = z.input<typeof PlaceSchema>;

export const PlaceQuerySchema = z.object({
  category: PlaceCategory.optional(),
  district: z.string().optional(),
  q: z.string().max(100).optional(),
  featured: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(60),
});

export const NearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(50).max(20000).default(1000),
  category: PlaceCategory.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type NearbyQuery = z.infer<typeof NearbyQuerySchema>;
