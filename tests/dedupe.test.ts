import { describe, expect, it } from "vitest";
import { createMemoryStore } from "@/lib/data/memory-store";
import { MemorySink } from "@/lib/sources/memory-sink";
import type { Sink } from "@/lib/sources/types";
import { stableHash } from "@/lib/text";
import type { News } from "@/lib/schemas";

const news = (over: Partial<News> = {}): News => {
  const n: News = { id: "castello_news:a", slug: "a", title: "Título", summary: null, category: null, topics: [], published_at: "2026-09-06T09:00:00+02:00", image_url: null, official: true, priority: 0, source_id: "castello_news", source_name: "Ayto", source_url: "https://www.castello.es/x", source_external_id: "a", source_hash: null, scraped_at: "2026-09-06T10:00:00Z", source_updated_at: null, ...over };
  n.source_hash = stableHash({ ...n, scraped_at: null, source_hash: null });
  return n;
};

describe("deduplicación y detección de cambios", () => {
  it("cuenta creados, sin cambios y actualizados por hash", async () => {
    const sink: Sink = new MemorySink(createMemoryStore());
    expect(await sink.upsertNews([news()], "castello_news")).toEqual({ created: 1, updated: 0, unchanged: 0 });
    expect(await sink.upsertNews([news({ scraped_at: "2026-09-06T12:00:00Z" })], "castello_news")).toEqual({ created: 0, updated: 0, unchanged: 1 });
    expect(await sink.upsertNews([news({ title: "Otro título" })], "castello_news")).toEqual({ created: 0, updated: 1, unchanged: 0 });
  });
  it("el hash es estable e independiente del orden de claves", () => {
    expect(stableHash({ a: 1, b: [1, 2] })).toBe(stableHash({ b: [1, 2], a: 1 }));
    expect(stableHash({ a: 1 })).not.toBe(stableHash({ a: 2 }));
  });
});
