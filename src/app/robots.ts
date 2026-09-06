import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/admin", "/business-dashboard", "/buscar", "/favoritos", "/offline", "/promociones/canje/"] }],
    sitemap: `${APP_URL}/sitemap.xml`,
  };
}
