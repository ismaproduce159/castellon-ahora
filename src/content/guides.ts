import type { EventCategory, PlaceCategorySlug } from "@/lib/schemas";

/**
 * Guías editoriales de SEO local. Regla: cada afirmación factual procede de una fuente oficial
 * citada en `sources` (verificada en la fecha `updated`) o de los datos que la propia app obtiene de
 * fuentes oficiales (bloques dinámicos). Nada de cifras o hechos sin fuente.
 */
export type GuideBlock =
  | { type: "events"; category?: EventCategory; title: string; limit?: number }
  | { type: "places"; category: PlaceCategorySlug; district?: string; title: string; limit?: number }
  | { type: "beaches"; title: string }
  | { type: "tram"; title: string }
  | { type: "promotions"; category?: string; title: string };

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  block?: GuideBlock;
}

export interface GuideImage {
  url: string;
  alt: string;
  credit: string;
  credit_url: string;
}

export interface Guide {
  slug: string;
  /** Foto libre verificada visualmente (Wikimedia Commons) con atribución */
  image?: GuideImage;
  title: string;
  eyebrow: string;
  description: string;
  intro: string;
  updated: string; // ISO date de la última verificación de fuentes
  sections: GuideSection[];
  faq?: Array<{ question: string; answer: string }>;
  sources: Array<{ name: string; url: string }>;
  related: Array<[string, string]>;
}

const TURISMO_FIESTAS = { name: "Castelló Turismo — Calendario de fiestas y tradiciones", url: "https://castellonturismo.org/fiestas/" };
const TURISMO_PLAYAS = { name: "Castelló Turismo — Playas de Castelló", url: "https://castellonturismo.org/playas/" };
const TURISMO_LLEGAR = { name: "Castelló Turismo — Cómo llegar a Castelló", url: "https://castellonturismo.org/comollegar/" };
const GVA_GTFS = { name: "Generalitat Valenciana — Dades Obertes (GTFS TRAM e interurbano)", url: "https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" };
const RENFE_GTFS = { name: "Renfe — Datos abiertos (horarios de Cercanías)", url: "https://data.renfe.com/dataset/horarios-cercanias" };
const OSM = { name: "OpenStreetMap contributors (directorio de lugares, ODbL)", url: "https://www.openstreetmap.org/copyright" };

export const GUIDES: Guide[] = [
  {
    slug: "fiestas-de-la-magdalena",
    image: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/IMG20250324220549_Encesa_de_Gaiates_%2C_Fiestas_de_La_Magdalena_de_Castell%C3%B3_de_la_Plana_%2C_Espa%C3%B1a_24.03.2025.jpg/1280px-IMG20250324220549_Encesa_de_Gaiates_%2C_Fiestas_de_La_Magdalena_de_Castell%C3%B3_de_la_Plana_%2C_Espa%C3%B1a_24.03.2025.jpg", alt: "Gaiata iluminada durante la Encesa de Gaiates de la Magdalena 2025", credit: "Skody11 · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:IMG20250324220549_Encesa_de_Gaiates_,_Fiestas_de_La_Magdalena_de_Castell%C3%B3_de_la_Plana_,_Espa%C3%B1a_24.03.2025.jpg" },
    title: "Fiestas de la Magdalena: qué son, cuándo son y qué no perderse",
    eyebrow: "Fiesta mayor",
    description: "Guía de las Fiestas de la Magdalena de Castelló: nueve días de Interés Turístico Internacional con la Romeria de les Canyes, gaiatas, mascletàs y conciertos. Fechas de 2027 y el resto de fiestas del año.",
    intro: "La Magdalena es la fiesta mayor de Castelló de la Plana: nueve días en marzo declarados de Interés Turístico Internacional que celebran la fundación de la ciudad. Esta guía resume lo esencial con datos del Patronato Municipal de Turismo y enlaza a la agenda oficial para que veas los actos concretos.",
    updated: "2026-09-06",
    sections: [
      {
        heading: "Cuándo son",
        paragraphs: [
          "Las fiestas duran nueve días y se celebran en marzo (en 2027, la fecha de inicio anunciada por Castelló Turismo es el 27 de febrero de 2027, con el grueso de los actos en los primeros días de marzo). La fecha cambia cada año porque va ligada al calendario de Cuaresma, así que conviene comprobarla en la fuente oficial antes de reservar.",
        ],
      },
      {
        heading: "Qué se celebra y qué no perderse",
        paragraphs: ["Según el Patronato Municipal de Turismo, la Magdalena celebra la fundación de la ciudad y concentra los actos más multitudinarios del año:"],
        bullets: [
          "La Romeria de les Canyes, la romería con cañas que abre las fiestas.",
          "Los desfiles de gaiatas, los monumentos de luz propios de Castelló.",
          "Las mascletàs y los conciertos, repartidos por toda la semana.",
        ],
        block: { type: "events", category: "fiestas", title: "Próximos actos festivos en la agenda oficial", limit: 8 },
      },
      {
        heading: "El resto del año: calendario de fiestas de Castelló",
        paragraphs: ["El calendario oficial de fiestas y tradiciones de Castelló Turismo recoge, además de la Magdalena:"],
        bullets: [
          "Semana Santa y Pascua (marzo/abril), con programación cultural, familiar y religiosa.",
          "Escala a Castelló (abril, Grau): fiesta del mar en el puerto con barcos históricos, mercado marinero y música.",
          "Fiestas del Lledó (primer domingo de mayo), en honor a la Mare de Déu del Lledó, patrona de la ciudad.",
          "Festival Internacional del Viento (junio), cometas gigantes en las playas.",
          "Noche de San Juan (23 de junio), hogueras en las playas del Pinar, Gurugú y Serradal.",
          "Fiestas de San Pedro en el Grao (finales de junio), con procesión marinera y las Paellas del Grao.",
          "Mes del Arroz (noviembre), jornadas gastronómicas en los restaurantes de la ciudad.",
          "Castellón es Navidad (diciembre y enero), con mercados, luces, conciertos y la llegada de los Reyes Magos.",
        ],
      },
      {
        heading: "Dónde comer durante las fiestas",
        paragraphs: ["Estos días los restaurantes del centro y del Grao se llenan: reserva con antelación y consulta las promociones exclusivas de la web."],
        block: { type: "promotions", category: "restaurantes", title: "Promociones en restaurantes" },
      },
    ],
    faq: [
      { question: "¿Cuándo empiezan las Fiestas de la Magdalena 2027?", answer: "Castelló Turismo anuncia el 27 de febrero de 2027 como inicio de las fiestas, que duran nueve días. Comprueba siempre el programa oficial: la fecha depende del calendario de Cuaresma." },
      { question: "¿Qué reconocimiento tienen?", answer: "Están declaradas Fiesta de Interés Turístico Internacional, según el Patronato Municipal de Turismo de Castelló." },
      { question: "¿Qué es una gaiata?", answer: "El monumento de luz característico de la Magdalena, que desfila por la ciudad durante las fiestas." },
    ],
    sources: [TURISMO_FIESTAS],
    related: [["/eventos?category=fiestas", "Agenda de fiestas"], ["/eventos", "Toda la agenda"], ["/restaurantes", "Dónde comer"], ["/transporte", "Cómo moverse"]],
  },
  {
    slug: "que-hacer-en-castellon-cuando-llueve",
    image: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Exterior_del_Museu_de_Belles_Arts%2C_Castell%C3%B3_de_la_Plana.JPG/1280px-Exterior_del_Museu_de_Belles_Arts%2C_Castell%C3%B3_de_la_Plana.JPG", alt: "Exterior del Museu de Belles Arts de Castelló", credit: "Joanbanjo · CC BY-SA 3.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Exterior_del_Museu_de_Belles_Arts,_Castell%C3%B3_de_la_Plana.JPG" },
    title: "Qué hacer en Castellón cuando llueve",
    eyebrow: "Planes a cubierto",
    description: "Museos, salas de exposiciones, planetario, agenda cultural bajo techo y dónde comer: planes en Castelló de la Plana para un día de lluvia, con datos oficiales y actualizados.",
    intro: "Llueve poco en Castelló, pero cuando lo hace conviene tener un plan. Aquí tienes los espacios culturales del directorio (con coordenadas de OpenStreetMap y fuentes oficiales), la agenda de actos a cubierto que publica el Patronato de Turismo y las promociones de restaurantes de la web.",
    updated: "2026-09-06",
    sections: [
      {
        heading: "Museos y salas",
        paragraphs: ["Los museos y salas de exposiciones de la ciudad son la opción clásica. Consulta horarios y precios en la web oficial de cada espacio antes de ir: pueden cambiar por temporada."],
        block: { type: "places", category: "museos", title: "Museos y salas en el directorio", limit: 12 },
      },
      {
        heading: "Agenda cultural: exposiciones, teatro y música",
        paragraphs: ["La agenda oficial de Castelló Turismo se actualiza a diario. Estos son los próximos actos de cultura, exposiciones, teatro y música, que suelen celebrarse en espacios cerrados."],
        block: { type: "events", category: "exposiciones", title: "Exposiciones", limit: 6 },
      },
      {
        heading: "Teatro y música",
        paragraphs: [],
        block: { type: "events", category: "teatro", title: "Teatro", limit: 6 },
      },
      {
        heading: "El Planetario del Grao",
        paragraphs: ["En el paseo marítimo del Grao está el Planetario municipal, junto al Parque del Pinar. Castelló Turismo lo incluye en su programación de Semana Santa y Pascua y es una de las visitas familiares a cubierto más habituales de la ciudad."],
        block: { type: "places", category: "museos", district: "Grao", title: "Cultura en el Grao", limit: 6 },
      },
      {
        heading: "Comer sin mojarse",
        paragraphs: ["Un día de lluvia es buen momento para probar los arroces de la ciudad (en noviembre, además, se celebra el Mes del Arroz con menús especiales en los restaurantes)."],
        block: { type: "promotions", category: "restaurantes", title: "Promociones en restaurantes" },
      },
    ],
    faq: [
      { question: "¿Los museos de Castellón son gratis?", answer: "Depende de cada centro y de la temporada. No publicamos precios ni horarios porque cambian; en cada ficha del directorio enlazamos la web oficial para comprobarlos." },
      { question: "¿Hay planes con niños bajo techo?", answer: "Sí: el Planetario del Grao, los museos con actividades familiares y los actos de la agenda oficial marcados como «Familia»." },
    ],
    sources: [TURISMO_FIESTAS, OSM],
    related: [["/eventos?category=cultura", "Agenda cultural"], ["/lugares?category=museos", "Museos"], ["/tiempo", "El tiempo hoy"], ["/restaurantes", "Restaurantes"]],
  },
  {
    slug: "el-grao-de-castellon",
    image: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Puerto_pesquero_del_Grao_de_Castell%C3%B3n.JPG/1280px-Puerto_pesquero_del_Grao_de_Castell%C3%B3n.JPG", alt: "Puerto pesquero del Grao de Castellón", credit: "Juan Emilio Prades Bel · CC BY-SA 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Puerto_pesquero_del_Grao_de_Castell%C3%B3n.JPG" },
    title: "El Grao de Castellón: qué ver, dónde comer y cómo llegar",
    eyebrow: "Distrito marítimo",
    description: "Guía del Grao de Castelló: las tres playas (Pinar, Gurugú y Serradal), el Planetario, el Museu de la Mar, el faro, dónde comer en el puerto y cómo llegar en TRAM.",
    intro: "El Grau es el distrito marítimo de Castelló de la Plana, a unos cuatro kilómetros del centro. Reúne el puerto, el paseo marítimo, el Planetario y 4,5 km de playas. Esta guía combina los datos oficiales de Castelló Turismo con el directorio de la app y los horarios abiertos del TRAM.",
    updated: "2026-09-06",
    sections: [
      {
        heading: "Las playas",
        paragraphs: ["Según Castelló Turismo, las tres playas suman 4,5 km de litoral con pinos y dunas y cuentan con Bandera Azul y certificaciones de calidad, sostenibilidad y accesibilidad:"],
        bullets: [
          "Playa del Pinar: urbana y familiar, junto al Parque del Pinar y el Planetario; playa accesible con silla anfibia, duchas, lavapiés, pasarelas y conexión en bus y TRAM.",
          "Playa del Gurugú: amplia y deportiva, entre el Camí de la Plana y el Riu Sec; kitesurf y surf según condiciones, zonas deportivas, chiringuitos y carril bici.",
          "Playa del Serradal: seminatural, entre el Riu Sec y el límite con Benicàssim; dunas protegidas, microrreserva de flora y nidificación de chorlitejo patinegro. Respeta los accesos señalizados.",
        ],
        block: { type: "beaches", title: "Estado y servicios de las playas" },
      },
      {
        heading: "Qué ver",
        paragraphs: ["Además de las playas, el Grao concentra varios espacios culturales y el faro del puerto."],
        block: { type: "places", category: "museos", district: "Grao", title: "Museos y planetario en el Grao", limit: 6 },
      },
      {
        heading: "Dónde comer",
        paragraphs: ["El puerto y el paseo marítimo concentran buena parte de la oferta de arroces y pescado de la ciudad. El directorio se nutre de datos abiertos: si un local es tuyo, puedes reclamar su ficha y corregirla."],
        block: { type: "places", category: "restaurantes", district: "Grao", title: "Restaurantes en el Grao", limit: 12 },
      },
      {
        heading: "Cómo llegar",
        paragraphs: ["El TRAM de Castelló conecta la Universitat Jaume I y el centro con el Grao y las playas. Las líneas y sus horarios proceden del GTFS abierto de la Generalitat Valenciana, que la app actualiza a diario."],
        block: { type: "tram", title: "Líneas del TRAM" },
      },
      {
        heading: "Fiestas del Grao",
        paragraphs: ["El calendario oficial de fiestas sitúa en el Grao dos citas propias: Escala a Castelló (abril), la fiesta del mar en el puerto con barcos históricos y mercado marinero, y las Fiestas de San Pedro (finales de junio), con procesión marinera y las Paellas del Grao. La Noche de San Juan (23 de junio) se celebra en las tres playas."],
      },
    ],
    faq: [
      { question: "¿Cómo se va del centro de Castellón al Grao sin coche?", answer: "En TRAM: la línea T1 une la UJI con el Grau y la T2 llega hasta la playa (UJI – Grau – Platja). También hay autobuses urbanos de TUCS. Consulta las próximas salidas en la sección de transporte." },
      { question: "¿Se puede aparcar en las playas?", answer: "Castelló Turismo indica zonas de aparcamiento en el entorno del paseo marítimo y del Parque del Pinar, aparcamiento en superficie en el Gurugú y aparcamiento limitado en el Serradal. En verano y fiestas, mejor TRAM." },
      { question: "¿Las playas son accesibles?", answer: "La Playa del Pinar está certificada como accesible y dispone de pasarelas y silla anfibia, según Castelló Turismo." },
    ],
    sources: [TURISMO_PLAYAS, TURISMO_FIESTAS, GVA_GTFS, OSM],
    related: [["/playas", "Playas"], ["/restaurantes-en-el-grao", "Restaurantes en el Grao"], ["/transporte/tram", "TRAM"], ["/alquileres-en-el-grao", "Alquileres en el Grao"]],
  },
  {
    slug: "como-llegar-y-moverse-en-castellon",
    image: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Tramcastell%C3%B3n.jpg/1280px-Tramcastell%C3%B3n.jpg", alt: "TRAM de Castelló circulando por la ciudad", credit: "Castellónenred · CC BY-SA 3.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Tramcastell%C3%B3n.jpg" },
    title: "Cómo llegar a Castellón y moverse por la ciudad",
    eyebrow: "Movilidad",
    description: "Llegar a Castelló de la Plana en tren, coche, autobús o avión y moverse en TRAM, bus urbano y Cercanías (línea C6 València – Castelló), con horarios abiertos actualizados a diario.",
    intro: "Castelló está en el corredor mediterráneo, a unos 70 km de València. Esta guía resume la información oficial de Castelló Turismo sobre cómo llegar y la completa con los horarios abiertos de TRAM, autobús y Cercanías que la app actualiza cada día.",
    updated: "2026-09-06",
    sections: [
      {
        heading: "Llegar en tren",
        paragraphs: ["Castelló Turismo recomienda la estación de Castelló de la Plana como punto de llegada: desde València el viaje dura entre 50 y 70 minutos según el servicio, desde Barcelona entre 2 h 30 y 3 h, y desde Madrid entre 3 y 4 h según la ruta. Los Cercanías de la línea C6 (València Nord – Castelló) enlazan con Almassora, Vila-real, Borriana, Nules, Moncofa, Xilxes, La Llosa, Almenara y las estaciones del área de València; sus horarios proceden de los datos abiertos de Renfe."],
      },
      {
        heading: "Llegar en coche, autobús o avión",
        paragraphs: ["Según la misma fuente oficial, por carretera se accede por la AP-7 y la N-340 (València a unos 70 km y 1 hora; Barcelona a unos 270 km y 3 horas; Madrid a unos 430 km y 4 h 30). En autobús operan servicios regulares de ALSA e HIFE. El aeropuerto más cercano es el de Castellón (CDT), a 35–45 minutos, y el de València (VLC) ofrece más conexiones a alrededor de 1 hora. El consejo oficial: aparcar cerca de la estación o de tu zona y seguir en transporte urbano."],
      },
      {
        heading: "Moverse: TRAM",
        paragraphs: ["El TRAM de Castelló es un tranvía sobre neumáticos con plataforma reservada que conecta la Universitat Jaume I, el centro, el Grao y las playas. Estas son las líneas del GTFS abierto de la Generalitat:"],
        block: { type: "tram", title: "Líneas del TRAM" },
      },
      {
        heading: "Moverse: autobús urbano y avisos",
        paragraphs: ["El autobús urbano lo opera TUCS. La app muestra sus avisos e incidencias oficiales (obras, desvíos, cambios por eventos) tal como los publica la empresa, y las próximas salidas programadas de cada parada cuando el horario está disponible en formato abierto."],
        block: { type: "events", category: "deporte", title: "Eventos deportivos que pueden alterar el tráfico", limit: 4 },
      },
    ],
    faq: [
      { question: "¿Cuánto se tarda de València a Castellón en tren?", answer: "Entre 50 y 70 minutos según el servicio, según la información oficial de Castelló Turismo. La C6 de Cercanías es la opción más económica y para en los municipios de la Plana." },
      { question: "¿Hay TRAM hasta la playa?", answer: "Sí: la línea T2 (UJI – Grau – Platja) llega a la Playa del Pinar y la T3 (Grau – Serradal) recorre el litoral hasta el Serradal." },
      { question: "¿Dónde consulto horarios en tiempo real?", answer: "En la sección de transporte de esta web verás las próximas salidas programadas por parada y los avisos oficiales. No existe por ahora un servicio abierto de tiempo real para el bus urbano." },
    ],
    sources: [TURISMO_LLEGAR, GVA_GTFS, RENFE_GTFS],
    related: [["/transporte", "Transporte"], ["/transporte/tram", "TRAM"], ["/transporte/autobuses", "Autobuses"], ["/mapa", "Mapa"]],
  },
  {
    slug: "castellon-con-ninos",
    image: { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Planetario_de_Castell%C3%B3n_2024.jpg/1280px-Planetario_de_Castell%C3%B3n_2024.jpg", alt: "Planetario de Castellón, en el Grao", credit: "Juan Emilio Prades Bel · CC BY 4.0 · Wikimedia Commons", credit_url: "https://commons.wikimedia.org/wiki/File:Planetario_de_Castell%C3%B3n_2024.jpg" },
    title: "Castellón con niños: planes en familia",
    eyebrow: "En familia",
    description: "Planes con niños en Castelló de la Plana: parques, Planetario, playa accesible del Pinar, agenda familiar oficial y fiestas para ir en familia (Festival del Viento, Navidad, Magdalena).",
    intro: "Castelló es una ciudad llana, con parques grandes, un planetario junto al mar y una playa urbana pensada para familias. Esta guía reúne lo que la app sabe con fuentes oficiales: parques del directorio, la agenda familiar del Patronato de Turismo y las fiestas más apropiadas para ir con niños.",
    updated: "2026-09-06",
    sections: [
      {
        heading: "Agenda familiar oficial",
        paragraphs: ["Los actos que Castelló Turismo clasifica como familiares, actualizados a diario."],
        block: { type: "events", category: "familia", title: "Próximos planes en familia", limit: 8 },
      },
      {
        heading: "Parques",
        paragraphs: ["Los parques del directorio, con coordenadas de OpenStreetMap. El Parque del Pinar, en el Grao, es además parque litoral con césped, sombra y el Planetario al lado, según Castelló Turismo."],
        block: { type: "places", category: "parques", title: "Parques en el directorio", limit: 12 },
      },
      {
        heading: "Playa con niños",
        paragraphs: ["La Playa del Pinar es la opción familiar: Castelló Turismo la describe como urbana y familiar, con mar tranquilo, zona de baño amplia y vigilada, playa accesible con silla anfibia, duchas, lavapiés, pasarelas y conexión en bus y TRAM."],
        block: { type: "beaches", title: "Playas y estado del mar" },
      },
      {
        heading: "Fiestas para ir en familia",
        paragraphs: ["Del calendario oficial: el Festival Internacional del Viento (junio) llena las playas de cometas gigantes con talleres; Castellón es Navidad (diciembre y enero) suma más de 300 actividades con mercados, luces y la llegada de los Reyes Magos; y en la Magdalena (marzo) los desfiles de gaiatas y las mascletàs son los actos más seguidos por los pequeños."],
      },
    ],
    faq: [
      { question: "¿Qué playa de Castellón es mejor con niños?", answer: "La Playa del Pinar: Castelló Turismo la califica de urbana y familiar, con mar tranquilo, baño vigilado y accesibilidad (pasarelas y silla anfibia)." },
      { question: "¿Hay planes gratis con niños?", answer: "Sí: los parques, la playa y muchos actos de la agenda oficial marcados como gratuitos. Filtra la agenda por «Gratis»." },
    ],
    sources: [TURISMO_FIESTAS, TURISMO_PLAYAS, OSM],
    related: [["/eventos?category=familia", "Agenda familiar"], ["/eventos?free=1", "Planes gratis"], ["/playas/playa-del-pinar", "Playa del Pinar"], ["/lugares?category=parques", "Parques"]],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
