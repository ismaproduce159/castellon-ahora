import { describe, expect, it } from "vitest";
import { utmToLatLng } from "@/lib/geo-utm";
import { buildAddressBundle, CatastroGmlParser, normalizeStreetName } from "@/lib/sources/catastro-addresses";
import { parseAddressQuery } from "@/lib/data/addresses";

describe("direcciones del Catastro", () => {
  it("convierte UTM 30N (ETRS89) a latitud/longitud", () => {
    // Calle Mayor 1 de Castelló según el GML del Catastro
    const p = utmToLatLng(751876.2155, 4430136.1565);
    expect(p.latitude).toBeGreaterThan(39.97);
    expect(p.latitude).toBeLessThan(40.0);
    expect(p.longitude).toBeGreaterThan(-0.06);
    expect(p.longitude).toBeLessThan(-0.03);
    // Referencia conocida: 500000 E en el meridiano central del huso 30 es -3° de longitud
    expect(Math.abs(utmToLatLng(500000, 4430000).longitude + 3)).toBeLessThan(1e-6);
  });
  it("expande el tipo de vía y genera variantes de búsqueda", () => {
    const s = normalizeStreetName(" CL MAYOR");
    expect(s.name).toBe("Calle Mayor");
    expect(s.search).toContain("carrer mayor");
    expect(normalizeStreetName(" PZ MAYOR").name).toBe("Plaza Mayor");
    expect(normalizeStreetName(" AV DEL MAR").name).toBe("Avenida del Mar");
  });
  it("parsea bloques GML por trozos y construye calles con centroide", () => {
    const gml = `<AD:ThoroughfareName gml:id="ES.SDGC.TN.12.900.1"><GN:text> CL MAYOR</GN:text></AD:ThoroughfareName>
<AD:PostalDescriptor gml:id="ES.SDGC.PD.12.900.12001"><AD:postCode>12001</AD:postCode></AD:PostalDescriptor>
<AD:Address gml:id="a"><base:localId>12.900.1.1.X</base:localId><gml:pos>751876.2155 4430136.1565</gml:pos><AD:designator>1</AD:designator><AD:component xlink:href="#ES.SDGC.PD.12.900.12001" /><AD:component xlink:href="#ES.SDGC.TN.12.900.1" /></AD:Address>
<AD:Address gml:id="b"><base:localId>12.900.1.3.Y</base:localId><gml:pos>751880.0 4430140.0</gml:pos><AD:designator>3</AD:designator><AD:component xlink:href="#ES.SDGC.TN.12.900.1" /></AD:Address>`;
    const parser = new CatastroGmlParser();
    for (let i = 0; i < gml.length; i += 37) parser.push(gml.slice(i, i + 37));
    const bundle = buildAddressBundle(parser.end());
    expect(bundle.addresses).toHaveLength(2);
    expect(bundle.addresses[0]).toMatchObject({ street: "Calle Mayor", number: "1", postcode: "12001" });
    expect(bundle.addresses[1].postcode).toBeNull();
    expect(bundle.streets).toHaveLength(1);
    expect(bundle.streets[0]).toMatchObject({ name: "Calle Mayor", addresses: 2, postcodes: ["12001"] });
  });
  it("separa calle y número de lo que escribe el usuario", () => {
    expect(parseAddressQuery("Carrer Major 12")).toEqual({ street: "carrer major", number: "12" });
    expect(parseAddressQuery("mayor, 12 bis")).toEqual({ street: "mayor", number: "12" });
    expect(parseAddressQuery("av del mar 5B")).toEqual({ street: "av del mar", number: "5B" });
    expect(parseAddressQuery("plaza mayor")).toEqual({ street: "plaza mayor", number: null });
  });
});
