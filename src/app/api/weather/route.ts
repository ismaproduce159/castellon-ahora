import { ok, withHandler } from "@/lib/api";
import { getWeather } from "@/lib/data/weather";

export async function GET() {
  return withHandler("weather", async () => {
    const weather = await getWeather();
    if (!weather) return ok({ weather: null, error: "Información temporalmente no disponible" }, { status: 503 });
    return ok({ weather }, { cache: "public, s-maxage=300, stale-while-revalidate=600" });
  });
}
