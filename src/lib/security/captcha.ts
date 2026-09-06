import "server-only";
import { logger } from "@/lib/logger";

/**
 * Captcha opcional para formularios públicos (Cloudflare Turnstile).
 * Se activa solo si existen TURNSTILE_SECRET_KEY (servidor) y NEXT_PUBLIC_TURNSTILE_SITE_KEY (cliente).
 * Sin configurar, los formularios siguen protegidos por honeypot + rate limit.
 */
export function isCaptchaEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function verifyCaptcha(token: unknown, remoteIp?: string | null): Promise<{ ok: boolean; error?: string }> {
  if (!isCaptchaEnabled()) return { ok: true };
  if (typeof token !== "string" || !token) return { ok: false, error: "Completa la verificación anti-spam" };
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token, ...(remoteIp ? { remoteip: remoteIp } : {}) });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success: boolean; "error-codes"?: string[] };
    if (!data.success) {
      logger.warn("captcha.failed", { codes: data["error-codes"] });
      return { ok: false, error: "Verificación anti-spam no superada" };
    }
    return { ok: true };
  } catch (err) {
    logger.error("captcha.error", { error: String(err) });
    return { ok: false, error: "No se pudo verificar el captcha" };
  }
}
