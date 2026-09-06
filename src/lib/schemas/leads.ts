import { z } from "zod";
import { isoDateTime } from "./common";

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CLOSED", "SPAM"] as const;
export const LeadStatus = z.enum(LEAD_STATUSES);

export const RentalLeadSchema = z.object({
  id: z.string(),
  rental_listing_id: z.string(),
  name: z.string().min(2).max(80),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  message: z.string().min(5).max(2000),
  preferred_contact: z.enum(["EMAIL", "PHONE", "WHATSAPP"]).default("EMAIL"),
  status: LeadStatus.default("NEW"),
  utm_source: z.string().nullable(),
  utm_medium: z.string().nullable(),
  utm_campaign: z.string().nullable(),
  created_at: isoDateTime.optional(),
});
export type RentalLead = z.infer<typeof RentalLeadSchema>;

export const RentalLeadInputSchema = RentalLeadSchema.pick({
  rental_listing_id: true,
  name: true,
  email: true,
  phone: true,
  message: true,
  preferred_contact: true,
  utm_source: true,
  utm_medium: true,
  utm_campaign: true,
})
  .extend({ website: z.string().max(0).optional() })
  .refine((v) => v.email || v.phone, { message: "Indica email o teléfono", path: ["email"] });
export type RentalLeadInput = z.infer<typeof RentalLeadInputSchema>;

export const REPORT_REASONS = ["POSIBLE_ESTAFA", "INFORMACION_INCORRECTA", "YA_ALQUILADO", "CONTENIDO_INAPROPIADO", "PRECIO_ENGANOSO", "OTRO"] as const;
export const ReportReason = z.enum(REPORT_REASONS);
export const REPORT_REASON_LABELS: Record<z.infer<typeof ReportReason>, string> = {
  POSIBLE_ESTAFA: "Posible estafa",
  INFORMACION_INCORRECTA: "Información incorrecta",
  YA_ALQUILADO: "Ya alquilado",
  CONTENIDO_INAPROPIADO: "Contenido inapropiado",
  PRECIO_ENGANOSO: "Precio engañoso",
  OTRO: "Otro",
};

export const RentalReportSchema = z.object({
  id: z.string(),
  rental_listing_id: z.string(),
  reason: ReportReason,
  details: z.string().max(1000).nullable(),
  reporter_email: z.string().email().nullable(),
  status: z.enum(["OPEN", "REVIEWED", "DISMISSED", "ACTIONED"]).default("OPEN"),
  created_at: isoDateTime.optional(),
});
export type RentalReport = z.infer<typeof RentalReportSchema>;

export const RentalReportInputSchema = RentalReportSchema.pick({ rental_listing_id: true, reason: true, details: true, reporter_email: true }).extend({
  website: z.string().max(0).optional(),
});

/** Alertas de alquiler (arquitectura preparada; activación futura). */
export const RentalAlertSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  zone_slug: z.string().nullable(),
  max_price: z.number().positive().nullable(),
  min_bedrooms: z.number().int().nullable(),
  property_type: z.string().nullable(),
  active: z.boolean().default(true),
  confirmed_at: isoDateTime.nullable(),
  created_at: isoDateTime.optional(),
});
