/** Fotos ilustrativas por categoría (Wikimedia Commons, verificadas visualmente el 2026-09-07) para fichas sin foto propia. */
export interface CategoryPhoto { url: string; credit: string; credit_url: string }
export const CATEGORY_PHOTOS: Partial<Record<string, CategoryPhoto>> = {
  "restaurantes": { url: "/media/d5601cff8be85c92.webp", credit: "Juan Emilio Prades Bel \u00b7 CC BY 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Paella_marinera_con_galeras_y_langostinos.jpg" },
  "arroces": { url: "/media/c4fe1b42deb6fc8b.webp", credit: "Juan Emilio Prades Bel \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Plato_de_paella_(Comunidad_Valenciana).jpg" },
  "tapas": { url: "/media/d91bfc70629976ad.webp", credit: "Juan Emilio Prades Bel \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Tapa,_pincho_de_tortilla_espa%C3%B1ola.jpg" },
  "sushi": { url: "/media/03b2e4da7fb50958.webp", credit: "Fernando Archuby \u00b7 CC BY 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Plato_de_sushi_servido_en_La_Plata,_Argentina_01.jpg" },
  "cafeterias": { url: "/media/cc06d94f163d18d5.webp", credit: "Shixart1985 \u00b7 CC BY 2.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Warm_cup_of_coffee_on_a_table_at_a_cafe.jpg" },
  "bares": { url: "/media/c18ea8c923234b6d.webp", credit: "Marta from Madriz, Sevilla, Espa\u00f1a Sur \u00b7 CC BY 2.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Boquerones_y_ca%C3%B1as_en_Sevilla.jpg" },
  "pubs": { url: "/media/1a599a128026a1bf.webp", credit: "Shixart1985 \u00b7 CC BY 2.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Colorful_cocktails_with_fresh_ingredients_displayed_on_a_bar_counter.jpg" },
  "discotecas": { url: "/media/c0d899f1c8f321f4.webp", credit: "Lanisha Cole \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Club_Tigerheat_on_the_Dance_Floor_with_Laser_Lights.jpg" },
  "hoteles": { url: "/media/b0e1d60fa00e531b.webp", credit: "Hotel &amp; Suites Mo Sak \u00b7 CC BY-SA 3.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Habitacion_cama_matrimonial2.JPG" },
  "parking": { url: "/media/e361586addfa7059.webp", credit: "Touam \u00b7 CC BY 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Parking_Monthieu.jpg" },
  "salud": { url: "/media/0acee054cdbbfa31.webp", credit: "Sukkoria \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Sign_in_Mallorca_(near_Cales_de_Mallorca,_Manacor)_-_Farmacia_Apotheke_01.jpg" },
  "deporte": { url: "/media/fbe807b936bb41d3.webp", credit: "Mk2010 \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:All-weather_running_track.jpg" },
  "familias": { url: "/media/b77335877e0ee8c5.webp", credit: "Mertbiol \u00b7 CC0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Children%27s_playground,_Frimley_Lodge_Park,_Surrey_02.jpg" },
  "turismo": { url: "/media/0a52dc3b21579045.webp", credit: "Martin Cox from Benicasim, Espa\u00f1a \u00b7 CC BY 2.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Castell%C3%B3n_a%C3%A9reo_2_(36985918570).jpg" },
  "monumentos": { url: "/media/613d3746263c70db.webp", credit: "Fernando Pascullo \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Castell%C3%B3_Cocathedral_2022_-_Fadri_tower.jpg" },
  "museos": { url: "/media/ab8c7b4acd80cd96.webp", credit: "Joanbanjo \u00b7 CC BY-SA 3.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Exterior_del_Museu_de_Belles_Arts,_Castell%C3%B3_de_la_Plana.JPG" },
  "parques": { url: "/media/5c3b470894acf44a.webp", credit: "Castell\u00f3nenred \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Parqueribalta.jpg" },
  "cultura": { url: "/media/cebe2226dded6106.webp", credit: "Raquel Magarzo \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Teatre_Principal_(Castell%C3%B3_de_la_Plana).jpg" },
  "playas": { url: "/media/7eeed53d0160960f.webp", credit: "Juan Emilio Prades Bel \u00b7 CC BY-SA 3.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Platja_del_Pinar_(Castell%C3%B3_de_la_Plana).JPG" },
  "beach-clubs": { url: "/media/0f7874b731658b60.webp", credit: "Juan Emilio Prades Bel \u00b7 CC BY-SA 4.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Playa_del_Gurug%C3%BA,_en_septiembre_(Castell%C3%B3n_de_la_Plana).jpg" },
  "transporte": { url: "/media/6568eb40e98c469e.webp", credit: "Castell\u00f3nenred \u00b7 CC BY-SA 3.0 \u00b7 Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Urbanocastellon.jpg" },
};

/** Categorías con varias fotos posibles, para que un listado no repita siempre la misma imagen. */
const POOLS: Record<string, string[]> = {
  restaurantes: ["restaurantes", "arroces", "tapas"],
  bares: ["bares", "tapas", "cafeterias"],
  turismo: ["turismo", "monumentos", "parques"],
  cultura: ["cultura", "museos"],
  playas: ["playas", "beach-clubs"],
};

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

/** Foto ilustrativa de la categoría; con `seed` (id del lugar) alterna entre las fotos afines de forma estable. */
export function categoryPhoto(category: string | null | undefined, seed?: string): CategoryPhoto | null {
  if (!category) return null;
  const pool = seed ? POOLS[category] : undefined;
  const key = pool ? pool[hashSeed(seed!) % pool.length] : category;
  return CATEGORY_PHOTOS[key] ?? CATEGORY_PHOTOS[category] ?? null;
}
