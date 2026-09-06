import "server-only";
import { z } from "zod";

/**
 * Variables de entorno de SERVIDOR validadas con Zod.
 * Nunca importar desde componentes cliente.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(""),
  AEMET_API_KEY: z.string().default(""),
  AEMET_MUNICIPIO_ID: z.string().default("12040"),
  URBAN_GTFS_URL: z.string().default(""),
  GVA_GTFS_URL: z
    .string()
    .default(
      "https://dadesobertes.gva.es/dataset/2f380ffd-b389-4ff4-9f7c-be92b30fbf28/resource/3c8a2e6b-5b5e-49f5-872f-5f33fcd52547/download/gtfs.zip",
    ),
  ADMIN_EMAIL: z.string().default(""),
  CRON_SECRET: z.string().default(""),
  SCRAPER_USER_AGENT: z
    .string()
    .default("CastellonAhoraBot/0.1 (+https://example.com/bot; contacto@example.com)"),
  SENTRY_DSN: z.string().default(""),
});

export const serverEnv = schema.parse(process.env);

export const adminEmails = serverEnv.ADMIN_EMAIL.split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function hasServiceRole(): boolean {
  return Boolean(serverEnv.NEXT_PUBLIC_SUPABASE_URL && serverEnv.SUPABASE_SERVICE_ROLE_KEY);
}

export const isDev = serverEnv.NODE_ENV === "development";
