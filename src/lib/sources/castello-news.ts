import * as cheerio from "cheerio";
import { fetchText } from "@/lib/http";
import { detectTopics, newsPriority, NewsSchema, type News, type SourceDefinition } from "@/lib/schemas";
import { htmlToText, slugify, stableHash, truncate } from "@/lib/text";
import { parseSpanishDate } from "@/lib/time";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * Noticias oficiales del Ayuntamiento de Castelló (portal Liferay).
 * No existe RSS público (comprobado 2026-09-06: /es/rss, /rss.xml y el asset
 * publisher devuelven HTML/404). robots.txt permite todo. Se hace scraping ligero
 * del listado y se lee el primer párrafo del artículo para el resumen.
 * Nunca se almacena el artículo completo.
 */
export const CASTELLO_NEWS_SOURCE: SourceDefinition = {
  id: "castello_news",
  name: "Ayuntamiento de Castelló — Noticias",
  owner: "Ajuntament de Castelló de la Plana",
  url: "https://www.castello.es/es/noticies",
  kind: "html",
  licence: "Información pública municipal. Se muestra título, fecha, categoría y resumen breve con enlace a la fuente oficial.",
  attribution: "Fuente: Ayuntamiento de Castelló",
  frequency_minutes: 60,
  restrictions: "No almacenar artículos completos. Enlazar siempre a la fuente. Rate limit 1 req/s.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

const BASE = "https://www.castello.es";

export interface NewsListItem {
  title: string;
  url: string;
  image_url: string | null;
  date: string | null; // YYYY-MM-DD
  categories: string[];
}

export interface NewsParsedItem extends NewsListItem {
  summary: string | null;
}

/** Parsea el listado de noticias. Exportado para tests. */
export function parseNewsListing(html: string): NewsListItem[] {
  const $ = cheerio.load(html);
  const items: NewsListItem[] = [];
  const seen = new Set<string>();
  $("li.three-columns-news__item").each((_, li) => {
    const a = $(li).find("a.three-columns-news__item__link").first();
    const href = a.attr("href");
    if (!href) return;
    const url = new URL(href, BASE);
    url.searchParams.delete("redirect");
    const key = url.toString();
    if (seen.has(key)) return;
    seen.add(key);
    const img = $(li).find("img").first().attr("src");
    items.push({
      title: a.find("h3").text().trim() || a.text().trim(),
      url: key,
      image_url: img ? new URL(img, BASE).toString() : null,
      date: parseSpanishDate($(li).find(".three-columns-news__item__date").first().text().trim()),
      categories: $(li)
        .find(".three-columns-news__item__category span")
        .map((_, s) => $(s).text().trim())
        .get()
        .filter(Boolean),
    });
  });
  return items;
}

/** Primer párrafo sustantivo del cuerpo del artículo. Exportado para tests. */
export function parseNewsSummary(html: string): string | null {
  const $ = cheerio.load(html);
  const body = $(".news-detail-content__body").first();
  const scope = body.length ? body : $("body");
  let summary: string | null = null;
  scope.find("p").each((_, p) => {
    if (summary) return;
    const t = htmlToText($(p).html() ?? "");
    if (t.length >= 80) summary = truncate(t.replace(/^\d{1,2} de [a-zñ]+ de \d{4}\.?\s*/i, ""), 280);
  });
  return summary;
}

export function createCastelloNewsAdapter(options: { maxDetailPages?: number } = {}): SourceAdapter<string, NewsParsedItem, News> {
  const maxDetail = options.maxDetailPages ?? 15;
  return {
    definition: CASTELLO_NEWS_SOURCE,

    async fetch() {
      return fetchText(`${BASE}/es/noticies`, { timeoutMs: 20000, minIntervalMs: 1000, revalidate: 0 });
    },

    async parse(html, ctx) {
      const list = parseNewsListing(html);
      ctx.log.info("news.list", { count: list.length });
      const out: NewsParsedItem[] = [];
      for (const [i, item] of list.entries()) {
        let summary: string | null = null;
        if (i < maxDetail) {
          try {
            const page = await fetchText(item.url, { timeoutMs: 20000, minIntervalMs: 1000, revalidate: 0 });
            summary = parseNewsSummary(page);
          } catch (err) {
            ctx.warnings.push(`Sin resumen para ${item.url}: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
        out.push({ ...item, summary });
      }
      return out;
    },

    normalize(parsed, ctx) {
      const now = ctx.now.toISOString();
      const seen = new Set<string>();
      return parsed
        .filter((p) => p.title && p.date)
        .filter((p) => {
          // El listado repite noticias (versión escritorio + carrusel móvil)
          const key = new URL(p.url).pathname;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((p) => {
          const topics = detectTopics(`${p.title} ${p.categories.join(" ")} ${p.summary ?? ""}`);
          const external = new URL(p.url).pathname.split("/").filter(Boolean).pop() ?? p.url;
          const item: News = {
            id: `${CASTELLO_NEWS_SOURCE.id}:${external}`,
            slug: slugify(`${p.date}-${p.title}`),
            title: p.title,
            summary: p.summary,
            category: p.categories[0] ?? null,
            topics,
            published_at: `${p.date}T09:00:00+02:00`,
            image_url: p.image_url,
            official: true,
            priority: newsPriority(topics),
            source_id: CASTELLO_NEWS_SOURCE.id,
            source_name: "Ayuntamiento de Castelló",
            source_url: p.url,
            source_external_id: external,
            source_hash: null,
            scraped_at: now,
            source_updated_at: null,
          };
          item.source_hash = stableHash({ ...item, scraped_at: null, source_hash: null });
          return item;
        });
    },

    validate(items): ValidationOutcome<News> {
      const valid: News[] = [];
      const invalid: ValidationOutcome<News>["invalid"] = [];
      for (const item of items) {
        const r = NewsSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
      }
      return { valid, invalid };
    },

    async save(items, ctx) {
      // La foto de la noticia es de la fuente oficial: se guarda una copia propia (el optimizador de Vercel
      // no alcanza castello.es y las URL oficiales caducan). El hash de sincronización se calcula con la URL
      // original, así cada imagen se copia una sola vez.
      for (const item of items) {
        if (!item.image_url || /\/storage\/v1\/object\/public\/source-images\//.test(item.image_url)) continue;
        const copy = await ctx.sink.mirrorImage(item.image_url, "news");
        if (copy) item.image_url = copy;
        else ctx.warnings.push(`No se pudo copiar la imagen de «${item.title.slice(0, 40)}»`);
      }
      return ctx.sink.upsertNews(items, CASTELLO_NEWS_SOURCE.id);
    },
  };
}
