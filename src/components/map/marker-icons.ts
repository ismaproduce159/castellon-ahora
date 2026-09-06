import { MARKER_ICON_PATHS } from "./marker-icons.generated";

/** Icono y color de pin por categoría (lugares, eventos, transporte, direcciones). */
export const MARKER_STYLE: Record<string, { icon: string; color: string }> = {
  restaurantes: { icon: "fork-knife", color: "#e0653a" }, arroces: { icon: "fork-knife", color: "#d9822b" }, tapas: { icon: "fork-knife", color: "#c9553d" }, sushi: { icon: "fish", color: "#c0392b" },
  cafeterias: { icon: "coffee", color: "#8d6e63" }, bares: { icon: "beer-stein", color: "#b8860b" }, pubs: { icon: "martini", color: "#7b3fa0" }, discotecas: { icon: "music-notes", color: "#8e44ad" }, "beach-clubs": { icon: "umbrella", color: "#1f8fa8" },
  hoteles: { icon: "bed", color: "#3f51b5" }, compras: { icon: "shopping-bag", color: "#c2185b" }, cultura: { icon: "palette", color: "#5e35b1" }, monumentos: { icon: "bank", color: "#5d6d7e" }, museos: { icon: "bank", color: "#4b6a8a" },
  parques: { icon: "tree", color: "#2e8b57" }, playas: { icon: "umbrella", color: "#1f8fa8" }, turismo: { icon: "camera", color: "#2f5d7c" }, deporte: { icon: "barbell", color: "#43a047" }, familias: { icon: "baby", color: "#f39c12" },
  salud: { icon: "first-aid", color: "#e53935" }, servicios: { icon: "wrench", color: "#607d8b" }, transporte: { icon: "bus", color: "#1d3f5c" }, parking: { icon: "letter-circle-p", color: "#546e7a" },
  eventos: { icon: "calendar-blank", color: "#e39b2b" }, promociones: { icon: "tag", color: "#d35400" }, alquileres: { icon: "key", color: "#b7791f" }, direccion: { icon: "map-pin", color: "#e0653a" },
  bus: { icon: "bus", color: "#1d3f5c" }, tram: { icon: "tram", color: "#c0392b" }, tren: { icon: "train", color: "#7b2d8e" }, aqui: { icon: "navigation-arrow", color: "#1a73e8" }, destacado: { icon: "star", color: "#e39b2b" },
};

export function markerStyle(category?: string | null): { icon: string; color: string } {
  return (category && MARKER_STYLE[category]) || { icon: "map-pin", color: "#1d3f5c" };
}

const SIZE = 44; // px lógicos del pin (se dibuja a 2x)
const cache = new Map<string, ImageData>();

/** Dibuja un pin redondo con icono blanco (estilo Google) y lo devuelve listo para `map.addImage`. */
export function drawMarkerImage(icon: string, color: string, options: { selected?: boolean; scale?: number } = {}): ImageData | null {
  const key = `${icon}|${color}|${options.selected ? 1 : 0}|${options.scale ?? 1}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;
  const ratio = 2;
  const scale = options.scale ?? 1;
  const px = Math.round(SIZE * scale * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const c = px / 2;
  const r = px / 2 - 3 * ratio;
  // sombra suave
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 4 * ratio;
  ctx.shadowOffsetY = 1.5 * ratio;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  // borde blanco (o dorado si está seleccionado)
  ctx.lineWidth = (options.selected ? 3 : 2) * ratio;
  ctx.strokeStyle = options.selected ? "#ffd166" : "#ffffff";
  ctx.stroke();
  // icono
  const d = MARKER_ICON_PATHS[icon] ?? MARKER_ICON_PATHS["map-pin"];
  const glyph = r * 1.15; // tamaño del glifo
  ctx.save();
  ctx.translate(c - glyph / 2, c - glyph / 2);
  ctx.scale(glyph / 256, glyph / 256);
  ctx.fillStyle = "#ffffff";
  ctx.fill(new Path2D(d));
  ctx.restore();
  const data = ctx.getImageData(0, 0, px, px);
  cache.set(key, data);
  return data;
}

export const MARKER_IMAGE_PREFIX = "pin:";
export function markerImageName(icon: string, color: string, selected = false): string {
  return `${MARKER_IMAGE_PREFIX}${icon}|${color}|${selected ? "sel" : "std"}`;
}
