import { APP_NAME, APP_URL } from "@/lib/config";
import type { Place } from "@/lib/schemas";

/**
 * Plantillas de captación de negocios (email, WhatsApp, visita). Texto honesto: sin cifras inventadas,
 * sin promesas de posicionamiento; el argumento es la ficha ya publicada, gratis y verificable.
 */
export interface OutreachMessages {
  whatsapp: string;
  emailSubject: string;
  email: string;
  visit: string;
  claimUrl: string;
  publicUrl: string;
}

export function outreachFor(place: Pick<Place, "name" | "slug" | "category">, opts: { senderName?: string } = {}): OutreachMessages {
  const publicUrl = `${APP_URL}/lugares/${place.slug}`;
  const claimUrl = `${APP_URL}/negocios?place=${encodeURIComponent(place.slug)}`;
  const who = opts.senderName ? `soy ${opts.senderName}, de ${APP_NAME}` : `te escribo desde ${APP_NAME}`;
  const whatsapp = [
    `Hola, ${who}, la guía local de Castelló (eventos, playas, transporte, dónde comer).`,
    `Vuestra ficha ya está publicada aquí: ${publicUrl}`,
    `Reclamarla es gratis y os permite corregir datos, añadir foto y horario, y publicar promociones «exclusivo web» que los clientes canjean enseñando la web: ${claimUrl}`,
    `Si os interesa, lo dejo listo en 5 minutos. ¿Con quién puedo hablar?`,
  ].join("\n\n");
  const emailSubject = `${place.name} ya aparece en ${APP_NAME}: reclamad la ficha (gratis)`;
  const email = [
    "Hola,",
    "",
    `${who[0].toUpperCase()}${who.slice(1)}, la guía local de Castelló de la Plana: agenda oficial, playas, transporte, tiempo y dónde comer, todo en una sola web.`,
    "",
    `La ficha de ${place.name} ya está publicada con los datos abiertos disponibles: ${publicUrl}`,
    "",
    "Reclamarla es gratis y en 5 minutos podéis:",
    "- Corregir teléfono, web, horario y añadir una foto.",
    "- Publicar promociones «exclusivo web» (un descuento, un detalle gratis) que solo se canjean enseñando la web, así medís qué clientes llegan por nosotros.",
    "- Ver visitas a la ficha y clics en teléfono, web y «cómo llegar».",
    "",
    `Solicitud de la ficha: ${claimUrl}`,
    "Verificamos que la petición viene del negocio (una llamada o un email) y la aprobamos en menos de 48 horas laborables.",
    "",
    "Un saludo,",
    `${opts.senderName ?? `El equipo de ${APP_NAME}`}`,
  ].join("\n");
  const visit = [
    `Guion de visita (2 minutos):`,
    `1. «Hola, ${who}. Es la guía local de Castelló: agenda, playas, transporte y dónde comer.»`,
    `2. Enseñar la ficha en el móvil: ${publicUrl}`,
    `3. «Es gratis reclamarla: podéis poner vuestra foto, horario y una promoción exclusiva que la gente canjea enseñando la web.»`,
    `4. Si dicen sí: abrir ${claimUrl} en su móvil o el nuestro, rellenar nombre, email y teléfono, y avisar de que recibirán un email cuando esté aprobada.`,
    `5. Pedir permiso para una foto del local para la ficha.`,
  ].join("\n");
  return { whatsapp, emailSubject, email, visit, claimUrl, publicUrl };
}

/** Categorías con más probabilidad de convertir en promociones (hostelería y comercio). */
export const OUTREACH_PRIORITY_CATEGORIES = ["restaurantes", "arroces", "tapas", "sushi", "cafeterias", "bares", "beach-clubs", "pubs", "hoteles", "compras", "salud", "servicios", "deporte"] as const;
