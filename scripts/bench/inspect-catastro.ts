/* Prueba del parser del Catastro: npx tsx scripts/bench/inspect-catastro.ts <zip> */
import { readFileSync } from "node:fs";
import { parseCatastroZip } from "../../src/lib/sources/catastro-addresses";
const t0 = Date.now();
const b = parseCatastroZip(new Uint8Array(readFileSync(process.argv[2])));
console.log({ ms: Date.now() - t0, addresses: b.addresses.length, streets: b.streets.length, rssMB: Math.round(process.memoryUsage().rss / 1048576) });
console.log(b.streets.slice(0, 5).map((s) => `${s.name} | ${s.search} | ${s.postcodes.join(",")} | ${s.addresses} | ${s.latitude},${s.longitude}`).join("\n"));
const mayor = b.addresses.filter((a) => /Calle Mayor$/i.test(a.street)).sort((x, y) => Number(x.number) - Number(y.number));
console.log("Calle Mayor:", mayor.length, mayor.slice(0, 5).map((a) => `${a.number} @ ${a.latitude},${a.longitude} cp ${a.postcode}`).join(" ; "));
const sn = b.addresses.filter((a) => a.number === "S-N").length; console.log("S-N:", sn, "| CP nulos:", b.addresses.filter((a) => !a.postcode).length);
