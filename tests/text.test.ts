import { describe, expect, it } from "vitest";
import { htmlToText, normalizeForSearch, normalizePhone, slugify, truncate } from "@/lib/text";

describe("texto", () => {
  it("genera slugs sin acentos", () => {
    expect(slugify("Platja del Pinar — Castelló")).toBe("platja-del-pinar-castello");
    expect(slugify("¡Despide el verano!")).toBe("despide-el-verano");
  });
  it("limpia HTML y shortcodes", () => {
    expect(htmlToText("<p>[vc_row]Hola <b>mundo</b> &amp; adi&oacute;s[/vc_row]</p>")).toBe("Hola mundo & adiós");
  });
  it("normaliza teléfonos y búsqueda", () => {
    expect(normalizePhone("964 22 98 13")).toBe("+34964229813");
    expect(normalizePhone("+34 600 000 000")).toBe("+34600000000");
    expect(normalizePhone("123")).toBeNull();
    expect(normalizeForSearch("Grào Cástellón")).toBe("grao castellon");
    expect(truncate("a".repeat(200), 50).length).toBeLessThanOrEqual(51);
  });
});
