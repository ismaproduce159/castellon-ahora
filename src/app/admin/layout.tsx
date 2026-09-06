import Link from "next/link";
import { headers } from "next/headers";
import { getAdminSession } from "@/lib/data/admin-auth";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata = { title: "Administración", robots: { index: false, follow: false } };

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/alquileres", "Alquileres"],
  ["/admin/promociones", "Promociones"],
  ["/admin/lugares", "Lugares"],
  ["/admin/leads", "Leads"],
  ["/admin/negocios", "Negocios"],
  ["/admin/captacion", "Captación"],
  ["/admin/reportes", "Reportes"],
  ["/admin/fuentes", "Fuentes"],
  ["/admin/categorias", "Categorías"],
  ["/admin/publicidad", "Publicidad"],
  ["/admin/usuarios", "Usuarios"],
] as const;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const h = await headers();
  const path = h.get("x-invoke-path") ?? "";
  const session = await getAdminSession();
  const isLogin = path.startsWith("/admin/login");
  if (!session && !isLogin) {
    // /admin/login se renderiza sin sesión; el resto exige requireAdmin() en cada página
    return <div className="container-app py-10">{children}</div>;
  }
  return (
    <div className="container-app py-6">
      {session?.devBypass ? <p className="mb-4 rounded-xl border border-sun/50 bg-sun/10 px-3 py-2 text-sm">Modo desarrollo sin Supabase: acceso local sin autenticación. En producción el panel exige cuenta de administrador.</p> : null}
      <div className="flex flex-col gap-6 lg:flex-row">
        <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 scrollbar-none lg:mx-0 lg:w-48 lg:flex-col lg:px-0" aria-label="Administración">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted">{label}</Link>
          ))}
          {isSupabaseConfigured() ? <Link href="/admin/login?logout=1" className="shrink-0 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Salir</Link> : null}
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
