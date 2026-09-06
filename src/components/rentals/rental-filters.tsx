"use client";
import { SlidersHorizontal, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PROPERTY_TYPE_LABELS, RENTAL_TYPE_LABELS, type RentalZone } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const QUICK: Array<{ label: string; params: Record<string, string> }> = [
  { label: "Menos de 600 €", params: { max_price: "600" } },
  { label: "Menos de 800 €", params: { max_price: "800" } },
  { label: "1 habitación", params: { bedrooms: "1" } },
  { label: "2 habitaciones", params: { bedrooms: "2" } },
  { label: "3+ habitaciones", params: { bedrooms: "3" } },
  { label: "Admite mascotas", params: { pets: "1" } },
  { label: "Con parking", params: { parking: "1" } },
  { label: "Cerca del centro", params: { zone: "centro" } },
  { label: "Grao", params: { zone: "grao" } },
  { label: "Playa", params: { zone: "playa" } },
];

const FLAGS = [["furnished", "Amueblado"], ["pets", "Mascotas"], ["parking", "Parking"], ["pool", "Piscina"], ["elevator", "Ascensor"], ["terrace", "Terraza"], ["available_now", "Disponible ahora"]] as const;

export function RentalFilters({ zones, total, basePath = "/alquileres" }: { zones: RentalZone[]; total: number; basePath?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (p: Record<string, string>) => Object.entries(p).every(([k, v]) => params.get(k) === v);
  const toggleLink = (p: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    const active = isActive(p);
    for (const [k, v] of Object.entries(p)) {
      if (active) next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    const s = next.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };
  const activeCount = [...params.keys()].filter((k) => !["page", "sort"].includes(k)).length;

  const submit = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const next = new URLSearchParams();
    for (const [k, v] of fd.entries()) if (typeof v === "string" && v) next.set(k, v);
    const s = next.toString();
    setOpen(false);
    router.push(`${basePath}${s ? `?${s}` : ""}`);
  };

  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
        <button type="button" onClick={() => setOpen(true)} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium", activeCount ? "border-sea bg-sea/10 text-sea" : "border-border bg-card")}>
          <SlidersHorizontal className="size-4" aria-hidden /> Filtros{activeCount ? ` (${activeCount})` : ""}
        </button>
        {QUICK.map((q) => (
          <Link key={q.label} href={toggleLink(q.params)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition", isActive(q.params) ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
            {q.label}
          </Link>
        ))}
        {activeCount ? <Link href={basePath} className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:underline"><X className="size-3.5" aria-hidden /> Limpiar</Link> : null}
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} anuncio{total === 1 ? "" : "s"}</span>
        <label className="inline-flex items-center gap-2">
          Ordenar
          <select
            value={params.get("sort") ?? "recent"}
            onChange={(e) => {
              const next = new URLSearchParams(params.toString());
              next.set("sort", e.target.value);
              router.push(`${pathname}?${next.toString()}`);
            }}
            className="h-8 rounded-full border border-border bg-card px-2 text-xs"
          >
            <option value="recent">Más recientes</option>
            <option value="price_asc">Precio: menor a mayor</option>
            <option value="price_desc">Precio: mayor a menor</option>
          </select>
        </label>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label="Filtros de alquiler" onClick={() => setOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              submit(e.currentTarget);
            }}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-background p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Filtros</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"><X className="size-4" aria-hidden /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">Precio mín. (€)<input type="number" name="min_price" min={0} defaultValue={params.get("min_price") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" /></label>
              <label className="text-sm">Precio máx. (€)<input type="number" name="max_price" min={0} defaultValue={params.get("max_price") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" /></label>
              <label className="text-sm">Habitaciones (mín.)<input type="number" name="bedrooms" min={0} max={10} defaultValue={params.get("bedrooms") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" /></label>
              <label className="text-sm">Baños (mín.)<input type="number" name="bathrooms" min={0} max={10} defaultValue={params.get("bathrooms") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" /></label>
              <label className="text-sm">Tipo de inmueble
                <select name="property_type" defaultValue={params.get("property_type") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3">
                  <option value="">Todos</option>
                  {Object.entries(PROPERTY_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="text-sm">Tipo de alquiler
                <select name="rental_type" defaultValue={params.get("rental_type") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3">
                  <option value="">Todos</option>
                  {Object.entries(RENTAL_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="col-span-2 text-sm">Zona
                <select name="zone" defaultValue={params.get("zone") ?? ""} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3">
                  <option value="">Todas</option>
                  {zones.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium">Características</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {FLAGS.map(([k, label]) => (
                  <label key={k} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-checked:border-sea has-checked:bg-sea/10">
                    <input type="checkbox" name={k} value="1" defaultChecked={params.get(k) === "1"} className="accent-sea" /> {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <input type="hidden" name="sort" value={params.get("sort") ?? "recent"} />
            <div className="mt-5 flex gap-2">
              <Link href={basePath} onClick={() => setOpen(false)} className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-border text-sm font-semibold">Limpiar</Link>
              <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">Aplicar</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
