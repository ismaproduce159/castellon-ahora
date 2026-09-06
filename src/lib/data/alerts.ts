import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { RentalAlertSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

export type RentalAlert = z.infer<typeof RentalAlertSchema>;

export const RentalAlertInputSchema = z.object({
  email: z.string().email(),
  zone_slug: z.string().nullable().default(null),
  max_price: z.coerce.number().positive().nullable().default(null),
  min_bedrooms: z.coerce.number().int().min(0).nullable().default(null),
  property_type: z.string().nullable().default(null),
  website: z.string().max(0).optional(),
});

declare global {
  var __castellonAlerts: RentalAlert[] | undefined;
}
const memory = () => (globalThis.__castellonAlerts ??= []);

/** Guarda una alerta (arquitectura §81). El envío de avisos se activará con el proveedor de notificaciones. */
export async function createRentalAlert(input: unknown): Promise<{ ok: true; alert: RentalAlert } | { ok: false; error: string }> {
  const parsed = RentalAlertInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { website: _hp, ...data } = parsed.data;
  void _hp;
  const alert = RentalAlertSchema.parse({ ...data, id: randomUUID(), active: true, confirmed_at: null, created_at: new Date().toISOString() });
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("rental_alerts").insert(alert);
    if (error) throw new Error(error.message);
  } else memory().unshift(alert);
  return { ok: true, alert };
}

export async function listRentalAlerts(): Promise<RentalAlert[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("rental_alerts").select("*").order("created_at", { ascending: false }).limit(300);
    return parseRows(RentalAlertSchema, data, "alerts");
  }
  return memory();
}
