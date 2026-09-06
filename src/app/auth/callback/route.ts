import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Destino de los enlaces mágicos. Flujo PKCE (`?code=`): intercambia el código por sesión
 * en el servidor. Flujo implícito (`#access_token`): el fragmento no llega al servidor,
 * así que se delega en /auth/confirm (cliente). Solo redirige a rutas internas.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/cuenta";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/cuenta";
  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, url.origin));
    }
    return NextResponse.redirect(new URL(`/cuenta?error=auth`, url.origin));
  }
  return NextResponse.redirect(new URL(`/auth/confirm?next=${encodeURIComponent(next)}`, url.origin));
}
