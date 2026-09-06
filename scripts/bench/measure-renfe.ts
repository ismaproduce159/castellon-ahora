/* Medida local del pico de memoria del parser GTFS de Renfe: npx tsx scripts/bench/measure-renfe.ts <ruta-zip> */
import { readFileSync } from "node:fs";
import { parseGtfsZip } from "../../src/lib/sources/gtfs/parse";
import { isRelevantRenfeRoute } from "../../src/lib/sources/gtfs-renfe";
const zip = new Uint8Array(readFileSync(process.argv[2]));
let peakRss = 0;
let peakHeap = 0;
const t = setInterval(() => {
  const m = process.memoryUsage();
  peakRss = Math.max(peakRss, m.rss);
  peakHeap = Math.max(peakHeap, m.heapUsed + m.external + m.arrayBuffers);
}, 5);
const t0 = Date.now();
const feed = parseGtfsZip(zip, { feedId: "renfe", sourceUrl: "x", kindResolver: () => "CERCANIAS", routeFilter: (r) => isRelevantRenfeRoute(r), includeShapes: false });
clearInterval(t);
peakRss = Math.max(peakRss, process.memoryUsage().rss);
console.log(JSON.stringify({ ms: Date.now() - t0, routes: feed.routes.length, stops: feed.stops.length, trips: feed.trips.length, stop_times: feed.stop_times.length, calendar: feed.calendar.length, calendar_dates: feed.calendar_dates.length, peakRssMB: Math.round(peakRss / 1048576), peakHeapMB: Math.round(peakHeap / 1048576) }));
