/** Fotos libres (Wikimedia Commons) de los tres modos de transporte, verificadas visualmente el 2026-09-07. */
export interface TransportPhoto { url: string; alt: string; credit: string; credit_url: string }

export const TRANSPORT_PHOTOS: Record<"bus" | "tram" | "tren", TransportPhoto> = {
  bus: { url: "/media/1602f941db42f8f7.webp", alt: "Autobús urbano de TUCS en una calle de Castelló", credit: "Castellónenred · CC BY-SA 3.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Urbanocastellon.jpg" },
  tram: { url: "/media/3d6c6a0b8c807f84.webp", alt: "TRAM de Castelló en una parada", credit: "FDV · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Trolebus-Castellon-300416.jpg" },
  tren: { url: "/media/264f2f023449e150.webp", alt: "Tren Civia de Cercanías Renfe saliendo de València Nord", credit: "Falk2 · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:J29_578_Bf_Valencia_Norte,_9_465_202.jpg" },
};
