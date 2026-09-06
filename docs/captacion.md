# Captación de negocios (fase 23)

Objetivo: que restaurantes, bares, comercios e inmobiliarias de Castelló reclamen su ficha y publiquen su primera promoción «exclusivo web» en menos de 5 minutos. Todo gratis durante el lanzamiento.

## Embudo

1. **Ficha ya publicada** con datos abiertos (OpenStreetMap, fuentes oficiales). En cada ficha sin reclamar hay un bloque «¿Es tu negocio?» con botón a `/negocios?place=<slug>#buscar`.
2. **/negocios**: página de ventas con buscador de ficha (`?q=`), tres pasos, ventajas, formulario de solicitud, planes y FAQ (con JSON-LD `FAQPage`).
3. **Solicitud** (`POST /api/business/claims`): acuse de recibo al solicitante y aviso a `ADMIN_EMAIL` (`notifyClaim`, proveedor Resend si hay `RESEND_API_KEY`; si no, solo se registra en logs).
4. **Verificación** en `/admin/negocios`: llamada al teléfono público de la ficha o email del dominio. Al aprobar se crea el negocio, se vincula la ficha (insignia «Verificado») y el negocio recibe el email de primeros pasos; al rechazar, un email explicando cómo volver a solicitarlo.
5. **Panel** `/business-dashboard`: acceso por enlace mágico con el mismo email; con cero promociones muestra la guía de primeros pasos. La promoción entra en revisión (`/admin/promociones`).

## Kit de captación (`/admin/captacion`)

- Resumen por categoría prioritaria (hostelería, hoteles, comercio, salud, servicios, deporte): fichas, reclamadas y contactables (sin reclamar y con teléfono o web).
- Lista de candidatos ordenada por teléfono y web disponibles, con enlace a la ficha, botón de WhatsApp (mensaje precargado) y botones para copiar el mensaje de WhatsApp, el email y el enlace de reclamación.
- Plantillas genéricas (WhatsApp, email, guion de visita) y proceso recomendado. La firma se personaliza con el parámetro `sender`.
- Plantillas en `src/lib/outreach.ts`. Reglas: sin cifras inventadas, sin promesas de posicionamiento, un solo recordatorio a los 7 días.

## Métricas a seguir

Solicitudes recibidas → aprobadas (tasa y tiempo), negocios con al menos una promoción activa, canjes por promoción (`promotion_claim`) y clics en teléfono/web/«cómo llegar» de fichas verificadas frente a no verificadas (`business_analytics`).

## Pendiente

- `RESEND_API_KEY` + `NOTIFY_FROM_EMAIL` para que los emails salgan de verdad (hoy: logs).
- Precios de los planes de pago y activación de Stripe (`STRIPE_*`), documentado en `docs/promotions.md` y `src/lib/billing`.
