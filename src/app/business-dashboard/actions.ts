"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createOwnedPromotion, updateOwnedPlace } from "@/lib/data/business-owner";
import { getCurrentUser } from "@/lib/supabase/server";

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() ? v.trim() : null;
};

export async function updateOwnPlaceAction(fd: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const hours = str(fd, "opening_hours");
  await updateOwnedPlace(user.id, z.string().parse(fd.get("place_id")), {
    description: str(fd, "description"),
    phone: str(fd, "phone"),
    website: str(fd, "website"),
    instagram: str(fd, "instagram"),
    facebook: str(fd, "facebook"),
    image_url: str(fd, "image_url"),
    price_range: (str(fd, "price_range") as "€" | "€€" | "€€€" | "€€€€" | null) ?? null,
    opening_hours: hours ? Object.fromEntries(hours.split("\n").map((l) => l.split(":").map((s) => s.trim())).filter((p) => p.length >= 2).map(([k, ...v]) => [k, v.join(":")])) : null,
  });
  revalidatePath("/business-dashboard");
  revalidatePath("/lugares");
}

export async function createOwnPromotionAction(fd: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const value = str(fd, "discount_value");
  const max = str(fd, "maximum_redemptions");
  await createOwnedPromotion(user.id, z.string().parse(fd.get("business_id")), {
    title: z.string().min(4).parse(fd.get("title")),
    headline: str(fd, "headline"),
    description: str(fd, "description"),
    conditions: str(fd, "conditions"),
    discount_type: z.enum(["PERCENTAGE", "FIXED_AMOUNT", "FREE_ITEM", "TWO_FOR_ONE", "SPECIAL_PRICE", "OTHER"]).parse(fd.get("discount_type")),
    discount_value: value ? Number(value) : null,
    promo_code: str(fd, "promo_code"),
    start_at: new Date(str(fd, "start_at") ?? Date.now()).toISOString(),
    end_at: str(fd, "end_at") ? new Date(str(fd, "end_at")!).toISOString() : null,
    maximum_redemptions: max ? Number(max) : null,
    place_id: str(fd, "place_id"),
  });
  revalidatePath("/business-dashboard");
}
