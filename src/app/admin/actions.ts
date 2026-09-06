"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/data/admin-auth";
import { updateLeadStatus } from "@/lib/data/leads";
import { setPlaceFlags, upsertPlace } from "@/lib/data/places";
import { savePromotion, setPromotionStatus } from "@/lib/data/promotions";
import { updateRental } from "@/lib/data/rentals";
import { syncGroup, syncSource } from "@/lib/data/sync";
import { LeadStatus, PlaceCategory, PromotionStatus, RentalStatus } from "@/lib/schemas";
import { SYNC_GROUPS, type SyncableSourceId } from "@/lib/sources/registry";
import { logger } from "@/lib/logger";

function str(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const num = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v === null ? null : Number(v);
};

export async function rentalStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = z.string().parse(fd.get("id"));
  const status = RentalStatus.parse(fd.get("status"));
  await updateRental(id, { status });
  logger.info("admin.rental.status", { id, status, by: admin.email });
  revalidatePath("/admin/alquileres");
  revalidatePath("/alquileres");
}

export async function rentalFlagsAction(fd: FormData) {
  await requireAdmin();
  const id = z.string().parse(fd.get("id"));
  const label = str(fd, "verification_label");
  await updateRental(id, {
    featured: bool(fd, "featured"),
    sponsored: bool(fd, "sponsored"),
    verified: bool(fd, "verified"),
    verification_label: label ? (label as "VERIFICADO" | "ANUNCIANTE_VERIFICADO" | "INMOBILIARIA_VERIFICADA") : null,
  });
  revalidatePath("/admin/alquileres");
  revalidatePath("/alquileres");
}

export async function promotionStatusAction(fd: FormData) {
  await requireAdmin();
  await setPromotionStatus(z.string().parse(fd.get("id")), PromotionStatus.parse(fd.get("status")));
  revalidatePath("/admin/promociones");
  revalidatePath("/promociones");
}

export async function savePromotionAction(fd: FormData) {
  await requireAdmin();
  const discount = z.enum(["PERCENTAGE", "FIXED_AMOUNT", "FREE_ITEM", "TWO_FOR_ONE", "SPECIAL_PRICE", "OTHER"]).parse(fd.get("discount_type"));
  await savePromotion({
    id: str(fd, "id") ?? undefined,
    business_id: null,
    business_name: z.string().min(2).parse(fd.get("business_name")),
    place_id: str(fd, "place_id"),
    title: z.string().min(4).parse(fd.get("title")),
    slug: str(fd, "slug") ?? "",
    description: str(fd, "description"),
    conditions: str(fd, "conditions"),
    discount_type: discount,
    discount_value: num(fd, "discount_value"),
    headline: str(fd, "headline"),
    promo_code: str(fd, "promo_code"),
    redemption_methods: (["CODE", "QR", "SHOW_SCREEN", "LINK"] as const).filter((m) => bool(fd, `method_${m}`)),
    redirect_url: str(fd, "redirect_url"),
    start_at: new Date(str(fd, "start_at") ?? Date.now()).toISOString(),
    end_at: str(fd, "end_at") ? new Date(str(fd, "end_at")!).toISOString() : null,
    maximum_redemptions: num(fd, "maximum_redemptions"),
    current_redemptions: 0,
    featured: bool(fd, "featured"),
    sponsored: bool(fd, "sponsored"),
    web_exclusive: bool(fd, "web_exclusive"),
    status: PromotionStatus.parse(fd.get("status") ?? "ACTIVE"),
    terms: str(fd, "terms"),
    image_url: str(fd, "image_url"),
    category: str(fd, "category"),
    district: str(fd, "district"),
    latitude: num(fd, "latitude"),
    longitude: num(fd, "longitude"),
    is_demo: bool(fd, "is_demo"),
  });
  revalidatePath("/admin/promociones");
  revalidatePath("/promociones");
  revalidatePath("/");
}

export async function savePlaceAction(fd: FormData) {
  await requireAdmin();
  await upsertPlace({
    id: str(fd, "id") ?? undefined,
    name: z.string().min(2).parse(fd.get("name")),
    category: PlaceCategory.parse(fd.get("category")),
    subcategory: str(fd, "subcategory"),
    description: str(fd, "description"),
    address: str(fd, "address"),
    postal_code: str(fd, "postal_code"),
    district: str(fd, "district"),
    latitude: num(fd, "latitude"),
    longitude: num(fd, "longitude"),
    phone: str(fd, "phone"),
    website: str(fd, "website"),
    instagram: str(fd, "instagram"),
    facebook: str(fd, "facebook"),
    price_range: (str(fd, "price_range") as "€" | "€€" | "€€€" | "€€€€" | null) ?? null,
    image_url: str(fd, "image_url"),
    featured: bool(fd, "featured"),
    sponsored: bool(fd, "sponsored"),
    verified: bool(fd, "verified"),
  });
  revalidatePath("/admin/lugares");
  revalidatePath("/lugares");
}

export async function placeFlagsAction(fd: FormData) {
  await requireAdmin();
  await setPlaceFlags(z.string().parse(fd.get("id")), { featured: bool(fd, "featured"), sponsored: bool(fd, "sponsored"), verified: bool(fd, "verified"), status: bool(fd, "hidden") ? "HIDDEN" : "PUBLISHED" });
  revalidatePath("/admin/lugares");
  revalidatePath("/lugares");
}

export async function leadStatusAction(fd: FormData) {
  await requireAdmin();
  await updateLeadStatus(z.string().parse(fd.get("id")), LeadStatus.parse(fd.get("status")));
  revalidatePath("/admin/leads");
}

export async function runSyncAction(fd: FormData) {
  const admin = await requireAdmin();
  const target = z.string().parse(fd.get("target"));
  if (target in SYNC_GROUPS) await syncGroup(target, { triggeredBy: `admin:${admin.email}` });
  else await syncSource(target as SyncableSourceId, { triggeredBy: `admin:${admin.email}` });
  revalidatePath("/admin/fuentes");
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function businessClaimAction(fd: FormData) {
  await requireAdmin();
  const { resolveBusinessClaim } = await import("@/lib/data/businesses");
  const claim = await resolveBusinessClaim(z.string().parse(fd.get("id")), z.enum(["VERIFYING", "APPROVED", "REJECTED"]).parse(fd.get("status")));
  if (claim && claim.status !== "VERIFYING") {
    const [{ notifyClaim }, { getPlaceById }] = await Promise.all([import("@/lib/notifications"), import("@/lib/data/places")]);
    const place = claim.place_id ? await getPlaceById(claim.place_id) : null;
    await notifyClaim(claim, place?.name ?? null);
  }
  revalidatePath("/admin/negocios");
  revalidatePath("/admin/captacion");
  revalidatePath("/lugares");
}

/** RGPD: elimina la cuenta y todos sus datos (perfil, favoritos, anuncios, leads asociados, negocios) */
export async function deleteUserAction(fd: FormData) {
  const admin = await requireAdmin();
  const userId = z.string().uuid().parse(fd.get("user_id"));
  const { deleteUserAndData } = await import("@/lib/data/gdpr");
  await deleteUserAndData(userId);
  logger.info("admin.user.deleted", { userId, by: admin.email });
  revalidatePath("/admin/usuarios");
}
