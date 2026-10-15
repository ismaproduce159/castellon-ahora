import { describe, expect, it } from "vitest";
import { htmlToText, humanizeTitle, normalizeForSearch, normalizePhone, slugify, truncate } from "@/lib/text";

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
  it("convierte títulos en mayúsculas a formato legible sin tocar los mixtos", () => {
    expect(humanizeTitle("XII MARCHA CONTRA EL CÁNCER DE MAMA")).toBe("XII Marcha contra el Cáncer de Mama");
    expect(humanizeTitle("DIA MUNDIAL DEL PAN")).toBe("Dia Mundial del Pan");
    expect(humanizeTitle("SEMANA INTERCULTURAL UCRAÏNAFEST")).toBe("Semana Intercultural Ucraïnafest");
    expect(humanizeTitle("VISITA GUIADA: EL CAMPANARIO DE LA VILLA")).toBe("Visita Guiada: El Campanario de la Villa");
    expect(humanizeTitle("CONCIERTO DE LA UJI - DJ SESSION 2026")).toBe("Concierto de la UJI - DJ Session 2026");
    expect(humanizeTitle("Antonio Carmona en el Ribalta")).toBe("Antonio Carmona en el Ribalta");
    expect(humanizeTitle("  UJI  ")).toBe("UJI");
    expect(humanizeTitle(null)).toBe("");
  });
});
