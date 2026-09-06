import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/config";

export const alt = `${APP_NAME} — Guía local de Castelló de la Plana`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "linear-gradient(135deg, #1d3f5c 0%, #2f7aa3 60%, #4fa3b8 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "linear-gradient(135deg,#f2a541,#e0653a)" }} />
          <div style={{ fontSize: 40, fontWeight: 700 }}>{APP_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05 }}>¿Qué hacemos hoy en Castellón?</div>
          <div style={{ fontSize: 30, opacity: 0.85 }}>Eventos · Playas · Transporte · Tiempo · Promociones · Alquileres</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
