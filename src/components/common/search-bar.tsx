"use client";
import { Bus, CalendarBlank, Key, MagnifyingGlass, MapPin, Newspaper, NavigationArrow, Tag, Umbrella } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface AddressSuggestion { type: "address" | "street"; id: string; label: string; sublabel: string | null; latitude: number; longitude: number }
interface ResultSuggestion { type: string; id: string; title: string; subtitle: string | null; href: string }
interface Suggestions { addresses: AddressSuggestion[]; results: ResultSuggestion[] }

type Item = { key: string; href: string; label: string; sublabel: string | null; icon: React.ReactNode; group: string };

const RESULT_ICON: Record<string, React.ReactNode> = {
  event: <CalendarBlank size={18} weight="duotone" />,
  place: <MapPin size={18} weight="duotone" />,
  rental: <Key size={18} weight="duotone" />,
  promotion: <Tag size={18} weight="duotone" />,
  news: <Newspaper size={18} weight="duotone" />,
  beach: <Umbrella size={18} weight="duotone" />,
  stop: <Bus size={18} weight="duotone" />,
};
const RESULT_GROUP: Record<string, string> = { event: "Eventos", place: "Lugares", rental: "Alquileres", promotion: "Promociones", news: "Noticias", beach: "Playas", stop: "Paradas" };

/** Destino al elegir una dirección: qué hay cerca (paradas con salidas, sitios, eventos, promociones). */
export function addressHref(a: AddressSuggestion, basePath = "/cerca") {
  const p = new URLSearchParams({ lat: a.latitude.toFixed(6), lng: a.longitude.toFixed(6), q: a.label });
  return `${basePath}?${p.toString()}`;
}

/**
 * Buscador con autocompletado (combobox accesible): direcciones oficiales del Catastro, paradas,
 * lugares, eventos… Sin JavaScript sigue funcionando como formulario hacia /buscar.
 */
export function SearchBar({ placeholder = "¿Qué buscas en Castellón?", defaultValue = "", className, autoFocus = false, size = "lg", addressBasePath = "/cerca", submitPath = "/buscar", ...rest }: { placeholder?: string; defaultValue?: string; className?: string; autoFocus?: boolean; size?: "sm" | "md" | "lg"; addressBasePath?: string; submitPath?: string; "aria-hidden"?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const listId = useId();
  const abortRef = useRef<AbortController | null>(null);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const data = (await res.json()) as Suggestions;
        const next: Item[] = [
          ...data.addresses.map((a) => ({ key: `addr:${a.id}`, href: addressHref(a, addressBasePath), label: a.label, sublabel: a.sublabel, icon: <NavigationArrow size={18} weight="duotone" />, group: a.type === "address" ? "Direcciones" : "Calles" })),
          ...data.results.map((r) => ({ key: `${r.type}:${r.id}`, href: r.href, label: r.title, sublabel: r.subtitle, icon: RESULT_ICON[r.type] ?? <MagnifyingGlass size={18} />, group: RESULT_GROUP[r.type] ?? "Resultados" })),
        ];
        setItems(next.slice(0, 10));
        setActive(-1);
        setOpen(true);
      } catch {
        /* petición cancelada o sin red */
      } finally {
        setLoading(false);
      }
    }, 160);
    return () => clearTimeout(t);
  }, [q, addressBasePath]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const go = (item: Item) => {
    setOpen(false);
    router.push(item.href);
  };
  const submit = () => {
    const query = q.trim();
    if (active >= 0 && visible[active]) return go(visible[active]);
    if (query.length >= 2) {
      setOpen(false);
      router.push(`${submitPath}?q=${encodeURIComponent(query)}`);
    }
  };

  const visible = q.trim().length >= 2 ? items : [];
  const rows = visible.map((it, i) => ({ ...it, header: i === 0 || visible[i - 1].group !== it.group ? it.group : null }));
  return (
    <form
      ref={boxRef}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn("relative flex w-full items-center", className)}
      {...rest}
    >
      <MagnifyingGlass className={cn("pointer-events-none absolute text-muted-foreground", size === "lg" ? "left-4 size-5" : size === "md" ? "left-4 size-4" : "left-3 size-4")} aria-hidden />
      <input
        type="search"
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => items.length && setOpen(true)}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
          } else if (e.key === "Escape") setOpen(false);
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label="Buscar"
        role="combobox"
        aria-expanded={open && items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          "w-full rounded-full border border-border bg-card text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus:border-sea focus:ring-3 focus:ring-sea/20",
          size === "lg" ? "h-13 pr-24 pl-12 text-base" : size === "md" ? "h-10 pr-20 pl-10 text-sm" : "h-10 rounded-full bg-muted/70 pr-3 pl-9 text-sm shadow-none",
        )}
      />
      {size === "sm" ? (
        <button type="submit" className="sr-only">
          Buscar
        </button>
      ) : (
        <button type="submit" className={cn("absolute right-1.5 rounded-full bg-primary px-4 font-medium text-primary-foreground transition hover:bg-primary/90", size === "lg" ? "h-10 text-sm" : "h-7 text-xs")}>
          Buscar
        </button>
      )}
      {open && rows.length ? (
        <ul id={listId} role="listbox" className="absolute top-full left-0 right-0 z-50 mt-1.5 max-h-[60vh] overflow-y-auto rounded-2xl border border-border bg-card p-1 text-left text-foreground shadow-xl">
          {rows.map((it, i) => {
            return (
              <li key={it.key} role="presentation">
                {it.header ? <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">{it.header}</p> : null}
                <button
                  type="button"
                  role="option"
                  id={`${listId}-${i}`}
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(it)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm", i === active ? "bg-muted" : "hover:bg-muted/60")}
                >
                  <span className="text-sea">{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{it.label}</span>
                    {it.sublabel ? <span className="block truncate text-xs text-muted-foreground">{it.sublabel}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
          <li role="presentation" className="px-3 py-1.5 text-[11px] text-muted-foreground">
            {loading ? "Buscando…" : "Intro para buscar todo · Direcciones: © D. G. del Catastro"}
          </li>
        </ul>
      ) : null}
    </form>
  );
}
