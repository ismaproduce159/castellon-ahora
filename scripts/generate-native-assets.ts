/**
 * Iconos y pantallas de inicio de la app nativa (Android e iOS) y recursos gráficos de las tiendas,
 * generados con sharp a partir de la marca (sol de azahar sobre ola).
 *   npx tsx scripts/generate-native-assets.ts
 * Requisitos cubiertos:
 *  - Android: icono adaptable (primer plano 108 dp con lo esencial en la zona segura de 66 dp), iconos legacy y redondos,
 *    splash para Android < 12 (vertical/horizontal) y color de fondo del splash de Android 12+.
 *  - iOS: icono 1024×1024 sin transparencia ni esquinas (iOS aplica la máscara), splash 2732×2732.
 *  - Tiendas: icono 512×512 de Google Play, gráfico destacado 1024×500 e icono 1024 de App Store (mobile/store/).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SEA_DEEP = "#1d3f5c";
const ROOT = process.cwd();

const defs = `<defs>
  <linearGradient id="sun" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f2a541"/><stop offset="1" stop-color="#e0653a"/></linearGradient>
  <linearGradient id="sea" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#1d3f5c"/><stop offset="1" stop-color="#2f7aa3"/></linearGradient>
</defs>`;

/** Arte a sangre en un lienzo de 108 unidades (rejilla del icono adaptable de Android). */
function art108({ background = true }: { background?: boolean } = {}): string {
  return `${background ? `<rect width="108" height="108" fill="url(#sea)"/>` : ""}
  <circle cx="54" cy="47" r="17" fill="url(#sun)"/>
  <path d="M0 70c9-8 18-8 27 0s18 8 27 0 18-8 27 0 18 8 27 0V108H0z" fill="#4fa3b8"/>
  <path d="M0 80c9-8 18-8 27 0s18 8 27 0 18-8 27 0 18 8 27 0V108H0z" fill="#f7f1e3"/>`;
}

const svg = (viewBox: string, body: string, size: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}">${defs}${body}</svg>`;

async function png(svgText: string, out: string, opts: { flatten?: boolean; round?: boolean; size?: number } = {}) {
  let img = sharp(Buffer.from(svgText));
  if (opts.round && opts.size) {
    const mask = Buffer.from(`<svg width="${opts.size}" height="${opts.size}"><circle cx="${opts.size / 2}" cy="${opts.size / 2}" r="${opts.size / 2}" fill="#fff"/></svg>`);
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: "dest-in" }]);
  }
  if (opts.flatten) img = img.flatten({ background: SEA_DEEP });
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, await img.png({ compressionLevel: 9 }).toBuffer());
  console.log(`[assets] ${path.relative(ROOT, out)}`);
}

/** Logotipo redondeado (como el de la web) para las pantallas de inicio. */
function markSvg(px: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 10 88 88" width="${px}" height="${px}">${defs}
    <clipPath id="r"><rect x="10" y="10" width="88" height="88" rx="22"/></clipPath>
    <g clip-path="url(#r)">${art108()}</g></svg>`;
}

async function splash(width: number, height: number, out: string) {
  const markPx = Math.round(Math.min(width, height) * 0.28);
  const mark = await sharp(Buffer.from(markSvg(markPx))).png().toBuffer();
  mkdirSync(path.dirname(out), { recursive: true });
  const buf = await sharp({ create: { width, height, channels: 3, background: SEA_DEEP } })
    .composite([{ input: mark, left: Math.round((width - markPx) / 2), top: Math.round((height - markPx) / 2) }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(out, buf);
  console.log(`[assets] ${path.relative(ROOT, out)} ${width}x${height}`);
}

async function main() {
  const res = path.join(ROOT, "android/app/src/main/res");
  const densities: Array<[string, number]> = [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]];
  for (const [d, k] of densities) {
    // Icono adaptable: primer plano 108 dp a sangre (el fondo de color queda debajo)
    await png(svg("0 0 108 108", art108(), 108 * k), path.join(res, `mipmap-${d}/ic_launcher_foreground.png`));
    // Iconos legacy (Android < 8): recorte central para que el sol no quede pequeño
    await png(svg("9 9 90 90", `<clipPath id="c"><rect x="9" y="9" width="90" height="90" rx="18"/></clipPath><g clip-path="url(#c)">${art108()}</g>`, 48 * k), path.join(res, `mipmap-${d}/ic_launcher.png`));
    await png(svg("9 9 90 90", art108(), 48 * k), path.join(res, `mipmap-${d}/ic_launcher_round.png`), { round: true, size: 48 * k });
  }
  writeFileSync(path.join(res, "values/ic_launcher_background.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${SEA_DEEP}</color>\n    <color name="app_background">#FDFCF9</color>\n    <color name="splash_background">${SEA_DEEP}</color>\n</resources>\n`);

  const sizes: Array<[string, number, number]> = [["mdpi", 320, 480], ["hdpi", 480, 800], ["xhdpi", 720, 1280], ["xxhdpi", 960, 1600], ["xxxhdpi", 1280, 1920]];
  for (const [d, w, h] of sizes) {
    await splash(w, h, path.join(res, `drawable-port-${d}/splash.png`));
    await splash(h, w, path.join(res, `drawable-land-${d}/splash.png`));
  }
  await splash(480, 320, path.join(res, "drawable/splash.png"));

  // iOS: icono 1024 opaco sin esquinas; splash cuadrado 2732 (se recorta al centro)
  const ios = path.join(ROOT, "ios/App/App/Assets.xcassets");
  await png(svg("10 10 88 88", art108(), 1024), path.join(ios, "AppIcon.appiconset/AppIcon-512@2x.png"), { flatten: true });
  for (const f of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) await splash(2732, 2732, path.join(ios, `Splash.imageset/${f}`));

  // Recursos de las fichas de tienda
  const store = path.join(ROOT, "mobile/store");
  await png(svg("10 10 88 88", art108(), 512), path.join(store, "google-play-icon-512.png"), { flatten: true });
  await png(svg("10 10 88 88", art108(), 1024), path.join(store, "app-store-icon-1024.png"), { flatten: true });
  const markPx = 300;
  const mark = await sharp(Buffer.from(markSvg(markPx))).png().toBuffer();
  const title = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="260">
    <text x="0" y="110" font-family="Georgia, 'Times New Roman', serif" font-size="68" font-weight="700" fill="#ffffff">Castellón Ahora</text>
    <text x="2" y="170" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#ffffff" fill-opacity="0.85">Qué hacer hoy, transporte en directo,</text>
    <text x="2" y="210" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#ffffff" fill-opacity="0.85">eventos y promociones en Castelló</text>
  </svg>`);
  const feature = await sharp({ create: { width: 1024, height: 500, channels: 3, background: SEA_DEEP } })
    .composite([{ input: mark, left: 70, top: 100 }, { input: title, left: 410, top: 110 }])
    .png()
    .toBuffer();
  mkdirSync(store, { recursive: true });
  writeFileSync(path.join(store, "google-play-feature-graphic-1024x500.png"), feature);
  console.log("[assets] mobile/store/google-play-feature-graphic-1024x500.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
