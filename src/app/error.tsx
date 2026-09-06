"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("page.error", error);
  }, [error]);
  return (
    <div className="container-app max-w-xl py-16 text-center">
      <p className="text-xs font-semibold tracking-widest text-coral uppercase">Algo ha fallado</p>
      <h1 className="mt-2 text-2xl font-semibold">No hemos podido cargar esta página</h1>
      <p className="mt-2 text-muted-foreground">Puede ser un problema temporal con una fuente de datos externa. Nunca mostramos datos inventados: inténtalo de nuevo en unos segundos.</p>
      {error.digest ? <p className="mt-1 text-xs text-muted-foreground">Ref: {error.digest}</p> : null}
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" onClick={reset} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Reintentar</button>
        <Link href="/" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Ir al inicio</Link>
      </div>
    </div>
  );
}
