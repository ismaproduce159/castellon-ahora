"use server";
import { redirect } from "next/navigation";
import { deleteUserAndData } from "@/lib/data/gdpr";
import { logger } from "@/lib/logger";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase/server";

/** Palabra que el usuario debe escribir para confirmar el borrado (evita borrados por error). */
const CONFIRM_WORD = "ELIMINAR";

/**
 * Eliminación de la cuenta por el propio usuario (RGPD art. 17; requisito de App Store 5.1.1(v) y de Google Play).
 * Borra anuncios, reclamaciones, suscripciones push y la cuenta de Auth; anonimiza canjes de promociones.
 */
export async function deleteMyAccount(formData: FormData): Promise<void> {
  const confirm = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (confirm !== CONFIRM_WORD) redirect("/cuenta?delete_error=confirm#eliminar-cuenta");
  const user = await getCurrentUser();
  if (!user) redirect("/cuenta");
  try {
    await deleteUserAndData(user.id);
    logger.info("account.deleted", { userId: user.id });
  } catch (err) {
    logger.error("account.delete_failed", { userId: user.id, error: err instanceof Error ? err.message : String(err) });
    redirect("/cuenta?delete_error=server#eliminar-cuenta");
  }
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut().catch(() => undefined);
  redirect("/cuenta?deleted=1");
}
