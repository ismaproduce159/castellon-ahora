import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/text";
import { getPlaceBySlug, setPlaceBusiness } from "./places";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

export const BusinessClaimSchema = z.object({
  id: z.string(),
  place_id: z.string().nullable(),
  business_id: z.string().nullable(),
  user_id: z.string().nullable(),
  requester_name: z.string().min(2).max(80),
  requester_email: z.string().email(),
  requester_phone: z.string().nullable(),
  message: z.string().max(1000).nullable(),
  business_name: z.string().min(2).max(120),
  status: z.enum(["PENDING", "VERIFYING", "APPROVED", "REJECTED"]).default("PENDING"),
  created_at: z.string(),
  resolved_at: z.string().nullable(),
});
export type BusinessClaim = z.infer<typeof BusinessClaimSchema>;

export const BusinessClaimInputSchema = z.object({
  business_name: z.string().min(2).max(120),
  place_slug: z.string().nullable().default(null),
  requester_name: z.string().min(2).max(80),
  requester_email: z.string().email(),
  requester_phone: z.string().nullable().default(null),
  message: z.string().max(1000).nullable().default(null),
  website: z.string().max(0).optional(),
});

declare global {
  var __castellonClaims: BusinessClaim[] | undefined;
}
const memory = () => (globalThis.__castellonClaims ??= []);

export async function createBusinessClaim(input: unknown, userId: string | null = null): Promise<{ ok: true; claim: BusinessClaim } | { ok: false; error: string }> {
  const parsed = BusinessClaimInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const place = parsed.data.place_slug ? await getPlaceBySlug(parsed.data.place_slug) : null;
  const claim = BusinessClaimSchema.parse({
    id: randomUUID(),
    place_id: place?.id ?? null,
    business_id: null,
    user_id: userId,
    requester_name: parsed.data.requester_name,
    requester_email: parsed.data.requester_email,
    requester_phone: normalizePhone(parsed.data.requester_phone),
    message: parsed.data.message,
    business_name: parsed.data.business_name,
    status: "PENDING",
    created_at: new Date().toISOString(),
    resolved_at: null,
  });
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("business_claims").insert(claim);
    if (error) throw new Error(error.message);
  } else memory().unshift(claim);
  return { ok: true, claim };
}

export async function listBusinessClaims(): Promise<BusinessClaim[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("business_claims").select("*").order("created_at", { ascending: false }).limit(300);
    return parseRows(BusinessClaimSchema, data, "claims");
  }
  return memory();
}

/** Aprobar: crea el negocio, lo vincula a la ficha y la marca verificada. Rechazar/verificar: cambia estado. */
export async function resolveBusinessClaim(id: string, status: "VERIFYING" | "APPROVED" | "REJECTED"): Promise<BusinessClaim | null> {
  const now = new Date().toISOString();
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { data } = await db.from("business_claims").select("*").eq("id", id).maybeSingle();
    const claim = data ? BusinessClaimSchema.safeParse(data).data : null;
    if (!claim) return null;
    let businessId = claim.business_id;
    if (status === "APPROVED" && !businessId) {
      const { data: b, error } = await db.from("businesses").insert({ name: claim.business_name, contact_email: claim.requester_email, contact_phone: claim.requester_phone, owner_user_id: claim.user_id, verified: true }).select("id").single();
      if (error) throw new Error(error.message);
      businessId = (b as { id: string }).id;
      if (claim.place_id) await setPlaceBusiness(claim.place_id, businessId);
    }
    await db.from("business_claims").update({ status, business_id: businessId, resolved_at: status === "VERIFYING" ? null : now }).eq("id", id);
    return { ...claim, status, business_id: businessId, resolved_at: status === "VERIFYING" ? null : now };
  }
  const claim = memory().find((c) => c.id === id);
  if (!claim) return null;
  claim.status = status;
  claim.resolved_at = status === "VERIFYING" ? null : now;
  if (status === "APPROVED") {
    claim.business_id = claim.business_id ?? randomUUID();
    if (claim.place_id) await setPlaceBusiness(claim.place_id, claim.business_id);
  }
  return claim;
}
