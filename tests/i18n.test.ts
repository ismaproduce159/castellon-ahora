import { describe, expect, it } from "vitest";
import { localeAlternates, localizePath, splitLocalePrefix } from "@/i18n/routing";

describe("rutas localizadas", () => {
  it("separa el prefijo de idioma", () => {
    expect(splitLocalePrefix("/va/eventos")).toEqual({ locale: "va", path: "/eventos" });
    expect(splitLocalePrefix("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocalePrefix("/eventos")).toEqual({ locale: "es", path: "/eventos" });
    expect(splitLocalePrefix("/valencia")).toEqual({ locale: "es", path: "/valencia" });
  });
  it("localiza rutas y genera hreflang", () => {
    expect(localizePath("/eventos", "va")).toBe("/va/eventos");
    expect(localizePath("/en/eventos", "es")).toBe("/eventos");
    expect(localizePath("/", "en")).toBe("/en");
    expect(localeAlternates("/playas", "https://x.es")).toEqual({ es: "https://x.es/playas", "ca-ES-valencia": "https://x.es/va/playas", en: "https://x.es/en/playas", "x-default": "https://x.es/playas" });
  });
});

describe("Mensajes de error de acceso", () => {
  it("traduce el límite de correos de Supabase", async () => {
    const { describeAuthError } = await import("@/components/account/magic-link-login");
    expect(describeAuthError("email rate limit exceeded")).toMatch(/límite de correos/);
    expect(describeAuthError("Signups not allowed for otp")).toMatch(/no tiene acceso/);
    expect(describeAuthError("algo raro")).toMatch(/algo raro/);
  });
});
