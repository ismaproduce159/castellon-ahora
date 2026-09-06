/** Fotos libres (Wikimedia Commons) de los tres modos de transporte, verificadas visualmente el 2026-09-07. */
export interface TransportPhoto { url: string; alt: string; credit: string; credit_url: string }

export const TRANSPORT_PHOTOS: Record<"bus" | "tram" | "tren", TransportPhoto> = {
  bus: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Urbanocastellon.jpg/1920px-Urbanocastellon.jpg", alt: "Autobús urbano de TUCS en una calle de Castelló", credit: "Castellónenred · CC BY-SA 3.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Urbanocastellon.jpg" },
  tram: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Trolebus-Castellon-300416.jpg/1920px-Trolebus-Castellon-300416.jpg", alt: "TRAM de Castelló en una parada", credit: "FDV · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Trolebus-Castellon-300416.jpg" },
  tren: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/J29_578_Bf_Valencia_Norte%2C_9_465_202.jpg/1920px-J29_578_Bf_Valencia_Norte%2C_9_465_202.jpg", alt: "Tren Civia de Cercanías Renfe saliendo de València Nord", credit: "Falk2 · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:J29_578_Bf_Valencia_Norte,_9_465_202.jpg" },
};
