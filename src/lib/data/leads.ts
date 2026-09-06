import "server-only";
import { randomUUID } from "node:crypto";
import { logger } from "@/lib/logger";
import { RentalLeadInputSchema, RentalLeadSchema, RentalReportInputSchema, RentalReportSchema, type RentalLead, type RentalReport } from "@/lib/schemas";
import { normalizePhone } from "@/lib/text";
import { notifyLeadToAdvertiser } from "@/lib/notifications";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { getRentalById } from "./rentals";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

/** Rate limit sencillo en memoria por clave (IP hash / sesión). */
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) return false;
  arr.push(now);
  buckets.set(key, arr);
  return true;
}

export function isHoneypotFilled(input: unknown): boolean {
  return typeof input === "object" && input !== null && typeof (input as { website?: unknown }).website === "string" && (input as { website: string }).website.length > 0;
}

export async function createLead(input: unknown, opts: { rateKey?: string } = {}): Promise<{ ok: true; lead: RentalLead } | { ok: false; error: string }> {
  // Bots que rellenan el campo oculto: respuesta silenciosa sin guardar nada
  if (isHoneypotFilled(input)) return { ok: true, lead: { id: "honeypot", status: "SPAM" } as RentalLead };
  const parsed = RentalLeadInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  if (opts.rateKey && !rateLimit(`lead:${opts.rateKey}`, 5, 10 * 60000)) return { ok: false, error: "Demasiadas solicitudes. Inténtalo en unos minutos." };
  const listing = await getRentalById(parsed.data.rental_listing_id);
  if (!listing || listing.status !== "PUBLISHED") return { ok: false, error: "El anuncio no está disponible" };

  const lead = RentalLeadSchema.parse({
    ...parsed.data,
    id: randomUUID(),
    phone: normalizePhone(parsed.data.phone),
    status: "NEW",
    created_at: new Date().toISOString(),
  });
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { website: _hp, ...row } = lead as RentalLead & { website?: string };
    void _hp;
    const { error } = await db.from("rental_leads").insert(row);
    if (error) throw new Error(error.message);
    await db.from("rental_listings").update({ leads: listing.leads + 1 }).eq("id", listing.id);
  } else {
    ensureSeeded().leads.unshift(lead);
    listing.leads += 1;
  }
  // El lead solo se entrega al anunciante autorizado (email si hay proveedor configurado); siempre queda visible en /admin.
  const delivery = await notifyLeadToAdvertiser(listing, lead).catch((err) => ({ ok: false, error: String(err) }));
  logger.info("lead.created", { listing: listing.id, contact: lead.preferred_contact, delivered: delivery.ok });
  return { ok: true, lead };
}

export async function createReport(input: unknown, opts: { rateKey?: string } = {}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isHoneypotFilled(input)) return { ok: true };
  const parsed = RentalReportInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  if (opts.rateKey && !rateLimit(`report:${opts.rateKey}`, 5, 10 * 60000)) return { ok: false, error: "Demasiados reportes. Inténtalo más tarde." };
  const report = RentalReportSchema.parse({ ...parsed.data, id: randomUUID(), status: "OPEN", created_at: new Date().toISOString() });
  if (isDbMode()) {
    const { website: _hp, ...row } = report as RentalReport & { website?: string };
    void _hp;
    const { error } = await getSupabaseAdmin()!.from("rental_reports").insert(row);
    if (error) throw new Error(error.message);
  } else {
    ensureSeeded().reports.unshift(report);
  }
  return { ok: true };
}

export async function listLeads(listingId?: string): Promise<RentalLead[]> {
  if (isDbMode()) {
    let sel = getSupabaseAdmin()!.from("rental_leads").select("*").order("created_at", { ascending: false }).limit(300);
    if (listingId) sel = sel.eq("rental_listing_id", listingId);
    const { data } = await sel;
    return parseRows(RentalLeadSchema, data, "leads");
  }
  return ensureSeeded().leads.filter((l) => !listingId || l.rental_listing_id === listingId);
}

export async function listReports(): Promise<RentalReport[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("rental_reports").select("*").order("created_at", { ascending: false }).limit(300);
    return parseRows(RentalReportSchema, data, "reports");
  }
  return ensureSeeded().reports;
}

export async function updateLeadStatus(id: string, status: RentalLead["status"]): Promise<void> {
  if (isDbMode()) {
    await getSupabaseAdmin()!.from("rental_leads").update({ status }).eq("id", id);
    return;
  }
  const l = ensureSeeded().leads.find((x) => x.id === id);
  if (l) l.status = status;
}
