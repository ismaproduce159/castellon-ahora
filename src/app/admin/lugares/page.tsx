import Link from "next/link";
import { requireAdmin } from "@/lib/data/admin-auth";
import { getPlaces } from "@/lib/data/places";
import { PLACE_CATEGORIES } from "@/lib/schemas";
import { placeFlagsAction, savePlaceAction } from "../actions";

export default async function AdminPlacesPage({ searchParams }: PageProps<"/admin/lugares">) {
  await requireAdmin();
  const sp = await searchParams;
  const places = await getPlaces({ limit: 500, includeHidden: true });
  const editing = typeof sp.edit === "string" ? places.find((p) => p.id === sp.edit) : undefined;
  const input = "mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-sm";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Lugares</h1>
      <form action={savePlaceAction} className="grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{editing ? `Editar: ${editing.name}` : "Nuevo lugar"}</h2>
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <label className="text-sm">Nombre *<input name="name" required defaultValue={editing?.name} className={input} /></label>
        <label className="text-sm">Categoría *<select name="category" defaultValue={editing?.category ?? "restaurantes"} className={input}>{PLACE_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select></label>
        <label className="text-sm">Subcategoría<input name="subcategory" defaultValue={editing?.subcategory ?? ""} className={input} /></label>
        <label className="text-sm">Zona<input name="district" defaultValue={editing?.district ?? ""} placeholder="Centro / Grao / …" className={input} /></label>
        <label className="text-sm">Dirección<input name="address" defaultValue={editing?.address ?? ""} className={input} /></label>
        <label className="text-sm">CP<input name="postal_code" defaultValue={editing?.postal_code ?? ""} className={input} /></label>
        <label className="text-sm">Latitud<input name="latitude" type="number" step="any" defaultValue={editing?.latitude ?? ""} className={input} /></label>
        <label className="text-sm">Longitud<input name="longitude" type="number" step="any" defaultValue={editing?.longitude ?? ""} className={input} /></label>
        <label className="text-sm">Teléfono<input name="phone" defaultValue={editing?.phone ?? ""} className={input} /></label>
        <label className="text-sm">Web<input name="website" defaultValue={editing?.website ?? ""} className={input} /></label>
        <label className="text-sm">Instagram<input name="instagram" defaultValue={editing?.instagram ?? ""} className={input} /></label>
        <label className="text-sm">Facebook<input name="facebook" defaultValue={editing?.facebook ?? ""} className={input} /></label>
        <label className="text-sm">Rango de precio<select name="price_range" defaultValue={editing?.price_range ?? ""} className={input}><option value="">—</option><option>€</option><option>€€</option><option>€€€</option><option>€€€€</option></select></label>
        <label className="text-sm">Imagen URL<input name="image_url" defaultValue={editing?.image_url ?? ""} className={input} /></label>
        <label className="text-sm sm:col-span-2">Descripción<textarea name="description" rows={3} defaultValue={editing?.description ?? ""} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
        <div className="flex flex-wrap gap-3 text-xs sm:col-span-2">
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={editing?.featured} /> Destacado</label>
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="sponsored" defaultChecked={editing?.sponsored} /> Patrocinado</label>
          <label className="inline-flex items-center gap-1"><input type="checkbox" name="verified" defaultChecked={editing?.verified} /> Verificado</label>
        </div>
        <div className="sm:col-span-2"><button className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Guardar</button> {editing ? <Link href="/admin/lugares" className="ml-2 text-sm underline">Cancelar</Link> : null}</div>
      </form>
      <ul className="space-y-2">
        {places.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/[0.07] shadow-sm">
            <div className="min-w-0"><p className="font-medium"><Link href={`/lugares/${p.slug}`} className="hover:underline">{p.name}</Link></p><p className="text-xs text-muted-foreground">{p.category} · {p.district ?? "—"} · {p.source_type} · {p.status}</p></div>
            <form action={placeFlagsAction} className="flex flex-wrap items-center gap-2 text-xs">
              <input type="hidden" name="id" value={p.id} />
              <label className="inline-flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Dest.</label>
              <label className="inline-flex items-center gap-1"><input type="checkbox" name="sponsored" defaultChecked={p.sponsored} /> Patr.</label>
              <label className="inline-flex items-center gap-1"><input type="checkbox" name="verified" defaultChecked={p.verified} /> Verif.</label>
              <label className="inline-flex items-center gap-1"><input type="checkbox" name="hidden" defaultChecked={p.status === "HIDDEN"} /> Oculto</label>
              <button className="rounded-full border border-border px-2 py-0.5 hover:bg-muted">Guardar</button>
              <Link href={`/admin/lugares?edit=${p.id}`} className="underline">Editar</Link>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
