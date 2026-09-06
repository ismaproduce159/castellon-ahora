import "server-only";
import { NewsSchema, type News } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { getMemoryStore } from "./memory-store";
import { ensureFresh, ensureFreshDb, isDbMode } from "./sync";
import { parseRows } from "./util";

export interface NewsQuery {
  limit?: number;
  topic?: string;
  prioritized?: boolean;
}

export async function getNews(q: NewsQuery = {}): Promise<News[]> {
  const limit = q.limit ?? 20;
  let items: News[];
  if (isDbMode()) {
    await ensureFreshDb("castello_news", 60);
    items = await memo("news:all", TTL.medium, async () => {
      const { data, error } = await getSupabaseAdmin()!.from("news").select("*").order("published_at", { ascending: false }).limit(200);
      if (error) throw new Error(error.message);
      return parseRows(NewsSchema, data, "news");
    });
  } else {
    await ensureFresh("castello_news", 60);
    items = [...getMemoryStore().news.values()];
  }
  return items
    .filter((n) => !q.topic || n.topics.includes(q.topic))
    .sort((a, b) => (q.prioritized ? b.priority - a.priority || b.published_at.localeCompare(a.published_at) : b.published_at.localeCompare(a.published_at)))
    .slice(0, limit);
}

export async function getNewsLastSync(): Promise<string | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("source_sync_runs").select("finished_at").eq("source_id", "castello_news").neq("status", "RUNNING").order("started_at", { ascending: false }).limit(1).maybeSingle();
    return (data as { finished_at: string | null } | null)?.finished_at ?? null;
  }
  const t = getMemoryStore().syncedAt.get("castello_news");
  return t ? new Date(t).toISOString() : null;
}
