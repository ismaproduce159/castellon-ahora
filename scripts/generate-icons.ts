/** Genera los iconos PWA (192, 512, maskable) a partir de un SVG propio con sharp. */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const svg = (pad: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">
  <defs>
    <linearGradient id="sun" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f2a541"/><stop offset="1" stop-color="#e0653a"/></linearGradient>
    <linearGradient id="sea" x1="0" x2="1"><stop offset="0" stop-color="#1d3f5c"/><stop offset="1" stop-color="#2f7aa3"/></linearGradient>
  </defs>
  <rect x="0" y="0" width="64" height="64" rx="${pad ? 0 : 16}" fill="url(#sea)"/>
  <g transform="translate(${pad} ${pad}) scale(${(64 - 2 * pad) / 64})">
    <circle cx="32" cy="27" r="12" fill="url(#sun)"/>
    <path d="M6 42c6-6 12-6 18 0s12 6 18 0 12-6 16 0v14H6z" fill="#4fa3b8" opacity="0.95"/>
    <path d="M6 48c6-6 12-6 18 0s12 6 18 0 12-6 16 0v8H6z" fill="#f7f1e3" opacity="0.9"/>
  </g>
</svg>`;

async function main() {
  const dir = path.join(process.cwd(), "public", "icons");
  mkdirSync(dir, { recursive: true });
  for (const [name, size, pad] of [["icon-192.png", 192, 0], ["icon-512.png", 512, 0], ["icon-maskable-512.png", 512, 8]] as const) {
    const buf = await sharp(Buffer.from(svg(pad))).resize(size, size).png().toBuffer();
    writeFileSync(path.join(dir, name), buf);
    console.log(`[icons] ${name}`);
  }
  writeFileSync(path.join(dir, "icon.svg"), svg(0));
  const fav = await sharp(Buffer.from(svg(0))).resize(48, 48).png().toBuffer();
  writeFileSync(path.join(process.cwd(), "src", "app", "icon.png"), fav);
  console.log("[icons] src/app/icon.png");
}
main();
