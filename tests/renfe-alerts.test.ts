import { describe, expect, it } from "vitest";
import { isRelevantRenfeRoute } from "@/lib/sources/gtfs-renfe";

describe("Renfe GTFS", () => {
  it("selecciona la C6 y rutas con estaciones de la provincia", () => {
    expect(isRelevantRenfeRoute({ route_id: "40T0013C6", agency_id: "1071VC", route_short_name: "C6", route_long_name: "Valencia Nord -Castello de la Plana", route_type: 2 })).toBe(true);
    expect(isRelevantRenfeRoute({ route_id: "x", agency_id: "a", route_short_name: "R1", route_long_name: "Vinaròs - Castelló", route_type: 2 })).toBe(true);
    expect(isRelevantRenfeRoute({ route_id: "40T0001C1", agency_id: "1071VC", route_short_name: "C1", route_long_name: "Valencia Nord -Platja i Grau de Gandia", route_type: 2 })).toBe(false);
    // La C6 de Asturias comparte nombre corto con la C6 valenciana y no debe entrar
    expect(isRelevantRenfeRoute({ route_id: "20T0006C6", agency_id: "1071AS", route_short_name: "C6", route_long_name: "Oviedo -L'infiestu Apd", route_type: 2 })).toBe(false);
  });
});
