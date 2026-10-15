import { describe, expect, it } from "vitest";
import { demoDataVisible, withoutHiddenDemo } from "@/lib/data/demo";

describe("datos demo", () => {
  const items = [{ id: "a", is_demo: true }, { id: "b", is_demo: false }, { id: "c" }];
  it("se ocultan en producción y se ven en desarrollo", () => {
    expect(demoDataVisible({ NODE_ENV: "production" })).toBe(false);
    expect(demoDataVisible({ NODE_ENV: "development" })).toBe(true);
    expect(demoDataVisible({ NODE_ENV: "test" })).toBe(true);
  });
  it("SHOW_DEMO_DATA fuerza el comportamiento", () => {
    expect(demoDataVisible({ NODE_ENV: "production", SHOW_DEMO_DATA: "1" })).toBe(true);
    expect(demoDataVisible({ NODE_ENV: "development", SHOW_DEMO_DATA: "0" })).toBe(false);
  });
  it("filtra solo las filas is_demo cuando no son visibles", () => {
    expect(withoutHiddenDemo(items, { NODE_ENV: "production" }).map((i) => i.id)).toEqual(["b", "c"]);
    expect(withoutHiddenDemo(items, { NODE_ENV: "development" })).toHaveLength(3);
  });
});
