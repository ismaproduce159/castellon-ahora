import { requireAdmin } from "@/lib/data/admin-auth";
import { getRecentErrors, getRecentRuns, getSourceHealth } from "@/lib/data/sources";
import { SYNC_GROUPS } from "@/lib/sources/registry";
import { formatDateTime, timeAgo } from "@/lib/time";
import { runSyncAction } from "../actions";

const STATUS_COLOR: Record<string, string> = { ONLINE: "bg-pine/15 text-pine", DEGRADED: "bg-sun/15 text-sun-ink", OFFLINE: "bg-destructive/10 text-destructive", NEVER_RUN: "bg-muted text-muted-foreground", DISABLED: "bg-muted text-muted-foreground" };

export default async function AdminSourcesPage() {
  await requireAdmin();
  const [health, runs, errors] = await Promise.all([getSourceHealth(), getRecentRuns(40), getRecentErrors(40)]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Fuentes de datos</h1>
        <div className="flex flex-wrap gap-1">{Object.keys(SYNC_GROUPS).map((g) => <form key={g} action={runSyncAction}><input type="hidden" name="target" value={g} /><button className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted">Sync {g}</button></form>)}</div>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {health.map((h) => (
          <li key={h.source.id} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="font-medium">{h.source.name}</p><p className="text-xs text-muted-foreground">{h.source.kind} · cada {h.source.frequency_minutes || "—"} min · {h.source.licence ?? ""}</p></div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_COLOR[h.status]}`}>{h.status.replace("_", " ")}</span>
            </div>
            {h.last_run ? <p className="mt-2 text-xs text-muted-foreground">Última ejecución {timeAgo(h.last_run.finished_at ?? h.last_run.started_at)} · {h.last_run.duration_ms ?? 0} ms · {h.last_run.items_fetched} obtenidos · {h.last_run.items_created} creados · {h.last_run.items_updated} actualizados · {h.last_run.items_unchanged} sin cambios · {h.last_run.error_count} errores{h.last_run.message ? ` · ${h.last_run.message}` : ""}</p> : <p className="mt-2 text-xs text-muted-foreground">Nunca ejecutada</p>}
            {h.recent_errors.length ? <ul className="mt-1 text-xs text-coral">{h.recent_errors.slice(0, 2).map((e) => <li key={e.id} className="truncate">• {e.message}</li>)}</ul> : null}
            {h.source.kind !== "manual" && h.source.kind !== "curated" ? <form action={runSyncAction} className="mt-2"><input type="hidden" name="target" value={h.source.id} /><button className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Ejecutar ahora</button></form> : null}
          </li>
        ))}
      </ul>
      <section>
        <h2 className="text-lg font-semibold">Ejecuciones recientes</h2>
        <div className="mt-2 overflow-x-auto rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm"><table className="w-full text-xs"><thead><tr className="text-left text-muted-foreground"><th className="p-2">Fuente</th><th className="p-2">Estado</th><th className="p-2">Inicio</th><th className="p-2">Duración</th><th className="p-2">Obt./Cre./Act./Err.</th><th className="p-2">Por</th></tr></thead><tbody>{runs.map((r) => <tr key={r.id} className="border-t border-border"><td className="p-2">{r.source_id}</td><td className="p-2">{r.status}</td><td className="p-2">{formatDateTime(r.started_at)}</td><td className="p-2">{r.duration_ms ?? "—"} ms</td><td className="p-2">{r.items_fetched}/{r.items_created}/{r.items_updated}/{r.error_count}</td><td className="p-2">{r.triggered_by}</td></tr>)}</tbody></table></div>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Errores recientes</h2>
        <ul className="mt-2 space-y-1 text-xs">{errors.map((e) => <li key={e.id} className="rounded-lg bg-card px-3 py-1.5 ring-1 ring-foreground/[0.07] shadow-sm"><span className="font-semibold">{e.source_id}</span> · {formatDateTime(e.created_at)} · {e.level}: {e.message}</li>)}{!errors.length ? <li className="text-muted-foreground">Sin errores.</li> : null}</ul>
      </section>
    </div>
  );
}
