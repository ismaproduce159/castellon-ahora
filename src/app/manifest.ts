import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME.length > 12 ? "Castellón" : APP_NAME,
    description: "Guía local de Castelló de la Plana: eventos, planes, playas, transporte, tiempo, promociones exclusivas y alquileres.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fdfcf9",
    theme_color: "#1d3f5c",
    lang: "es",
    categories: ["travel", "lifestyle", "news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Eventos de hoy", url: "/eventos?when=today" },
      { name: "Alquileres", url: "/alquileres" },
      { name: "Promociones", url: "/promociones" },
      { name: "Mapa", url: "/mapa" },
    ],
  };
}
