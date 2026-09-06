import Link from "next/link";
import { FavoritesSync } from "@/components/account/favorites-sync";
import { PushOptIn } from "@/components/account/push-opt-in";
import { MagicLinkLogin } from "@/components/account/magic-link-login";
import { FavoritesList } from "@/components/common/favorites-list";
import { PageHeader } from "@/components/common/section";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser } from "@/lib/supabase/server";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Mi cuenta", description: "Accede para sincronizar tus favoritos y gestionar tus anuncios.", path: "/cuenta", noIndex: true });

export default async function AccountPage({ searchParams }: PageProps<"/cuenta">) {
  const sp = await searchParams;
  const user = isSupabaseConfigured() ? await getCurrentUser() : null;
  return (
    <>
      <PageHeader title="Mi cuenta" subtitle="Sin cuenta, tus favoritos se guardan en este dispositivo. Con cuenta, se sincronizan entre dispositivos." />
      <div className="container-app grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
          {!isSupabaseConfigured() ? (
            <p className="text-sm text-muted-foreground">Las cuentas requieren Supabase Auth (no configurado). Los favoritos funcionan igualmente en este dispositivo.</p>
          ) : user ? (
            <div className="space-y-3 text-sm">
              <p>Sesión iniciada como <strong>{user.email}</strong>.</p>
              <FavoritesSync userId={user.id} />
              <div className="flex flex-wrap gap-2">
                <Link href="/business-dashboard" className="rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted">Panel de negocio</Link>
                <Link href="/cuenta?logout=1" className="rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted">Cerrar sesión</Link>
                <PushOptIn />
              </div>
              <p className="text-xs text-muted-foreground">Puedes solicitar la eliminación de tu cuenta y datos desde <Link href="/contacto" className="underline">contacto</Link> (RGPD).</p>
            </div>
          ) : (
            <>
              <h2 className="font-semibold">Entrar o crear cuenta</h2>
              <MagicLinkLogin next="/cuenta" logout={sp.logout === "1"} hint="Te enviamos un enlace de acceso; sin contraseñas." />
            </>
          )}
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold">Mis favoritos</h2>
          <FavoritesList />
        </div>
      </div>
    </>
  );
}
