import "server-only";
import { BeachSchema, type Beach } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { BEACHES } from "./seed-demo";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

export async function getBeaches(): Promise<Beach[]> {
  if (isDbMode()) {
    return memo("beaches", TTL.long, async () => {
      const { data } = await getSupabaseAdmin()!.from("beaches").select("*").order("name");
      const rows = parseRows(BeachSchema, data, "beaches");
      return rows.length ? rows : BEACHES;
    });
  }
  return BEACHES;
}

export async function getBeachBySlug(slug: string): Promise<Beach | null> {
  return (await getBeaches()).find((b) => b.slug === slug) ?? null;
}
