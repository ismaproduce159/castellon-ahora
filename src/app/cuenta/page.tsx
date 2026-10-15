import Link from "next/link";
import { DeleteAccount } from "@/components/account/delete-account";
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
          ) : sp.deleted === "1" ? (
            <p className="rounded-xl bg-pine/10 p-3 text-sm text-pine">Tu cuenta y tus datos se han eliminado. Gracias por haber usado Castellón Ahora.</p>
          ) : user ? (
            <div className="space-y-3 text-sm">
              <p>Sesión iniciada como <strong>{user.email}</strong>.</p>
              <FavoritesSync userId={user.id} />
              <div className="flex flex-wrap gap-2">
                <Link href="/business-dashboard" className="rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted">Panel de negocio</Link>
                <Link href="/cuenta?logout=1" className="rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted">Cerrar sesión</Link>
                <PushOptIn />
              </div>
              <DeleteAccount error={typeof sp.delete_error === "string" ? sp.delete_error : undefined} />
            </div>
          ) : (
            <>
              <h2 className="font-semibold">Entrar o crear cuenta</h2>
              <MagicLinkLogin next="/cuenta" logout={sp.logout === "1"} hint="Te enviamos un enlace y un código de acceso; sin contraseñas." />
              <p className="mt-4 text-xs text-muted-foreground">¿Ya tienes cuenta y quieres borrarla? Entra y pulsa «Eliminar mi cuenta»: se borra al momento con todos tus datos.</p>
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
