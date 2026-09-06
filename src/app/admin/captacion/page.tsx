import Link from "next/link";
import { CopyButton } from "@/components/common/copy-button";
import { requireAdmin } from "@/lib/data/admin-auth";
import { getPlaces } from "@/lib/data/places";
import { OUTREACH_PRIORITY_CATEGORIES, outreachFor } from "@/lib/outreach";
import { PLACE_CATEGORIES, PlaceCategory, type Place } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const LABEL = Object.fromEntries(PLACE_CATEGORIES.map((c) => [c.slug, c.label])) as Record<string, string>;

/**
 * Kit de captación: qué negocios contactar primero (fichas sin reclamar con teléfono o web) y
 * mensajes listos para copiar (WhatsApp, email, visita) personalizados con el enlace de reclamación.
 */
export default async function AdminOutreachPage({ searchParams }: PageProps<"/admin/captacion">) {
  await requireAdmin();
  const sp = await searchParams;
  const parsed = PlaceCategory.safeParse(sp.category);
  const category = parsed.success ? parsed.data : "restaurantes";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const sender = typeof sp.sender === "string" ? sp.sender.trim().slice(0, 60) : "";
  const onlyContactable = sp.all !== "1";

  const [byCategory, current] = await Promise.all([
    Promise.all(OUTREACH_PRIORITY_CATEGORIES.map((c) => getPlaces({ category: c, limit: 200 }).then((list) => [c, list] as const))),
    getPlaces({ category, q: q || undefined, limit: 200 }),
  ]);
  const summary = byCategory.map(([c, list]) => ({ category: c, total: list.length, claimed: list.filter((p) => p.business_id).length, contactable: list.filter((p) => !p.business_id && (p.phone || p.website)).length }));
  const totals = summary.reduce((acc, s) => ({ total: acc.total + s.total, claimed: acc.claimed + s.claimed, contactable: acc.contactable + s.contactable }), { total: 0, claimed: 0, contactable: 0 });

  const candidates: Place[] = current.filter((p) => !p.business_id && (!onlyContactable || p.phone || p.website)).sort((a, b) => Number(Boolean(b.phone)) - Number(Boolean(a.phone)) || Number(Boolean(b.website)) - Number(Boolean(a.website)) || a.name.localeCompare(b.name));
  const generic = outreachFor({ name: "[NOMBRE DEL NEGOCIO]", slug: "[slug]", category }, { senderName: sender || undefined });
  const keep = (extra: Record<string, string>) => `/admin/captacion?${new URLSearchParams({ category, ...(q ? { q } : {}), ...(sender ? { sender } : {}), ...(onlyContactable ? {} : { all: "1" }), ...extra }).toString()}`;

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Captación de negocios</h1>
        <p className="text-sm text-muted-foreground">Fichas publicadas con datos abiertos que ningún negocio ha reclamado todavía. Prioridad: hostelería con teléfono o web. El argumento es honesto: la ficha ya existe, reclamarla es gratis y las promociones «exclusivo web» se miden.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="text-xs text-muted-foreground">Fichas en categorías prioritarias</p><p className="text-2xl font-semibold">{totals.total}</p></div>
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="text-xs text-muted-foreground">Reclamadas</p><p className="text-2xl font-semibold">{totals.claimed}</p></div>
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="text-xs text-muted-foreground">Contactables (sin reclamar, con teléfono o web)</p><p className="text-2xl font-semibold">{totals.contactable}</p></div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {summary.map((s) => (
            <Link key={s.category} href={keep({ category: s.category })} className={cn("rounded-full px-3 py-1 text-xs font-medium", s.category === category ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {LABEL[s.category] ?? s.category} <span className="opacity-70">{s.contactable}/{s.total}</span>
            </Link>
          ))}
        </div>
        <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/captacion">
          <input type="hidden" name="category" value={category} />
          {!onlyContactable ? <input type="hidden" name="all" value="1" /> : null}
          <label>Buscar<input name="q" defaultValue={q} placeholder="nombre del negocio" className="mt-1 h-9 w-56 rounded-lg border border-border bg-card px-2" /></label>
          <label>Tu nombre (firma)<input name="sender" defaultValue={sender} placeholder="p. ej. Ismael" className="mt-1 h-9 w-40 rounded-lg border border-border bg-card px-2" /></label>
          <button className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Aplicar</button>
          <Link href={keep(onlyContactable ? { all: "1" } : {})} className="text-xs underline">{onlyContactable ? "Ver también sin teléfono ni web" : "Solo con teléfono o web"}</Link>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{LABEL[category] ?? category}: {candidates.length} sin reclamar</h2>
        <ul className="space-y-2">
          {candidates.map((p) => {
            const m = outreachFor(p, { senderName: sender || undefined });
            const wa = p.phone ? `https://wa.me/${p.phone.replace(/\D/g, "")}?text=${encodeURIComponent(m.whatsapp)}` : null;
            return (
              <li key={p.id} className="rounded-xl bg-card p-3 text-sm ring-1 ring-foreground/[0.07] shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{[p.address, p.district].filter(Boolean).join(" · ")}{p.phone ? ` · ${p.phone}` : ""}{p.website ? ` · ${p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}` : ""}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/lugares/${p.slug}`} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-xs font-medium hover:bg-muted">Ficha</Link>
                    {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center rounded-full bg-pine px-3 text-xs font-semibold text-white">WhatsApp</a> : null}
                    <CopyButton text={m.whatsapp} label="Copiar WhatsApp" />
                    <CopyButton text={`Asunto: ${m.emailSubject}\n\n${m.email}`} label="Copiar email" />
                    <CopyButton text={m.claimUrl} label="Enlace de reclamación" />
                  </div>
                </div>
              </li>
            );
          })}
          {!candidates.length ? <li className="text-sm text-muted-foreground">No quedan fichas sin reclamar con este filtro.</li> : null}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Plantillas genéricas</h2>
        <p className="text-xs text-muted-foreground">Sustituye [NOMBRE DEL NEGOCIO] y usa el enlace de reclamación de cada ficha. Nunca prometas posicionamiento ni cifras de visitas que no tengamos.</p>
        <div className="grid gap-3 lg:grid-cols-3">
          {[["WhatsApp", generic.whatsapp], ["Email", `Asunto: ${generic.emailSubject}\n\n${generic.email}`], ["Visita en persona", generic.visit]].map(([title, text]) => (
            <div key={title} className="flex flex-col rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
              <div className="flex items-center justify-between gap-2"><h3 className="font-medium">{title}</h3><CopyButton text={text} /></div>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-muted-foreground">{text}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-muted/60 p-4 text-sm">
        <h2 className="font-semibold">Proceso</h2>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-muted-foreground">
          <li>Contacto (WhatsApp o visita funcionan mejor que el email en hostelería). Máximo un recordatorio a los 7 días.</li>
          <li>El negocio envía la solicitud desde su enlace; recibe un acuse de recibo y tú un aviso por email.</li>
          <li>Verificas en <Link href="/admin/negocios" className="underline">Negocios</Link> (llamada al teléfono público de la ficha) y apruebas: el negocio recibe el email con sus primeros pasos.</li>
          <li>Su primera promoción llega a <Link href="/admin/promociones" className="underline">Promociones</Link> para revisión; publícala el mismo día.</li>
        </ol>
      </section>
    </div>
  );
}
