import { requireAdmin } from "@/lib/data/admin-auth";
import { adminEmails } from "@/lib/env.server";
import { isDbMode } from "@/lib/data/sync";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { deleteUserAction } from "../actions";

export default async function AdminUsersPage() {
  const session = await requireAdmin();
  let users: Array<{ id: string; email: string | null; created_at: string; last_sign_in_at: string | null }> = [];
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.auth.admin.listUsers({ perPage: 200 });
    users = (data?.users ?? []).map((u) => ({ id: u.id, email: u.email ?? null, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at ?? null }));
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Usuarios</h1>
      <p className="text-sm text-muted-foreground">Sesión: {session.email}. Administradores por ADMIN_EMAIL: {adminEmails.join(", ") || "—"}. Añade más en la tabla admin_users.</p>
      <p className="text-xs text-muted-foreground">Cumplimiento RGPD: la eliminación completa de una cuenta y sus datos (perfil, favoritos, anuncios, leads) se realiza desde Supabase (auth.admin.deleteUser) con borrado en cascada de las tablas relacionadas.</p>
      <ul className="space-y-1 text-sm">{users.map((u) => <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card px-3 py-1.5 ring-1 ring-foreground/[0.07] shadow-sm"><span>{u.email ?? u.id} <span className="text-xs text-muted-foreground">· alta {u.created_at.slice(0, 10)} · último acceso {u.last_sign_in_at?.slice(0, 10) ?? "—"}</span></span>{u.email?.toLowerCase() !== session.email.toLowerCase() ? <form action={deleteUserAction}><input type="hidden" name="user_id" value={u.id} /><button className="rounded-full border border-destructive/40 px-2 py-0.5 text-xs text-destructive hover:bg-destructive/10">Eliminar cuenta y datos</button></form> : null}</li>)}{!users.length ? <li className="text-muted-foreground">{isDbMode() ? "Sin usuarios." : "Modo memoria: sin usuarios."}</li> : null}</ul>
    </div>
  );
}
