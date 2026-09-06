"use client";
import { Bell, BellSlash as BellOff } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function toKey(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Opt-in explícito a notificaciones push (solo si hay clave VAPID pública y service worker). */
export function PushOptIn() {
  const [state, setState] = useState<"unsupported" | "idle" | "subscribed" | "denied" | "working">("idle");
  useEffect(() => {
    if (!VAPID || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      queueMicrotask(() => setState("unsupported"));
      return;
    }
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((s) => setState(s ? "subscribed" : Notification.permission === "denied" ? "denied" : "idle")).catch(() => setState("unsupported"));
  }, []);
  if (state === "unsupported") return null;
  const toggle = async () => {
    setState("working");
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: existing.endpoint }) });
        await existing.unsubscribe();
        return setState("idle");
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState("denied");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID!) });
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sub.toJSON(), topics: ["rentals", "promotions", "events"] }) });
      setState(res.ok ? "subscribed" : "idle");
    } catch {
      setState("idle");
    }
  };
  return (
    <button type="button" onClick={toggle} disabled={state === "working"} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-60">
      {state === "subscribed" ? <BellOff className="size-4" aria-hidden /> : <Bell className="size-4" aria-hidden />}
      {state === "subscribed" ? "Desactivar avisos" : state === "denied" ? "Avisos bloqueados en el navegador" : "Recibir avisos (alquileres, promos, eventos)"}
    </button>
  );
}
