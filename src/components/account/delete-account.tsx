"use client";
import { Trash, Warning } from "@phosphor-icons/react";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteMyAccount } from "@/app/cuenta/actions";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={disabled || pending} className="btn btn-sm bg-destructive text-white hover:brightness-110">
      <Trash size={16} aria-hidden /> {pending ? "Eliminando…" : "Eliminar mi cuenta definitivamente"}
    </button>
  );
}

/** Eliminación de cuenta en dos pasos (abrir + escribir ELIMINAR), sin tener que escribir a soporte. */
export function DeleteAccount({ error }: { error?: string }) {
  const [open, setOpen] = useState(Boolean(error));
  const [value, setValue] = useState("");
  return (
    <section id="eliminar-cuenta" className="mt-2 rounded-xl border border-destructive/30 p-3">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline">
          <Trash size={16} aria-hidden /> Eliminar mi cuenta
        </button>
      ) : (
        <form action={deleteMyAccount} className="space-y-3 text-sm">
          <p className="flex gap-2 font-semibold text-destructive"><Warning size={18} weight="fill" aria-hidden className="mt-0.5 shrink-0" /> Esta acción no se puede deshacer</p>
          <p className="text-muted-foreground">Se borrarán tu cuenta, tus anuncios de alquiler con sus fotos y contactos recibidos, tus reclamaciones de negocio y tus avisos. Los favoritos guardados en este dispositivo no se tocan.</p>
          <label className="block">
            Escribe <strong>ELIMINAR</strong> para confirmar
            <input name="confirm" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" autoCapitalize="characters" className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" />
          </label>
          {error === "confirm" ? <p className="text-destructive">Escribe ELIMINAR para confirmar.</p> : null}
          {error === "server" ? <p className="text-destructive">No hemos podido eliminar la cuenta ahora. Inténtalo de nuevo en unos minutos o escríbenos desde Contacto.</p> : null}
          <div className="flex flex-wrap gap-2">
            <SubmitButton disabled={value.trim().toUpperCase() !== "ELIMINAR"} />
            <button type="button" onClick={() => setOpen(false)} className="btn btn-sm btn-secondary">Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}
