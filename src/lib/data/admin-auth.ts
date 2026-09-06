import "server-only";
import { redirect } from "next/navigation";
import { adminEmails, isDev } from "@/lib/env.server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";

export interface AdminSession {
  email: string;
  userId: string | null;
  /** true cuando se accede sin autenticación real (solo desarrollo sin Supabase) */
  devBypass: boolean;
}

/**
 * Autorización del panel:
 *  - Con Supabase: usuario autenticado cuyo email está en ADMIN_EMAIL o en admin_users.
 *  - Sin Supabase y en desarrollo: acceso local sin auth (banner visible). En producción → 404.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase!.auth.getUser();
    const user = data.user;
    if (!user?.email) return null;
    const email = user.email.toLowerCase();
    if (adminEmails.includes(email)) return { email, userId: user.id, devBypass: false };
    const admin = getSupabaseAdmin();
    if (admin) {
      const { data: row } = await admin.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
      if (row) return { email, userId: user.id, devBypass: false };
    }
    return null;
  }
  if (isDev) return { email: "dev@localhost", userId: null, devBypass: true };
  return null;
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (session) return session;
  if (isSupabaseConfigured()) redirect("/admin/login?next=/admin");
  redirect("/");
}
