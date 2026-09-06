import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin-auth";
import { listReports } from "@/lib/data/leads";
import { listRentalsAdmin } from "@/lib/data/rentals";
import { REPORT_REASON_LABELS } from "@/lib/schemas";
import { formatDateTime } from "@/lib/time";
import { rentalStatusAction } from "../actions";

export default async function AdminReportsPage() {
  await requireAdmin();
  const [reports, rentals] = await Promise.all([listReports(), listRentalsAdmin()]);
  const byId = new Map(rentals.map((r) => [r.id, r]));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Reportes de anuncios</h1>
      <ul className="space-y-2">
        {reports.map((r) => {
          const listing = byId.get(r.rental_listing_id);
          return (
            <li key={r.id} className="rounded-xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm text-sm">
              <p className="font-medium">{REPORT_REASON_LABELS[r.reason]} — {listing ? <Link href={`/alquileres/${listing.slug}`} className="underline">{listing.title}</Link> : r.rental_listing_id}</p>
              <p className="text-xs text-muted-foreground">{r.created_at ? formatDateTime(r.created_at) : ""} · {r.status}{r.reporter_email ? ` · ${r.reporter_email}` : ""}</p>
              {r.details ? <p className="mt-1">{r.details}</p> : null}
              {listing && listing.status === "PUBLISHED" ? <form action={rentalStatusAction} className="mt-2"><input type="hidden" name="id" value={listing.id} /><input type="hidden" name="status" value="ARCHIVED" /><button className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted">Suspender anuncio</button></form> : null}
            </li>
          );
        })}
        {!reports.length ? <li className="text-sm text-muted-foreground">Sin reportes.</li> : null}
      </ul>
    </div>
  );
}
