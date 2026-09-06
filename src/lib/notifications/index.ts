import "server-only";
import { logger } from "@/lib/logger";
import type { RentalLead, RentalListing } from "@/lib/schemas";
import { APP_NAME, APP_URL } from "@/lib/config";

/**
 * Abstracción de notificaciones (email ahora; web push preparado).
 * Proveedor: Resend si existe RESEND_API_KEY; si no, LogProvider (solo registra).
 */
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export interface NotificationProvider {
  readonly name: string;
  sendEmail(msg: EmailMessage): Promise<{ ok: boolean; id?: string; error?: string }>;
}

class LogProvider implements NotificationProvider {
  readonly name = "log";
  async sendEmail(msg: EmailMessage) {
    logger.info("notify.email.skipped", { to: msg.to, subject: msg.subject, reason: "RESEND_API_KEY no configurada" });
    return { ok: false, error: "Proveedor de email no configurado" };
  }
}

class ResendProvider implements NotificationProvider {
  readonly name = "resend";
  constructor(private readonly apiKey: string, private readonly from: string) {}
  async sendEmail(msg: EmailMessage) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [msg.to], subject: msg.subject, text: msg.text, html: msg.html, reply_to: msg.replyTo }),
    });
    if (!res.ok) {
      const error = await res.text();
      logger.error("notify.email.failed", { status: res.status, error: error.slice(0, 200) });
      return { ok: false, error };
    }
    const data = (await res.json()) as { id?: string };
    return { ok: true, id: data.id };
  }
}

let provider: NotificationProvider | null = null;
export function getNotificationProvider(): NotificationProvider {
  if (provider) return provider;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFY_FROM_EMAIL || `${APP_NAME} <no-reply@example.com>`;
  provider = key ? new ResendProvider(key, from) : new LogProvider();
  return provider;
}

/** Entrega un lead únicamente al anunciante autorizado del inmueble. */
export async function notifyLeadToAdvertiser(listing: RentalListing, lead: RentalLead) {
  if (!listing.contact_email) return { ok: false, error: "El anunciante no tiene email" };
  const url = `${APP_URL}/alquileres/${listing.slug}`;
  const text = [
    `Tienes una nueva solicitud para tu anuncio "${listing.title}" en ${APP_NAME}.`,
    ``,
    `Nombre: ${lead.name}`,
    lead.email ? `Email: ${lead.email}` : null,
    lead.phone ? `Teléfono: ${lead.phone}` : null,
    `Prefiere contacto por: ${lead.preferred_contact}`,
    ``,
    `Mensaje:`,
    lead.message,
    ``,
    `Anuncio: ${url}`,
    `Este mensaje se envía solo a ti como anunciante. No respondas si no reconoces el anuncio.`,
  ]
    .filter((l) => l !== null)
    .join("\n");
  return getNotificationProvider().sendEmail({ to: listing.contact_email, subject: `Nueva solicitud: ${listing.title}`, text, replyTo: lead.email ?? undefined });
}

/** Avisa por email a las alertas que encajan con un anuncio recién publicado (§81). */
export async function notifyRentalAlerts(listing: RentalListing, alerts: Array<{ email: string; zone_slug: string | null; max_price: number | null; min_bedrooms: number | null; property_type: string | null }>): Promise<number> {
  const matches = alerts.filter((a) => (!a.zone_slug || a.zone_slug === listing.zone_slug) && (a.max_price === null || listing.price <= a.max_price) && (a.min_bedrooms === null || (listing.bedrooms ?? 0) >= a.min_bedrooms) && (!a.property_type || a.property_type === listing.property_type));
  const provider = getNotificationProvider();
  let sent = 0;
  for (const a of matches) {
    const r = await provider.sendEmail({ to: a.email, subject: `Nuevo alquiler en Castellón: ${listing.title}`, text: `Se ha publicado un anuncio que encaja con tu alerta:\n\n${listing.title} — ${listing.price} €/mes\n${APP_URL}/alquileres/${listing.slug}\n\nPara dejar de recibir avisos, responde a este email.` });
    if (r.ok) sent++;
  }
  logger.info("rental.alerts.notified", { listing: listing.id, matches: matches.length, sent });
  return sent;
}
