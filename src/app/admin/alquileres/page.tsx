import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin-auth";
import { computeFraudFlags, listRentalsAdmin } from "@/lib/data/rentals";
import { RENTAL_STATUSES, RentalStatus } from "@/lib/schemas";
import { formatDateTime } from "@/lib/time";
import { rentalFlagsAction, rentalStatusAction } from "../actions";

export default async function AdminRentalsPage({ searchParams }: PageProps<"/admin/alquileres">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = RentalStatus.safeParse(sp.status).data;
  const all = await listRentalsAdmin();
  const rentals = status ? all.filter((r) => r.status === status) : all;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Alquileres</h1>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/alquileres" className={`rounded-full px-3 py-1 ${!status ? "bg-foreground text-background" : "bg-muted"}`}>Todos ({all.length})</Link>
        {RENTAL_STATUSES.map((s) => <Link key={s} href={`/admin/alquileres?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-foreground text-background" : "bg-muted"}`}>{s} ({all.filter((r) => r.status === s).length})</Link>)}
      </div>
      <ul className="space-y-3">
        {rentals.map((r) => {
          const flags = computeFraudFlags(r, all);
          return (
            <li key={r.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold"><Link href={`/alquileres/${r.slug}`} className="hover:underline">{r.title}</Link> {r.is_demo ? <span className="rounded bg-destructive/10 px-1.5 text-[10px] text-destructive">DEMO</span> : null}</p>
                  <p className="text-xs text-muted-foreground">{r.price} €/mes · {r.property_type} · {r.zone_slug ?? r.district ?? "—"} · {r.contact_name} {r.contact_phone ?? r.contact_email ?? ""} · {r.created_at ? formatDateTime(r.created_at) : ""} · vistas {r.views} · leads {r.leads}</p>
                  {flags.length ? <p className="mt-1 text-xs text-coral">⚠ {flags.map((f) => f.message).join(" · ")}</p> : null}
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">{r.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {(["PUBLISHED", "REJECTED", "ARCHIVED", "RENTED", "PENDING"] as const).filter((s) => s !== r.status).map((s) => (
                  <form key={s} action={rentalStatusAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={s} /><button className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted">{s === "PUBLISHED" ? "Aprobar y publicar" : s === "REJECTED" ? "Rechazar" : s === "ARCHIVED" ? "Suspender" : s === "RENTED" ? "Marcar alquilado" : "Volver a pendiente"}</button></form>
                ))}
                <form action={rentalFlagsAction} className="ml-auto flex flex-wrap items-center gap-2 text-xs">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="inline-flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={r.featured} /> Destacado</label>
                  <label className="inline-flex items-center gap-1"><input type="checkbox" name="sponsored" defaultChecked={r.sponsored} /> Patrocinado</label>
                  <label className="inline-flex items-center gap-1"><input type="checkbox" name="verified" defaultChecked={r.verified} /> Verificado</label>
                  <select name="verification_label" defaultValue={r.verification_label ?? ""} className="h-7 rounded border border-border bg-card px-1"><option value="">Etiqueta</option><option value="VERIFICADO">Verificado</option><option value="ANUNCIANTE_VERIFICADO">Anunciante verificado</option><option value="INMOBILIARIA_VERIFICADA">Inmobiliaria verificada</option></select>
                  <button className="rounded-full bg-primary px-3 py-1 text-primary-foreground">Guardar</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
