import { describe, expect, it } from "vitest";
import { classifyUrl, nativePlatformFromUserAgent } from "@/lib/native";

describe("app nativa", () => {
  const origin = "https://castellon-ahora.vercel.app";
  it("decide dónde abrir cada enlace", () => {
    expect(classifyUrl("/eventos", origin)).toBe("inside");
    expect(classifyUrl(`${origin}/transporte?q=x`, origin)).toBe("inside");
    expect(classifyUrl("https://wa.me/?text=hola", origin)).toBe("system");
    expect(classifyUrl("https://www.google.com/maps/dir/?api=1&destination=39.98,-0.03", origin)).toBe("system");
    expect(classifyUrl("https://castellonturismo.org/agenda/x/", origin)).toBe("browser");
    expect(classifyUrl("tel:+34964000000", origin)).toBe("scheme");
    expect(classifyUrl("mailto:hola@example.com", origin)).toBe("scheme");
  });
  it("detecta la app por el User-Agent", () => {
    expect(nativePlatformFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 CastellonAhoraApp")).toBe("ios");
    expect(nativePlatformFromUserAgent("Mozilla/5.0 (Linux; Android 16; Pixel 8) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 CastellonAhoraApp")).toBe("android");
    expect(nativePlatformFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1")).toBe("web");
    expect(nativePlatformFromUserAgent(null)).toBe("web");
  });
});
