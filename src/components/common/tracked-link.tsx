"use client";
import type { AnchorHTMLAttributes } from "react";

export type TrackEvent = "whatsapp_click" | "phone_click" | "directions_click" | "website_click" | "map_click";

/** Envía el evento por beacon (sin bloquear la navegación). El servidor solo lo guarda con consentimiento. */
export function sendTrack(event: TrackEvent, entity: { type: string; id: string; business_id?: string | null }) {
  try {
    const body = JSON.stringify({ event, entity_type: entity.type, entity_id: entity.id, business_id: entity.business_id ?? null });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
    else fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  } catch {
    /* analítica nunca rompe la navegación */
  }
}

export function TrackedLink({ event, entity, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { event: TrackEvent; entity: { type: string; id: string; business_id?: string | null } }) {
  return (
    <a {...props} onClick={(e) => { sendTrack(event, entity); props.onClick?.(e); }}>
      {children}
    </a>
  );
}
