import { requireAdmin } from "@/lib/data/admin-auth";
import { listRentalAlerts } from "@/lib/data/alerts";
import { listBusinessClaims } from "@/lib/data/businesses";
import { getPlaceById } from "@/lib/data/places";
import { formatDateTime } from "@/lib/time";
import { businessClaimAction } from "../actions";

export default async function AdminBusinessesPage() {
  await requireAdmin();
  const [claims, alerts] = await Promise.all([listBusinessClaims(), listRentalAlerts()]);
  const places = await Promise.all(claims.map((c) => (c.place_id ? getPlaceById(c.place_id) : null)));
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Negocios: reclamaciones de fichas</h1>
        <p className="text-sm text-muted-foreground">Proceso: solicitud → verificación (llamar/escribir al negocio) → aprobación. Al aprobar se crea el negocio, se vincula la ficha y se marca verificada.</p>
        <ul className="space-y-2">
          {claims.map((c, i) => (
            <li key={c.id} className="rounded-xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{c.business_name} {places[i] ? <span className="text-xs text-muted-foreground">→ ficha «{places[i]!.name}»</span> : <span className="text-xs text-muted-foreground">(sin ficha; crear en Lugares)</span>}</p>
                  <p className="text-xs text-muted-foreground">{c.requester_name} · {c.requester_email} {c.requester_phone ?? ""} · {formatDateTime(c.created_at)}</p>
                  {c.message ? <p className="mt-1">{c.message}</p> : null}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-muted px-2 py-0.5 font-semibold">{c.status}</span>
                  {(["VERIFYING", "APPROVED", "REJECTED"] as const).filter((s) => s !== c.status).map((s) => (
                    <form key={s} action={businessClaimAction}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={s} /><button className="rounded-full border border-border px-2 py-0.5 hover:bg-muted">{s === "VERIFYING" ? "En verificación" : s === "APPROVED" ? "Aprobar" : "Rechazar"}</button></form>
                  ))}
                </div>
              </div>
            </li>
          ))}
          {!claims.length ? <li className="text-sm text-muted-foreground">Sin solicitudes.</li> : null}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Alertas de alquiler ({alerts.length})</h2>
        <p className="text-xs text-muted-foreground">Arquitectura preparada: el envío automático se activa con el proveedor de notificaciones (RESEND_API_KEY).</p>
        <ul className="space-y-1 text-sm">{alerts.map((a) => <li key={a.id} className="rounded-lg bg-card px-3 py-1.5 ring-1 ring-foreground/[0.07] shadow-sm">{a.email} · {a.zone_slug ?? "cualquier zona"} · {a.max_price ? `≤ ${a.max_price} €` : "sin tope"} · {a.min_bedrooms ?? 0}+ hab · {a.property_type ?? "cualquier tipo"}</li>)}</ul>
      </section>
    </div>
  );
}
