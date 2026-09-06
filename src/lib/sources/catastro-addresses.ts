import { fetchBuffer } from "@/lib/http";
import { utmToLatLng } from "@/lib/geo-utm";
import { AddressSchema, type Address, type SourceDefinition, type Street } from "@/lib/schemas";
import { normalizeForSearch } from "@/lib/text";
import { streamZipEntryText } from "./gtfs/parse";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * Direcciones oficiales de Castelló de la Plana: Catastro INSPIRE Addresses (municipio catastral 12900).
 * GML de ~47 MB en ISO-8859-1 con coordenadas EPSG:25830; se lee en streaming y se convierte a WGS84.
 * Uso libre citando a la D. G. del Catastro. Sirve para autocompletar «mi dirección» sin servicios externos.
 */
export const CATASTRO_ADDRESSES_SOURCE: SourceDefinition = {
  id: "catastro_addresses",
  name: "Catastro — Direcciones INSPIRE (Castelló de la Plana)",
  owner: "Dirección General del Catastro (Ministerio de Hacienda)",
  url: "https://www.catastro.hacienda.gob.es/INSPIRE/Addresses/12/ES.SDGC.AD.atom_12.xml",
  kind: "open_data",
  licence: "Uso libre citando a la D. G. del Catastro como autor y propietario",
  attribution: "Direcciones: © Dirección General del Catastro",
  frequency_minutes: 10080,
  restrictions: "Descarga semanal del zip municipal (≈1,2 MB)",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const DEFAULT_CATASTRO_AD_URL = "https://www.catastro.hacienda.gob.es/INSPIRE/Addresses/12/12900-CASTELLO%20DE%20LA%20PLANA/A.ES.SDGC.AD.12900.zip";

/** Abreviaturas de tipo de vía del Catastro → castellano (y variante valenciana para la búsqueda). */
const VIA: Record<string, [string, string]> = {
  CL: ["Calle", "carrer"], AV: ["Avenida", "avinguda"], AVDA: ["Avenida", "avinguda"], PZ: ["Plaza", "plaça placa"], PL: ["Plaza", "plaça placa"], CM: ["Camino", "camí cami"], CR: ["Carretera", "carretera"],
  RD: ["Ronda", "ronda"], PS: ["Paseo", "passeig"], TR: ["Travesía", "travessera"], GV: ["Gran Vía", "gran via"], PJ: ["Pasaje", "passatge"], UR: ["Urbanización", "urbanització"],
  PG: ["Polígono", "polígon"], CJ: ["Callejón", "carreró"], BO: ["Barrio", "barri"], PQ: ["Parque", "parc"], PT: ["Partida", "partida"], PD: ["Partida", "partida"], DS: ["Diseminado", "disseminat"],
  CS: ["Caserío", "caseriu"], GR: ["Grupo", "grup"], CT: ["Cuesta", "costa"], LG: ["Lugar", "lloc"], SD: ["Senda", "senda"], CC: ["Calleja", "carreró"], AL: ["Aldea", "aldea"], AP: ["Apartamentos", "apartaments"],
  BL: ["Bloque", "bloc"], CO: ["Colonia", "colònia"], ED: ["Edificio", "edifici"], EX: ["Extramuros", "extramurs"], PR: ["Prolongación", "prolongació"], MC: ["Mercado", "mercat"], PB: ["Poblado", "poblat"], CH: ["Chalet", "xalet"],
  ES: ["Escalinata", "escalinata"], GL: ["Glorieta", "glorieta"], MN: ["Municipio", "municipi"], PA: ["Paraje", "paratge"], RB: ["Rambla", "rambla"], RC: ["Rincón", "racó"], VI: ["Vía", "via"], ZN: ["Zona", "zona"],
};

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s'(-])([a-záéíóúñü])/g, (m, pre, ch) => pre + ch.toUpperCase()).replace(/\b(De|Del|La|Las|Los|El|Y|I|D')\b/g, (m) => m.toLowerCase());

/** « CL ADZANETA» → { name: "Calle Adzaneta", search: "calle adzaneta carrer adzaneta cl adzaneta" } */
export function normalizeStreetName(raw: string): { name: string; search: string } {
  const text = raw.trim().replace(/\s+/g, " ");
  const m = text.match(/^([A-Z]{2,4})\s+(.+)$/);
  if (m && VIA[m[1]]) {
    const [es, va] = VIA[m[1]];
    const rest = titleCase(m[2]);
    return { name: `${es} ${rest}`, search: normalizeForSearch(`${es} ${rest} ${va} ${rest} ${m[1]} ${rest} ${rest}`) };
  }
  const name = titleCase(text);
  return { name, search: normalizeForSearch(name) };
}

interface RawAddress { id: string; e: number; n: number; number: string; tn: string | null; pd: string | null }
interface Parsed { addresses: RawAddress[]; streets: Map<string, string>; postcodes: Map<string, string> }

const pick = (block: string, re: RegExp) => block.match(re)?.[1]?.trim() ?? null;

/** Parser incremental del GML: extrae bloques completos de Address, ThoroughfareName y PostalDescriptor. */
export class CatastroGmlParser {
  readonly out: Parsed = { addresses: [], streets: new Map(), postcodes: new Map() };
  private buf = "";
  push(chunk: string) {
    this.buf += chunk;
    this.drain();
  }
  end(): Parsed {
    this.drain();
    this.buf = "";
    return this.out;
  }
  private drain() {
    const tags: Array<[string, string, (b: string) => void]> = [
      ["<AD:Address ", "</AD:Address>", (b) => this.address(b)],
      ["<AD:ThoroughfareName ", "</AD:ThoroughfareName>", (b) => this.street(b)],
      ["<AD:PostalDescriptor ", "</AD:PostalDescriptor>", (b) => this.postcode(b)],
    ];
    let progress = true;
    while (progress) {
      progress = false;
      let earliest: { start: number; end: number; handler: (b: string) => void } | null = null;
      for (const [open, close, handler] of tags) {
        const start = this.buf.indexOf(open);
        if (start < 0) continue;
        const end = this.buf.indexOf(close, start);
        if (end < 0) continue;
        if (!earliest || start < earliest.start) earliest = { start, end: end + close.length, handler };
      }
      if (earliest) {
        earliest.handler(this.buf.slice(earliest.start, earliest.end));
        this.buf = this.buf.slice(earliest.end);
        progress = true;
      }
    }
    // Conserva solo la cola que pueda contener el inicio de un bloque incompleto
    const keepFrom = Math.min(...tags.map(([open]) => (this.buf.indexOf(open) >= 0 ? this.buf.indexOf(open) : this.buf.length)));
    if (keepFrom > 0 && keepFrom < this.buf.length) this.buf = this.buf.slice(keepFrom);
    else if (keepFrom >= this.buf.length && this.buf.length > 4096) this.buf = this.buf.slice(-4096);
  }
  private address(b: string) {
    const id = pick(b, /<base:localId>([^<]+)<\/base:localId>/);
    const pos = pick(b, /<gml:pos>([^<]+)<\/gml:pos>/);
    if (!id || !pos) return;
    const [e, n] = pos.split(/\s+/).map(Number);
    if (!Number.isFinite(e) || !Number.isFinite(n)) return;
    const number = pick(b, /<AD:designator>([^<]*)<\/AD:designator>/) ?? "";
    const tn = pick(b, /xlink:href="#(ES\.SDGC\.TN\.[^"]+)"/);
    const pd = pick(b, /xlink:href="#(ES\.SDGC\.PD\.[^"]+)"/);
    this.out.addresses.push({ id, e, n, number, tn, pd });
  }
  private street(b: string) {
    const id = pick(b, /gml:id="([^"]+)"/);
    const text = pick(b, /<GN:text>([^<]*)<\/GN:text>/);
    if (id && text) this.out.streets.set(id, text);
  }
  private postcode(b: string) {
    const id = pick(b, /gml:id="([^"]+)"/);
    const code = pick(b, /<AD:postCode>([^<]*)<\/AD:postCode>/);
    if (id && code) this.out.postcodes.set(id, code);
  }
}

export interface AddressBundle { addresses: Address[]; streets: Street[] }

export function buildAddressBundle(parsed: Parsed): AddressBundle {
  const streetMeta = new Map<string, { name: string; search: string }>();
  for (const [id, raw] of parsed.streets) streetMeta.set(id, normalizeStreetName(raw));
  const addresses: Address[] = [];
  const seen = new Set<string>();
  const agg = new Map<string, { lat: number; lon: number; n: number; postcodes: Set<string> }>();
  for (const a of parsed.addresses) {
    if (!a.tn || seen.has(a.id)) continue; // el GML repite algún localId (varias posiciones): se conserva la primera
    seen.add(a.id);
    const meta = streetMeta.get(a.tn);
    if (!meta) continue;
    const { latitude, longitude } = utmToLatLng(a.e, a.n, 30, true);
    const postcode = a.pd ? parsed.postcodes.get(a.pd) ?? null : null;
    const number = a.number.replace(/\s+/g, "") || "S-N";
    addresses.push({ id: a.id, street_id: a.tn, street: meta.name, street_search: meta.search, number, postcode, latitude: Number(latitude.toFixed(7)), longitude: Number(longitude.toFixed(7)), source_id: CATASTRO_ADDRESSES_SOURCE.id });
    const g = agg.get(a.tn) ?? { lat: 0, lon: 0, n: 0, postcodes: new Set<string>() };
    g.lat += latitude;
    g.lon += longitude;
    g.n++;
    if (postcode) g.postcodes.add(postcode);
    agg.set(a.tn, g);
  }
  const streets: Street[] = [...agg.entries()].map(([id, g]) => ({ id, name: streetMeta.get(id)!.name, search: streetMeta.get(id)!.search, postcodes: [...g.postcodes].sort(), addresses: g.n, latitude: Number((g.lat / g.n).toFixed(7)), longitude: Number((g.lon / g.n).toFixed(7)), source_id: CATASTRO_ADDRESSES_SOURCE.id }));
  return { addresses, streets };
}

export function parseCatastroZip(zip: Uint8Array): AddressBundle {
  const parser = new CatastroGmlParser();
  const found = streamZipEntryText(zip, "A.ES.SDGC.AD.12900.gml", (text) => parser.push(text), "iso-8859-1") || streamAnyGml(zip, parser);
  if (!found) throw new Error("El zip del Catastro no contiene el GML de direcciones");
  return buildAddressBundle(parser.end());
}

function streamAnyGml(zip: Uint8Array, parser: CatastroGmlParser): boolean {
  // Nombre configurable por si cambia el código municipal
  const name = process.env.CATASTRO_AD_GML_NAME;
  return name ? streamZipEntryText(zip, name, (text) => parser.push(text), "iso-8859-1") : false;
}

export function createCatastroAddressesAdapter(options: { url?: string } = {}): SourceAdapter<Uint8Array, AddressBundle, AddressBundle> {
  const url = () => options.url || process.env.CATASTRO_AD_URL || DEFAULT_CATASTRO_AD_URL;
  return {
    definition: CATASTRO_ADDRESSES_SOURCE,
    async fetch(ctx) {
      ctx.log.info("catastro.download", { url: url() });
      return fetchBuffer(url(), { timeoutMs: 120000, retries: 1, minIntervalMs: 2000 });
    },
    parse(zip, ctx) {
      const bundle = parseCatastroZip(zip);
      ctx.log.info("catastro.parsed", { addresses: bundle.addresses.length, streets: bundle.streets.length });
      return [bundle];
    },
    normalize(bundles) {
      return bundles;
    },
    validate(bundles): ValidationOutcome<AddressBundle> {
      const invalid: ValidationOutcome<AddressBundle>["invalid"] = [];
      const valid = bundles.filter((b) => {
        const sample = b.addresses.slice(0, 50).every((a) => AddressSchema.safeParse(a).success);
        const ok = b.addresses.length > 1000 && b.streets.length > 100 && sample;
        if (!ok) invalid.push({ item: { addresses: b.addresses.length, streets: b.streets.length }, error: "Conjunto de direcciones incompleto" });
        return ok;
      });
      return { valid, invalid };
    },
    async save(bundles, ctx) {
      let created = 0;
      for (const b of bundles) created += (await ctx.sink.upsertAddresses(b.streets, b.addresses)).created;
      return { created, updated: 0, unchanged: 0 };
    },
  };
}
