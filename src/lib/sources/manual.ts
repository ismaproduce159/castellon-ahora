import { randomUUID } from "node:crypto";
import {
  PromotionSchema,
  RentalListingSchema,
  RentalSubmissionSchema,
  type Promotion,
  type PromotionInput,
  type RentalListing,
  type RentalSubmission,
  type SourceDefinition,
} from "@/lib/schemas";
import { normalizePhone, slugify } from "@/lib/text";

/**
 * Adaptadores "manuales": datos introducidos por propietarios/inmobiliarias y
 * por negocios/administración. No hacen fetch: validan y normalizan entradas humanas.
 * Los alquileres y promociones NUNCA se obtienen mediante scraping.
 */
export const RENTAL_MANUAL_SOURCE: SourceDefinition = {
  id: "rental_manual",
  name: "Alquileres — publicación manual",
  owner: "Propietarios, inmobiliarias y administración",
  url: "/publicar-alquiler",
  kind: "manual",
  licence: "Contenido del anunciante bajo los términos de publicación",
  attribution: null,
  frequency_minutes: 0,
  restrictions: "Moderación previa obligatoria para anunciantes nuevos.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const BUSINESS_PROMOTION_SOURCE: SourceDefinition = {
  id: "business_promotion",
  name: "Promociones — negocios y administración",
  owner: "Negocios locales / administración de la plataforma",
  url: "/admin/promociones",
  kind: "manual",
  licence: "Contenido del negocio bajo aprobación de la plataforma",
  attribution: null,
  frequency_minutes: 0,
  restrictions: "Aprobación previa. Sin scraping.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export interface RentalNormalizeOptions {
  id?: string;
  ownerUserId?: string | null;
  now?: Date;
  /** Días de vigencia del anuncio antes de expirar */
  ttlDays?: number;
  isDemo?: boolean;
}

/** Convierte el envío del wizard en un anuncio PENDING listo para moderación. */
export function normalizeRentalSubmission(input: unknown, opts: RentalNormalizeOptions = {}): RentalListing {
  const sub: RentalSubmission = RentalSubmissionSchema.parse(input);
  const now = opts.now ?? new Date();
  const id = opts.id ?? randomUUID();
  const { accept_terms: _accept, website: _hp, ...fields } = sub;
  void _accept;
  void _hp;
  const listing = RentalListingSchema.parse({
    ...fields,
    id,
    slug: `${slugify(sub.title)}-${id.slice(0, 6)}`,
    category: "VIVIENDA",
    transaction_type: "RENT",
    currency: "EUR",
    fees: null,
    district: null,
    available_until: null,
    maximum_stay: null,
    contact_phone: normalizePhone(sub.contact_phone),
    whatsapp: normalizePhone(sub.whatsapp),
    location_precision: sub.location_precision ?? "APPROXIMATE",
    owner_user_id: opts.ownerUserId ?? null,
    status: "PENDING",
    is_demo: opts.isDemo ?? false,
    views: 0,
    leads: 0,
    published_at: null,
    expires_at: new Date(now.getTime() + (opts.ttlDays ?? 60) * 86400000).toISOString(),
    images: [],
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  });
  return listing;
}

export type PromotionDraft = Omit<PromotionInput, "id" | "slug"> & { id?: string; slug?: string };

export function normalizePromotionInput(input: PromotionDraft, opts: { id?: string; now?: Date } = {}): Promotion {
  const now = opts.now ?? new Date();
  const id = opts.id ?? input.id ?? randomUUID();
  return PromotionSchema.parse({
    ...input,
    id,
    slug: input.slug || `${slugify(`${input.business_name}-${input.title}`)}-${id.slice(0, 6)}`,
    promo_code: input.promo_code ? input.promo_code.toUpperCase().replace(/\s+/g, "") : null,
    created_at: input.created_at ?? now.toISOString(),
    updated_at: now.toISOString(),
  });
}
