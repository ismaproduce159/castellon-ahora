"use client";
import Script from "next/script";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Widget de Cloudflare Turnstile. Solo se renderiza si hay NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 * añade el campo oculto `cf-turnstile-response` al formulario que lo contiene.
 */
export function Captcha({ className }: { className?: string }) {
  if (!SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
      <div className={`cf-turnstile ${className ?? ""}`} data-sitekey={SITE_KEY} data-size="flexible" data-language="es" />
    </>
  );
}

/** Lee el token del widget desde un FormData (o null si no hay captcha). */
export function captchaToken(fd: FormData): string | null {
  const v = fd.get("cf-turnstile-response");
  return typeof v === "string" && v ? v : null;
}
