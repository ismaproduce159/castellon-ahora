import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/**
 * Derecho de supresión: borra los datos de un usuario en todas las tablas y su cuenta de Auth.
 * Las tablas con `on delete cascade` sobre auth.users se limpian solas; el resto se borra explícitamente.
 */
export async function deleteUserAndData(userId: string): Promise<void> {
  const db = getSupabaseAdmin();
  if (!db) throw new Error("Supabase no configurado");
  const { data: rentals } = await db.from("rental_listings").select("id").eq("owner_user_id", userId);
  const rentalIds = ((rentals ?? []) as Array<{ id: string }>).map((r) => r.id);
  if (rentalIds.length) {
    await db.from("rental_leads").delete().in("rental_listing_id", rentalIds);
    await db.from("rental_images").delete().in("rental_listing_id", rentalIds);
    await db.from("rental_listings").delete().in("id", rentalIds);
  }
  await db.from("business_claims").delete().eq("user_id", userId);
  await db.from("businesses").update({ owner_user_id: null }).eq("owner_user_id", userId);
  await db.from("promotion_redemptions").update({ user_id: null }).eq("user_id", userId);
  await db.from("push_subscriptions").delete().eq("user_id", userId);
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
}
