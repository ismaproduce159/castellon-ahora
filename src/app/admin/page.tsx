import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin-auth";
import { listLeads, listReports } from "@/lib/data/leads";
import { listPromotionsAdmin } from "@/lib/data/promotions";
import { listRentalsAdmin } from "@/lib/data/rentals";
import { getSourceHealth } from "@/lib/data/sources";
import { isDbMode } from "@/lib/data/sync";
import { runSyncAction } from "./actions";
import { timeAgo } from "@/lib/time";

const STATUS_COLOR: Record<string, string> = { ONLINE: "bg-pine/15 text-pine", DEGRADED: "bg-sun/15 text-sun-ink", OFFLINE: "bg-destructive/10 text-destructive", NEVER_RUN: "bg-muted text-muted-foreground", DISABLED: "bg-muted text-muted-foreground" };

export default async function AdminDashboard() {
  await requireAdmin();
  const [rentals, promos, leads, reports, health] = await Promise.all([listRentalsAdmin(), listPromotionsAdmin(), listLeads(), listReports(), getSourceHealth()]);
  const pending = rentals.filter((r) => r.status === "PENDING").length;
  const cards = [
    ["Alquileres pendientes", pending, "/admin/alquileres?status=PENDING"],
    ["Alquileres publicados", rentals.filter((r) => r.status === "PUBLISHED").length, "/admin/alquileres?status=PUBLISHED"],
    ["Promociones activas", promos.filter((p) => p.status === "ACTIVE").length, "/admin/promociones"],
    ["Leads nuevos", leads.filter((l) => l.status === "NEW").length, "/admin/leads"],
    ["Reportes abiertos", reports.filter((r) => r.status === "OPEN").length, "/admin/reportes"],
  ] as const;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Modo de datos: <strong>{isDbMode() ? "Supabase" : "memoria (desarrollo)"}</strong></p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([label, value, href]) => (
          <Link key={label} href={href} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm hover:bg-muted/40"><p className="text-xs text-muted-foreground">{label}</p><p className="text-3xl font-semibold">{value}</p></Link>
        ))}
      </div>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Fuentes</h2>
          <form action={runSyncAction}><input type="hidden" name="target" value="all" /><button className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Sincronizar todo</button></form>
        </div>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {health.map((h) => (
            <li key={h.source.id} className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/[0.07] shadow-sm">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{h.source.name}</p><p className="text-xs text-muted-foreground">{h.last_run ? `Última: ${timeAgo(h.last_run.finished_at ?? h.last_run.started_at)} · ${h.last_run.items_created} nuevos / ${h.last_run.items_updated} act.` : "Nunca ejecutada"}</p></div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_COLOR[h.status]}`}>{h.status.replace("_", " ")}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
