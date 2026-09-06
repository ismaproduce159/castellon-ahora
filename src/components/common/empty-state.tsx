import { CloudSlash as CloudOff, MagnifyingGlassMinus as SearchX } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

export function EmptyState({ title = "No hay resultados", description, className, children }: { title?: string; description?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center", className)}>
      <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden />
      <p className="mt-3 font-medium">{title}</p>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

/** Estado para fuentes externas caídas: nunca ocultar el error, nunca inventar datos. */
export function Unavailable({ what = "Información", source, className }: { what?: string; source?: string; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border border-border bg-muted/60 px-4 py-3 text-sm", className)} role="status">
      <CloudOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="font-medium">{what} temporalmente no disponible</p>
        <p className="text-muted-foreground">{source ? `No hemos podido conectar con ${source}. ` : ""}Inténtalo de nuevo en unos minutos.</p>
      </div>
    </div>
  );
}
