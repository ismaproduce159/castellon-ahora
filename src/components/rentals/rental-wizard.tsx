"use client";
import Link from "next/link";
import { Check, CaretLeft as ChevronLeft, CaretRight as ChevronRight, ImageSquare as ImagePlus, CircleNotch as Loader2, Trash as Trash2 } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Captcha } from "@/components/common/captcha";
import { LIMITS } from "@/lib/config";
import { PROPERTY_TYPE_LABELS, RENTAL_TYPE_LABELS, type RentalZone } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const STEPS = ["Tipo", "Ubicación", "Características", "Precio", "Fotos", "Contacto", "Vista previa", "Enviar"];

type Form = Record<string, string | boolean | number | null>;

const FEATURES = [["elevator", "Ascensor"], ["furnished", "Amueblado"], ["pets_allowed", "Admite mascotas"], ["air_conditioning", "Aire acondicionado"], ["heating", "Calefacción"], ["terrace", "Terraza"], ["balcony", "Balcón"], ["parking", "Parking"], ["pool", "Piscina"], ["accessible", "Accesible"]] as const;

export function RentalWizard({ zones }: { zones: RentalZone[] }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({ property_type: "PISO", rental_type: "LONG_TERM", owner_type: "PRIVATE_OWNER", location_precision: "APPROXIMATE", zone_slug: zones[0]?.slug ?? "centro", bedrooms: 2, bathrooms: 1 });
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [captchaTokenValue, setCaptchaTokenValue] = useState<string | null>(null);
  const [result, setResult] = useState<{ slug: string; uploaded: number; flags: string[] } | null>(null);
  const set = (k: string, v: Form[string]) => setForm((f) => ({ ...f, [k]: v }));
  const previews = useMemo(() => files.map((f) => ({ file: f, url: URL.createObjectURL(f) })), [files]);

  const validateStep = (): string | null => {
    if (step === 1 && !form.zone_slug) return "Selecciona una zona";
    if (step === 3 && !(Number(form.price) > 0)) return "Indica un precio válido";
    if (step === 5) {
      if (!form.contact_name || String(form.contact_name).length < 2) return "Indica un nombre de contacto";
      if (!form.contact_phone && !form.contact_email) return "Indica teléfono o email";
      if (!form.title || String(form.title).length < 8) return "El título debe tener al menos 8 caracteres";
      if (!form.description || String(form.description).length < 30) return "La descripción debe tener al menos 30 caracteres";
    }
    if (step === 7 && form.accept_terms !== true) return "Debes aceptar los términos de publicación";
    return null;
  };

  const next = () => {
    const e = validateStep();
    setError(e);
    if (!e) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = async () => {
    const e = validateStep();
    setError(e);
    if (e) return;
    setStatus("sending");
    try {
      const zone = zones.find((z) => z.slug === form.zone_slug);
      const payload = {
        ...form,
        price: Number(form.price),
        deposit: form.deposit ? Number(form.deposit) : null,
        bedrooms: form.bedrooms !== null && form.bedrooms !== "" ? Number(form.bedrooms) : null,
        bathrooms: form.bathrooms !== null && form.bathrooms !== "" ? Number(form.bathrooms) : null,
        area_m2: form.area_m2 ? Number(form.area_m2) : null,
        floor: form.floor || null,
        address_public: form.address_public || null,
        postal_code: form.postal_code || null,
        latitude: form.latitude ? Number(form.latitude) : zone?.latitude ?? null,
        longitude: form.longitude ? Number(form.longitude) : zone?.longitude ?? null,
        available_from: form.available_from || null,
        minimum_stay: form.minimum_stay || null,
        contact_phone: form.contact_phone || null,
        contact_email: form.contact_email || null,
        whatsapp: form.whatsapp || null,
        agency_name: form.agency_name || null,
        accept_terms: true,
        website: "",
        captcha_token: captchaTokenValue,
      };
      const res = await fetch("/api/rentals/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = (await res.json()) as { id?: string; slug?: string; flags?: string[]; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error ?? "No se pudo enviar el anuncio");
      let uploaded = 0;
      for (const [i, file] of files.slice(0, LIMITS.rentalImagesMax).entries()) {
        const fd = new FormData();
        fd.set("listing_id", data.id);
        fd.set("position", String(i));
        fd.set("cover", String(i === 0));
        fd.set("file", file);
        const up = await fetch("/api/rentals/images", { method: "POST", body: fd });
        if (up.ok) uploaded++;
      }
      setResult({ slug: data.slug!, uploaded, flags: data.flags ?? [] });
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setStatus("error");
    }
  };

  const input = "mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm";

  if (status === "done" && result) {
    return (
      <div className="rounded-3xl bg-card p-6 text-center ring-1 ring-foreground/[0.07] shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-pine/15 text-pine"><Check className="size-7" aria-hidden /></div>
        <h2 className="mt-3 text-2xl font-semibold">¡Anuncio enviado a revisión!</h2>
        <p className="mt-2 text-muted-foreground">Lo revisaremos antes de publicarlo (normalmente en menos de 24 h). {result.uploaded} foto(s) subidas.</p>
        {result.flags.length ? <p className="mt-2 text-xs text-muted-foreground">Comprobaciones automáticas: {result.flags.join(", ")}. El equipo lo tendrá en cuenta al revisar.</p> : null}
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/alquileres" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Ver alquileres</Link>
          <Link href="/publicar-alquiler" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Publicar otro</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/[0.07] shadow-sm sm:p-6">
      <ol className="mb-5 flex gap-1" aria-label="Progreso">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={cn("h-1.5 rounded-full", i <= step ? "bg-sea" : "bg-muted")} />
            <span className={cn("mt-1 hidden text-[10px] sm:block", i === step ? "font-semibold text-foreground" : "text-muted-foreground")}>{s}</span>
          </li>
        ))}
      </ol>
      <h2 className="text-lg font-semibold">Paso {step + 1}: {STEPS[step]}</h2>

      <div className="mt-4 space-y-3">
        {step === 0 ? (
          <>
            <label className="block text-sm">Tipo de inmueble
              <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(PROPERTY_TYPE_LABELS).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => set("property_type", k)} className={cn("rounded-xl border px-3 py-2 text-sm", form.property_type === k ? "border-sea bg-sea/10 font-semibold text-sea" : "border-border hover:bg-muted")}>{v}</button>
                ))}
              </div>
            </label>
            <label className="block text-sm">Tipo de alquiler
              <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(RENTAL_TYPE_LABELS).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => set("rental_type", k)} className={cn("rounded-xl border px-3 py-2 text-sm", form.rental_type === k ? "border-sea bg-sea/10 font-semibold text-sea" : "border-border hover:bg-muted")}>{v}</button>
                ))}
              </div>
            </label>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <label className="block text-sm">Zona
              <select value={String(form.zone_slug ?? "")} onChange={(e) => set("zone_slug", e.target.value)} className={input}>
                {zones.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">Calle (opcional, pública)<input value={String(form.address_public ?? "")} onChange={(e) => set("address_public", e.target.value)} placeholder="Ej. Av. del Mar" className={input} /></label>
              <label className="block text-sm">Código postal<input value={String(form.postal_code ?? "")} onChange={(e) => set("postal_code", e.target.value)} placeholder="12001" className={input} /></label>
            </div>
            <label className="block text-sm">Privacidad de la ubicación
              <select value={String(form.location_precision)} onChange={(e) => set("location_precision", e.target.value)} className={input}>
                <option value="APPROXIMATE">Aproximada (recomendado)</option>
                <option value="DISTRICT_ONLY">Solo la zona</option>
                <option value="EXACT">Exacta</option>
              </select>
            </label>
            <p className="text-xs text-muted-foreground">Por defecto mostramos una ubicación aproximada (~250 m). Si no indicas coordenadas, usamos el centro de la zona.</p>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block text-sm">Habitaciones<input type="number" min={0} max={20} value={String(form.bedrooms ?? "")} onChange={(e) => set("bedrooms", e.target.value)} className={input} /></label>
              <label className="block text-sm">Baños<input type="number" min={0} max={20} value={String(form.bathrooms ?? "")} onChange={(e) => set("bathrooms", e.target.value)} className={input} /></label>
              <label className="block text-sm">m²<input type="number" min={5} max={5000} value={String(form.area_m2 ?? "")} onChange={(e) => set("area_m2", e.target.value)} className={input} /></label>
              <label className="block text-sm">Planta<input value={String(form.floor ?? "")} onChange={(e) => set("floor", e.target.value)} placeholder="3º" className={input} /></label>
            </div>
            <div className="flex flex-wrap gap-2">
              {FEATURES.map(([k, label]) => (
                <button key={k} type="button" aria-pressed={form[k] === true} onClick={() => set(k, !form[k])} className={cn("rounded-full border px-3 py-1.5 text-sm", form[k] ? "border-sea bg-sea/10 font-semibold text-sea" : "border-border hover:bg-muted")}>{label}</button>
              ))}
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">Precio mensual (€) *<input type="number" min={1} max={100000} value={String(form.price ?? "")} onChange={(e) => set("price", e.target.value)} className={input} /></label>
            <label className="block text-sm">Fianza (€)<input type="number" min={0} value={String(form.deposit ?? "")} onChange={(e) => set("deposit", e.target.value)} className={input} /></label>
            <label className="block text-sm">Disponible desde<input type="date" value={String(form.available_from ?? "")} onChange={(e) => set("available_from", e.target.value)} className={input} /></label>
            <label className="block text-sm">Estancia mínima<input value={String(form.minimum_stay ?? "")} onChange={(e) => set("minimum_stay", e.target.value)} placeholder="Ej. 12 meses / 1 semana" className={input} /></label>
          </div>
        ) : null}

        {step === 4 ? (
          <>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-6 text-center hover:bg-muted/50">
              <ImagePlus className="size-8 text-muted-foreground" aria-hidden />
              <span className="mt-2 text-sm font-medium">Añadir fotos (máx. {LIMITS.rentalImagesMax})</span>
              <span className="text-xs text-muted-foreground">JPG, PNG o WebP. Se comprimen automáticamente y se elimina la localización GPS.</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files ?? [])].slice(0, LIMITS.rentalImagesMax))} />
            </label>
            {previews.length ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {previews.map((p, i) => (
                  <li key={p.url} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className="h-full w-full object-cover" />
                    {i === 0 ? <span className="absolute bottom-1 left-1 rounded bg-background/90 px-1.5 text-[10px] font-semibold">Portada</span> : null}
                    <button type="button" aria-label="Quitar" onClick={() => setFiles((f) => f.filter((_, j) => j !== i))} className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-full bg-background/90"><Trash2 className="size-3" aria-hidden /></button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-3">
            <label className="block text-sm">Título del anuncio *<input value={String(form.title ?? "")} onChange={(e) => set("title", e.target.value)} maxLength={140} placeholder="Ej. Piso luminoso de 2 habitaciones junto al Parque Ribalta" className={input} /></label>
            <label className="block text-sm">Descripción *<textarea value={String(form.description ?? "")} onChange={(e) => set("description", e.target.value)} rows={5} maxLength={5000} className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">Anunciante
                <select value={String(form.owner_type)} onChange={(e) => set("owner_type", e.target.value)} className={input}>
                  <option value="PRIVATE_OWNER">Particular</option>
                  <option value="AGENCY">Inmobiliaria</option>
                  <option value="BUSINESS">Empresa</option>
                </select>
              </label>
              {form.owner_type === "AGENCY" ? <label className="block text-sm">Nombre de la inmobiliaria<input value={String(form.agency_name ?? "")} onChange={(e) => set("agency_name", e.target.value)} className={input} /></label> : null}
              <label className="block text-sm">Nombre de contacto *<input value={String(form.contact_name ?? "")} onChange={(e) => set("contact_name", e.target.value)} className={input} /></label>
              <label className="block text-sm">Teléfono<input type="tel" value={String(form.contact_phone ?? "")} onChange={(e) => set("contact_phone", e.target.value)} className={input} /></label>
              <label className="block text-sm">WhatsApp<input type="tel" value={String(form.whatsapp ?? "")} onChange={(e) => set("whatsapp", e.target.value)} className={input} /></label>
              <label className="block text-sm">Email<input type="email" value={String(form.contact_email ?? "")} onChange={(e) => set("contact_email", e.target.value)} className={input} /></label>
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="rounded-2xl bg-muted/50 p-4 text-sm">
            <p className="text-xs font-semibold text-sea">{PROPERTY_TYPE_LABELS[String(form.property_type) as keyof typeof PROPERTY_TYPE_LABELS]} · {RENTAL_TYPE_LABELS[String(form.rental_type) as keyof typeof RENTAL_TYPE_LABELS]}</p>
            <p className="mt-1 text-xl font-semibold">{String(form.title ?? "")}</p>
            <p className="text-2xl font-bold">{form.price ? `${Number(form.price).toLocaleString("es-ES")} €/mes` : "—"}</p>
            <p className="mt-2 text-muted-foreground">{zones.find((z) => z.slug === form.zone_slug)?.name} · {String(form.bedrooms ?? "-")} hab · {String(form.bathrooms ?? "-")} baños · {String(form.area_m2 ?? "-")} m²</p>
            <p className="mt-2 whitespace-pre-line">{String(form.description ?? "")}</p>
            <p className="mt-2 text-xs text-muted-foreground">{files.length} foto(s) · Contacto: {String(form.contact_name ?? "")}</p>
          </div>
        ) : null}

        {step === 7 ? (
          <div className="space-y-3 text-sm">
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={form.accept_terms === true} onChange={(e) => set("accept_terms", e.target.checked)} className="mt-1 accent-sea" />
              <span>Acepto los <Link href="/terminos#alquileres" className="underline" target="_blank">términos de publicación</Link>, la <Link href="/terminos#antifraude" className="underline" target="_blank">política antifraude</Link> y la <Link href="/privacidad" className="underline" target="_blank">política de privacidad</Link>. Declaro que la información es veraz y que estoy autorizado a anunciar este inmueble.</span>
            </label>
            <p className="text-xs text-muted-foreground">El anuncio se revisará antes de publicarse. No se publica automáticamente.</p>
            <form onChange={(e) => setCaptchaTokenValue(String(new FormData(e.currentTarget).get("cf-turnstile-response") ?? "") || null)}><Captcha /></form>
          </div>
        ) : null}
      </div>

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      <div className="mt-5 flex justify-between gap-2">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || status === "sending"} className="inline-flex h-11 items-center gap-1 rounded-full border border-border px-4 text-sm font-semibold disabled:opacity-40"><ChevronLeft className="size-4" aria-hidden /> Atrás</button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={next} className="inline-flex h-11 items-center gap-1 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Siguiente <ChevronRight className="size-4" aria-hidden /></button>
        ) : (
          <button type="button" onClick={submit} disabled={status === "sending"} className="inline-flex h-11 items-center gap-2 rounded-full gradient-sun px-5 text-sm font-semibold text-white disabled:opacity-60">{status === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />} Enviar para revisión</button>
        )}
      </div>
    </div>
  );
}
