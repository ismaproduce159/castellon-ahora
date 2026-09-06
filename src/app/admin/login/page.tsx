import { AdminLogin } from "@/components/admin/admin-login";
import { isSupabaseConfigured } from "@/lib/config";

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Acceso</h1>
      {!isSupabaseConfigured() ? (
        <p className="mt-2 text-sm text-muted-foreground">Supabase no está configurado. En desarrollo el panel es accesible en <a className="underline" href="/admin">/admin</a> sin autenticación.</p>
      ) : (
        <AdminLogin next={typeof sp.next === "string" ? sp.next : "/admin"} logout={sp.logout === "1"} />
      )}
    </div>
  );
}
