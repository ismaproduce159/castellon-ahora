import { APP_NAME, APP_URL, CITY } from "@/lib/config";
import type { Beach, Event, Place, Promotion, RentalListing } from "@/lib/schemas";

/** Generadores de JSON-LD (schema.org). Solo propiedades soportadas. */
type JsonLd = Record<string, unknown>;

export function organizationJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_NAME,
    url: APP_URL,
    logo: `${APP_URL}/icons/icon-512.png`,
    areaServed: { "@type": "City", name: CITY.name },
  };
}

export function websiteJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: APP_NAME,
    url: APP_URL,
    potentialAction: { "@type": "SearchAction", target: `${APP_URL}/buscar?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; href: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${APP_URL}${it.href}` })),
  };
}

export function eventJsonLd(e: Event): JsonLd {
  const startDate = e.start_time ? `${e.start_date}T${e.start_time}:00+02:00` : e.start_date;
  const endDate = e.end_date ? (e.end_time ? `${e.end_date}T${e.end_time}:00+02:00` : e.end_date) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: e.short_description ?? undefined,
    startDate,
    endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: e.image_url ?? undefined,
    url: `${APP_URL}/eventos/${e.slug}`,
    location: e.venue || e.address
      ? {
          "@type": "Place",
          name: e.venue ?? e.address ?? CITY.name,
          address: { "@type": "PostalAddress", streetAddress: e.address ?? undefined, addressLocality: CITY.name, addressRegion: CITY.province, addressCountry: CITY.country },
          geo: e.latitude !== null && e.longitude !== null ? { "@type": "GeoCoordinates", latitude: e.latitude, longitude: e.longitude } : undefined,
        }
      : undefined,
    offers: e.is_free ? { "@type": "Offer", price: 0, priceCurrency: "EUR", availability: "https://schema.org/InStock", url: e.ticket_url ?? e.source_url ?? undefined } : e.ticket_url ? { "@type": "Offer", url: e.ticket_url } : undefined,
    organizer: { "@type": "Organization", name: e.source_name, url: e.source_url ?? undefined },
  };
}

const PLACE_TYPES: Record<string, string> = {
  restaurantes: "Restaurant", arroces: "Restaurant", tapas: "Restaurant", sushi: "Restaurant", cafeterias: "CafeOrCoffeeShop",
  bares: "BarOrPub", pubs: "BarOrPub", discotecas: "NightClub", "beach-clubs": "BarOrPub", hoteles: "Hotel", museos: "Museum",
  monumentos: "TouristAttraction", turismo: "TouristAttraction", parques: "Park", playas: "Beach", compras: "Store", cultura: "TouristAttraction",
};

export function placeJsonLd(p: Place): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": PLACE_TYPES[p.category] ?? "Place",
    name: p.name,
    description: p.description ?? undefined,
    url: `${APP_URL}/lugares/${p.slug}`,
    image: p.image_url ?? undefined,
    telephone: p.phone ?? undefined,
    sameAs: [p.website, p.instagram, p.facebook].filter(Boolean),
    address: { "@type": "PostalAddress", streetAddress: p.address ?? undefined, postalCode: p.postal_code ?? undefined, addressLocality: CITY.name, addressRegion: CITY.province, addressCountry: CITY.country },
    geo: p.latitude !== null && p.longitude !== null ? { "@type": "GeoCoordinates", latitude: p.latitude, longitude: p.longitude } : undefined,
    priceRange: p.price_range ?? undefined,
  };
}

export function beachJsonLd(b: Beach): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Beach",
    name: b.name,
    description: b.description ?? undefined,
    url: `${APP_URL}/playas/${b.slug}`,
    geo: { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude },
    address: { "@type": "PostalAddress", addressLocality: CITY.name, addressRegion: CITY.province, addressCountry: CITY.country },
  };
}

export function promotionJsonLd(p: Promotion): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Offer",
    name: p.title,
    description: p.description ?? undefined,
    url: `${APP_URL}/promociones/${p.slug}`,
    validFrom: p.start_at,
    validThrough: p.end_at ?? undefined,
    seller: { "@type": "LocalBusiness", name: p.business_name },
    availability: "https://schema.org/LimitedAvailability",
  };
}

/** Alquileres: RealEstateListing + Accommodation (propiedades soportadas por schema.org). */
export function rentalJsonLd(r: RentalListing): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: r.title,
    description: r.description,
    url: `${APP_URL}/alquileres/${r.slug}`,
    datePosted: r.published_at ?? r.created_at,
    image: r.images.map((i) => i.url),
    offers: { "@type": "Offer", price: r.price, priceCurrency: r.currency, businessFunction: "http://purl.org/goodrelations/v1#LeaseOut" },
    about: {
      "@type": "Accommodation",
      numberOfBedrooms: r.bedrooms ?? undefined,
      numberOfBathroomsTotal: r.bathrooms ?? undefined,
      floorSize: r.area_m2 ? { "@type": "QuantitativeValue", value: r.area_m2, unitCode: "MTK" } : undefined,
      petsAllowed: r.pets_allowed,
      address: { "@type": "PostalAddress", addressLocality: r.city, postalCode: r.postal_code ?? undefined, addressRegion: CITY.province, addressCountry: CITY.country },
    },
  };
}

export function faqJsonLd(items: Array<{ question: string; answer: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
  };
}

export function JsonLdScript({ data }: { data: JsonLd | JsonLd[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
