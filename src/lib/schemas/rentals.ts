import { z } from "zod";
import { isoDate, isoDateTime, latitude, longitude, LocationPrecision, timestamps } from "./common";

export const RENTAL_TYPES = ["LONG_TERM", "SEASONAL", "VACATION", "ROOM"] as const;
export const PROPERTY_TYPES = ["PISO", "APARTAMENTO", "HABITACION", "CASA", "CHALET", "ESTUDIO", "ATICO", "DUPLEX"] as const;
/** Preparado para ampliación: locales, oficinas, garajes, trasteros, vehículos, embarcaciones */
export const RENTAL_CATEGORIES = ["VIVIENDA", "LOCAL", "OFICINA", "GARAJE", "TRASTERO", "VEHICULO", "EMBARCACION", "OTRO"] as const;
export const OWNER_TYPES = ["PRIVATE_OWNER", "AGENCY", "BUSINESS", "ADMIN"] as const;
export const RENTAL_STATUSES = ["DRAFT", "PENDING", "PUBLISHED", "REJECTED", "EXPIRED", "RENTED", "ARCHIVED"] as const;

export const RentalType = z.enum(RENTAL_TYPES);
export const PropertyType = z.enum(PROPERTY_TYPES);
export const RentalCategory = z.enum(RENTAL_CATEGORIES);
export const OwnerType = z.enum(OWNER_TYPES);
export const RentalStatus = z.enum(RENTAL_STATUSES);

export type RentalType = z.infer<typeof RentalType>;
export type PropertyType = z.infer<typeof PropertyType>;
export type RentalStatus = z.infer<typeof RentalStatus>;
export type OwnerType = z.infer<typeof OwnerType>;

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  PISO: "Piso",
  APARTAMENTO: "Apartamento",
  HABITACION: "Habitación",
  CASA: "Casa",
  CHALET: "Chalet",
  ESTUDIO: "Estudio",
  ATICO: "Ático",
  DUPLEX: "Dúplex",
};

export const RENTAL_TYPE_LABELS: Record<RentalType, string> = {
  LONG_TERM: "Larga estancia",
  SEASONAL: "Temporada",
  VACATION: "Vacacional",
  ROOM: "Habitación",
};

export const RentalImageSchema = z.object({
  id: z.string(),
  rental_listing_id: z.string(),
  url: z.string(),
  thumbnail_url: z.string().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  position: z.number().int().default(0),
  cover: z.boolean().default(false),
  hash: z.string().nullable(),
  created_at: isoDateTime.optional(),
});
export type RentalImage = z.infer<typeof RentalImageSchema>;

export const RentalListingSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string().min(8).max(140),
  description: z.string().min(30).max(5000),
  category: RentalCategory.default("VIVIENDA"),
  rental_type: RentalType,
  property_type: PropertyType,
  transaction_type: z.literal("RENT").default("RENT"),
  price: z.number().positive().max(100000),
  currency: z.string().default("EUR"),
  deposit: z.number().nonnegative().nullable(),
  fees: z.string().nullable(),
  bedrooms: z.number().int().min(0).max(20).nullable(),
  bathrooms: z.number().int().min(0).max(20).nullable(),
  area_m2: z.number().positive().max(5000).nullable(),
  floor: z.string().nullable(),
  elevator: z.boolean().default(false),
  furnished: z.boolean().default(false),
  pets_allowed: z.boolean().default(false),
  air_conditioning: z.boolean().default(false),
  heating: z.boolean().default(false),
  terrace: z.boolean().default(false),
  balcony: z.boolean().default(false),
  parking: z.boolean().default(false),
  pool: z.boolean().default(false),
  accessible: z.boolean().default(false),
  address_public: z.string().nullable(),
  district: z.string().nullable(),
  zone_slug: z.string().nullable(),
  city: z.string().default("Castelló de la Plana"),
  postal_code: z.string().nullable(),
  latitude: latitude.nullable(),
  longitude: longitude.nullable(),
  location_precision: LocationPrecision.default("APPROXIMATE"),
  available_from: isoDate.nullable(),
  available_until: isoDate.nullable(),
  minimum_stay: z.string().nullable(),
  maximum_stay: z.string().nullable(),
  contact_name: z.string().min(2).max(80),
  contact_phone: z.string().nullable(),
  contact_email: z.string().email().nullable(),
  whatsapp: z.string().nullable(),
  agency_name: z.string().nullable(),
  owner_type: OwnerType.default("PRIVATE_OWNER"),
  owner_user_id: z.string().nullable().default(null),
  featured: z.boolean().default(false),
  sponsored: z.boolean().default(false),
  verified: z.boolean().default(false),
  verification_label: z.enum(["VERIFICADO", "ANUNCIANTE_VERIFICADO", "INMOBILIARIA_VERIFICADA"]).nullable().default(null),
  status: RentalStatus.default("PENDING"),
  is_demo: z.boolean().default(false),
  views: z.number().int().default(0),
  leads: z.number().int().default(0),
  published_at: isoDateTime.nullable().default(null),
  expires_at: isoDateTime.nullable().default(null),
  images: z.array(RentalImageSchema).default([]),
  ...timestamps,
});

export type RentalListing = z.infer<typeof RentalListingSchema>;
export type RentalListingInput = z.input<typeof RentalListingSchema>;

/** Datos del wizard público (sin campos administrativos). */
export const RentalSubmissionSchema = RentalListingSchema.pick({
  title: true,
  description: true,
  rental_type: true,
  property_type: true,
  price: true,
  deposit: true,
  bedrooms: true,
  bathrooms: true,
  area_m2: true,
  floor: true,
  elevator: true,
  furnished: true,
  pets_allowed: true,
  air_conditioning: true,
  heating: true,
  terrace: true,
  balcony: true,
  parking: true,
  pool: true,
  accessible: true,
  address_public: true,
  zone_slug: true,
  postal_code: true,
  latitude: true,
  longitude: true,
  location_precision: true,
  available_from: true,
  minimum_stay: true,
  contact_name: true,
  contact_phone: true,
  contact_email: true,
  whatsapp: true,
  agency_name: true,
  owner_type: true,
}).extend({
  accept_terms: z.literal(true, { error: "Debes aceptar los términos de publicación" }),
  /** Honeypot anti-spam: debe llegar vacío */
  website: z.string().max(0).optional(),
});
export type RentalSubmission = z.infer<typeof RentalSubmissionSchema>;

export const RentalFiltersSchema = z.object({
  q: z.string().max(100).optional(),
  min_price: z.coerce.number().nonnegative().optional(),
  max_price: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  bathrooms: z.coerce.number().int().min(0).optional(),
  property_type: PropertyType.optional(),
  rental_type: RentalType.optional(),
  zone: z.string().optional(),
  furnished: z.coerce.boolean().optional(),
  pets: z.coerce.boolean().optional(),
  parking: z.coerce.boolean().optional(),
  pool: z.coerce.boolean().optional(),
  elevator: z.coerce.boolean().optional(),
  terrace: z.coerce.boolean().optional(),
  available_now: z.coerce.boolean().optional(),
  sort: z.enum(["recent", "price_asc", "price_desc"]).default("recent"),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  page: z.coerce.number().int().min(1).default(1),
});
export type RentalFilters = z.infer<typeof RentalFiltersSchema>;

export const RentalZoneSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  latitude: latitude.nullable(),
  longitude: longitude.nullable(),
  /** Nomenclatura oficial verificada (barrio/distrito municipal) o zona coloquial */
  official: z.boolean().default(false),
  sort_order: z.number().int().default(0),
});
export type RentalZone = z.infer<typeof RentalZoneSchema>;
