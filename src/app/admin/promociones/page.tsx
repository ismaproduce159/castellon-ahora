import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin-auth";
import { getPlaces } from "@/lib/data/places";
import { listPromotionsAdmin } from "@/lib/data/promotions";
import { DISCOUNT_TYPES, PROMOTION_STATUSES, describeDiscount } from "@/lib/schemas";
import { promotionStatusAction, savePromotionAction } from "../actions";

export default async function AdminPromotionsPage({ searchParams }: PageProps<"/admin/promociones">) {
  await requireAdmin();
  const sp = await searchParams;
  const [promos, places] = await Promise.all([listPromotionsAdmin(), getPlaces({ limit: 500, includeHidden: true })]);
  const editing = typeof sp.edit === "string" ? promos.find((p) => p.id === sp.edit) : undefined;
  const input = "mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-sm";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Promociones</h1>
      <form action={savePromotionAction} className="grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{editing ? `Editar: ${editing.title}` : "Nueva promoción"}</h2>
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <label className="text-sm">Negocio *<input name="business_name" required defaultValue={editing?.business_name} className={input} /></label>
        <label className="text-sm">Ficha de lugar<select name="place_id" defaultValue={editing?.place_id ?? ""} className={input}><option value="">—</option>{places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="text-sm">Título *<input name="title" required defaultValue={editing?.title} className={input} /></label>
        <label className="text-sm">Titular corto<input name="headline" defaultValue={editing?.headline ?? ""} placeholder="10 % en tu cena" className={input} /></label>
        <label className="text-sm">Tipo *<select name="discount_type" defaultValue={editing?.discount_type ?? "PERCENTAGE"} className={input}>{DISCOUNT_TYPES.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label className="text-sm">Valor<input name="discount_value" type="number" step="0.01" defaultValue={editing?.discount_value ?? ""} className={input} /></label>
        <label className="text-sm">Código<input name="promo_code" defaultValue={editing?.promo_code ?? ""} placeholder="CASTELLON10" className={input} /></label>
        <label className="text-sm">Estado<select name="status" defaultValue={editing?.status ?? "ACTIVE"} className={input}>{PROMOTION_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-sm">Inicio<input name="start_at" type="datetime-local" defaultValue={editing?.start_at?.slice(0, 16)} className={input} /></label>
        <label className="text-sm">Fin<input name="end_at" type="datetime-local" defaultValue={editing?.end_at?.slice(0, 16) ?? ""} className={input} /></label>
        <label className="text-sm">Máx. canjes<input name="maximum_redemptions" type="number" defaultValue={editing?.maximum_redemptions ?? ""} className={input} /></label>
        <label className="text-sm">Categoría<input name="category" defaultValue={editing?.category ?? ""} placeholder="restaurantes" className={input} /></label>
        <label className="text-sm">Zona<input name="district" defaultValue={editing?.district ?? ""} placeholder="Grao" className={input} /></label>
        <label className="text-sm">Imagen URL<input name="image_url" defaultValue={editing?.image_url ?? ""} className={input} /></label>
        <label className="text-sm">Latitud<input name="latitude" type="number" step="any" defaultValue={editing?.latitude ?? ""} className={input} /></label>
        <label className="text-sm">Longitud<input name="longitude" type="number" step="any" defaultValue={editing?.longitude ?? ""} className={input} /></label>
        <label className="text-sm sm:col-span-2">Descripción<textarea name="description" rows={2} defaultValue={editing?.description ?? ""} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
        <label className="text-sm sm:col-span-2">Condiciones<textarea name="conditions" rows={2} defaultValue={editing?.conditions ?? ""} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
        <label className="text-sm sm:col-span-2">Términos<input name="terms" defaultValue={editing?.terms ?? ""} className={input} /></label>
        <label className="text-sm">Enlace especial<input name="redirect_url" defaultValue={editing?.redirect_url ?? ""} className={input} /></label>
        <div className="flex flex-wrap items-center gap-3 text-xs sm:col-span-2">
          {(["CODE", "QR", "SHOW_SCREEN", "LINK"] as const).map((m) => <label key={m} className="inline-flex items-center gap-1"><input type="checkbox" name={`method_${m}`} defaultChecked={editing ? editing.redemption_methods.includes(m) : m !== "LINK"} /> {m}</label>)}
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="web_exclusive" defaultChecked={editing?.web_exclusive ?? true} /> Exclusiva web</label>
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={editing?.featured} /> Destacada</label>
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="sponsored" defaultChecked={editing?.sponsored} /> Patrocinada</label>
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="is_demo" defaultChecked={editing?.is_demo} /> Demo</label>
        </div>
        <div className="sm:col-span-2"><button className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Guardar</button> {editing ? <Link href="/admin/promociones" className="ml-2 text-sm underline">Cancelar</Link> : null}</div>
      </form>
      <ul className="space-y-2">
        {promos.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/[0.07] shadow-sm">
            <div className="min-w-0"><p className="font-medium"><Link href={`/promociones/${p.slug}`} className="hover:underline">{p.title}</Link> {p.is_demo ? <span className="rounded bg-destructive/10 px-1.5 text-[10px] text-destructive">DEMO</span> : null}</p><p className="text-xs text-muted-foreground">{p.business_name} · {describeDiscount(p)} · {p.current_redemptions} canjes{p.maximum_redemptions ? `/${p.maximum_redemptions}` : ""}</p></div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-muted px-2 py-0.5 font-semibold">{p.status}</span>
              <Link href={`/admin/promociones?edit=${p.id}`} className="underline">Editar</Link>
              {(["ACTIVE", "PAUSED", "REJECTED"] as const).filter((s) => s !== p.status).map((s) => <form key={s} action={promotionStatusAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={s} /><button className="rounded-full border border-border px-2 py-0.5 hover:bg-muted">{s === "ACTIVE" ? "Aprobar" : s === "PAUSED" ? "Pausar" : "Rechazar"}</button></form>)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
