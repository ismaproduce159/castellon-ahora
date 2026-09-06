import type { Metadata } from "next";
import { APP_NAME, APP_URL } from "@/lib/config";
import { localeAlternates } from "@/i18n/routing";

interface PageMeta {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  noIndex?: boolean;
  publishedTime?: string;
}

/** Metadata coherente: título con marca, canonical, OpenGraph y Twitter Cards. */
export function buildMetadata(m: PageMeta): Metadata {
  const url = `${APP_URL}${m.path}`;
  const title = m.title.includes(APP_NAME) ? m.title : `${m.title} | ${APP_NAME}`;
  const images = m.image ? [{ url: m.image }] : [{ url: `${APP_URL}/opengraph-image`, width: 1200, height: 630 }];
  return {
    // absolute: evita que la plantilla del layout vuelva a añadir el nombre de la app
    title: { absolute: title },
    description: m.description,
    alternates: { canonical: url, languages: localeAlternates(m.path, APP_URL) },
    robots: m.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title, description: m.description, url, siteName: APP_NAME, locale: "es_ES", type: m.type ?? "website", images, ...(m.publishedTime ? { publishedTime: m.publishedTime } : {}) },
    twitter: { card: "summary_large_image", title, description: m.description, images: images.map((i) => i.url) },
  };
}
