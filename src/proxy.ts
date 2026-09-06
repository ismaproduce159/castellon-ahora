import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER, splitLocalePrefix } from "@/i18n/routing";

/**
 * Proxy (antes middleware): refresca la sesión de Supabase en cada petición y
 * protege /admin y /business-dashboard cuando hay autenticación configurada.
 * Sin Supabase configurado, el acceso a /admin se decide en el servidor
 * (solo desarrollo, ver lib/data/admin-auth.ts).
 */
export async function proxy(request: NextRequest) {
  // Rutas localizadas: /va/... y /en/... → misma página con cabecera x-locale y cookie lang
  const { locale, path: cleanPath } = splitLocalePrefix(request.nextUrl.pathname);
  if (locale !== "es") {
    const rewritten = request.nextUrl.clone();
    rewritten.pathname = cleanPath;
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, locale);
    const res = NextResponse.rewrite(rewritten, { request: { headers } });
    res.cookies.set("lang", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtected = path.startsWith("/admin") || path.startsWith("/business-dashboard");
  if (path.startsWith("/auth/")) return response;
  if (isProtected && !user && !path.startsWith("/admin/login")) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|icons/|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
