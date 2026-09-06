import "server-only";
import { logger } from "@/lib/logger";
import type { RentalLead, RentalListing } from "@/lib/schemas";
import type { BusinessClaim } from "@/lib/data/businesses";
import { adminEmails } from "@/lib/env.server";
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

/** Emails (puros, testables) del ciclo de reclamación de una ficha de negocio. */
export function claimEmails(claim: Pick<BusinessClaim, "business_name" | "requester_name" | "requester_email" | "requester_phone" | "message" | "status">, placeName: string | null): { requester: EmailMessage | null; admins: EmailMessage[] } {
  const dashboard = `${APP_URL}/business-dashboard`;
  const firstName = claim.requester_name.trim().split(/\s+/)[0] || claim.requester_name;
  let requester: EmailMessage | null = null;
  if (claim.status === "PENDING") {
    requester = {
      to: claim.requester_email,
      subject: `Hemos recibido tu solicitud para «${claim.business_name}»`,
      text: [
        `Hola ${firstName},`,
        "",
        `Hemos recibido tu solicitud para gestionar la ficha de «${claim.business_name}» en ${APP_NAME}.`,
        "Antes de aprobarla comprobaremos que la solicitud viene del negocio (te llamaremos o te escribiremos). Suele tardar menos de 48 horas laborables.",
        "",
        `Cuando esté aprobada podrás entrar en ${dashboard} con este mismo email (sin contraseña: te enviamos un enlace de acceso) para editar la ficha y publicar promociones exclusivas web.`,
        "",
        `Un saludo,\nEl equipo de ${APP_NAME}`,
      ].join("\n"),
    };
  } else if (claim.status === "APPROVED") {
    requester = {
      to: claim.requester_email,
      subject: `Tu ficha de «${claim.business_name}» ya es tuya en ${APP_NAME}`,
      text: [
        `Hola ${firstName},`,
        "",
        `Hemos verificado tu solicitud: ya gestionas «${claim.business_name}» en ${APP_NAME}.`,
        "",
        "Tus primeros pasos (5 minutos):",
        `1. Entra en ${dashboard} con este email. Te llegará un enlace de acceso; ábrelo en el mismo navegador.`,
        "2. Revisa la ficha: descripción, teléfono, web, horario y una foto.",
        "3. Crea tu primera promoción exclusiva web (por ejemplo, un 10 % o un detalle gratis). La revisamos y la publicamos con la etiqueta «EXCLUSIVO WEB»: solo se puede canjear mostrando la web, así sabrás qué clientes vienen por nosotros.",
        "",
        "Todo esto es gratis. Si necesitas ayuda, responde a este email.",
        "",
        `Un saludo,\nEl equipo de ${APP_NAME}`,
      ].join("\n"),
    };
  } else if (claim.status === "REJECTED") {
    requester = {
      to: claim.requester_email,
      subject: `Sobre tu solicitud para «${claim.business_name}»`,
      text: [
        `Hola ${firstName},`,
        "",
        `No hemos podido verificar que la solicitud para «${claim.business_name}» proceda del negocio, así que por ahora no la hemos aprobado.`,
        "Si eres el titular o trabajas en él, responde a este email con un teléfono del negocio o un email de su dominio y lo revisamos de nuevo.",
        "",
        `Un saludo,\nEl equipo de ${APP_NAME}`,
      ].join("\n"),
    };
  }
  const admins: EmailMessage[] =
    claim.status === "PENDING"
      ? adminEmails.map((to) => ({
          to,
          subject: `Nueva solicitud de ficha: ${claim.business_name}`,
          text: [
            `${claim.requester_name} (${claim.requester_email}${claim.requester_phone ? `, ${claim.requester_phone}` : ""}) solicita gestionar «${claim.business_name}»${placeName ? ` (ficha: ${placeName})` : " (sin ficha vinculada)"}.`,
            claim.message ? `Mensaje: ${claim.message}` : "",
            "",
            "Verifica la solicitud (llamada o email al negocio) y resuélvela en:",
            `${APP_URL}/admin/negocios`,
          ]
            .filter((l) => l !== null)
            .join("\n"),
          replyTo: claim.requester_email,
        }))
      : [];
  return { requester, admins };
}

/** Avisa al solicitante y a la administración según el estado de la reclamación. Nunca lanza: los fallos se registran. */
export async function notifyClaim(claim: Pick<BusinessClaim, "business_name" | "requester_name" | "requester_email" | "requester_phone" | "message" | "status">, placeName: string | null): Promise<void> {
  const provider = getNotificationProvider();
  const { requester, admins } = claimEmails(claim, placeName);
  const results = await Promise.allSettled([...(requester ? [requester] : []), ...admins].map((m) => provider.sendEmail(m)));
  for (const r of results) if (r.status === "rejected") logger.error("notify.claim.failed", { error: String(r.reason) });
}

