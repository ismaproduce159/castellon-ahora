import "server-only";
import { logger } from "@/lib/logger";
import { WeatherSnapshotSchema, type WeatherSnapshot } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo } from "./cache";
import { getMemoryStore } from "./memory-store";
import { ensureFresh, isDbMode, syncSource } from "./sync";
import { parseRow } from "./util";

const MAX_AGE_MINUTES = 45;

/** Último snapshot meteorológico; sincroniza si está caducado. Nunca lanza. */
export async function getWeather(): Promise<WeatherSnapshot | null> {
  try {
    if (isDbMode()) {
      return await memo("weather:latest", 60_000, async () => {
        const db = getSupabaseAdmin()!;
        const latest = async () => parseRow(WeatherSnapshotSchema, (await db.from("weather_snapshots").select("*").order("fetched_at", { ascending: false }).limit(1).maybeSingle()).data, "weather");
        let snap = await latest();
        const stale = !snap || Date.now() - new Date(snap.fetched_at).getTime() > MAX_AGE_MINUTES * 60000;
        if (stale) {
          await syncSource("aemet", { triggeredBy: "on-demand" });
          snap = (await latest()) ?? snap;
        }
        return snap;
      });
    }
    await ensureFresh("aemet", 30);
    return getMemoryStore().weather;
  } catch (err) {
    logger.error("weather.failed", { error: String(err) });
    return null;
  }
}
