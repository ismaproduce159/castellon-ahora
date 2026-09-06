import { requireAdmin } from "@/lib/data/admin-auth";
import { listLeads } from "@/lib/data/leads";
import { listRentalsAdmin } from "@/lib/data/rentals";
import { LEAD_STATUSES } from "@/lib/schemas";
import { formatDateTime } from "@/lib/time";
import { leadStatusAction } from "../actions";

export default async function AdminLeadsPage() {
  await requireAdmin();
  const [leads, rentals] = await Promise.all([listLeads(), listRentalsAdmin()]);
  const byId = new Map(rentals.map((r) => [r.id, r]));
  const byStatus = LEAD_STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length] as const);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Leads de alquileres</h1>
      <p className="text-sm text-muted-foreground">{byStatus.map(([s, n]) => `${s}: ${n}`).join(" · ")}. Los leads se entregan únicamente al anunciante del inmueble.</p>
      <ul className="space-y-2">
        {leads.map((l) => (
          <li key={l.id} className="rounded-xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 text-sm"><p className="font-medium">{l.name} <span className="text-xs text-muted-foreground">{l.email ?? ""} {l.phone ?? ""} · prefiere {l.preferred_contact}</span></p><p className="text-xs text-muted-foreground">Anuncio: {byId.get(l.rental_listing_id)?.title ?? l.rental_listing_id} · {l.created_at ? formatDateTime(l.created_at) : ""}{l.utm_source ? ` · utm: ${l.utm_source}/${l.utm_medium ?? ""}/${l.utm_campaign ?? ""}` : ""}</p><p className="mt-1 whitespace-pre-line">{l.message}</p></div>
              <form action={leadStatusAction} className="flex items-center gap-1 text-xs"><input type="hidden" name="id" value={l.id} /><select name="status" defaultValue={l.status} className="h-7 rounded border border-border bg-card px-1">{LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}</select><button className="rounded-full border border-border px-2 py-0.5 hover:bg-muted">OK</button></form>
            </div>
          </li>
        ))}
        {!leads.length ? <li className="text-sm text-muted-foreground">Sin leads todavía.</li> : null}
      </ul>
    </div>
  );
}
