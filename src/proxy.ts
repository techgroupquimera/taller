/**
 * Proxy (antes "middleware" — Next.js 16 renombró el convenio a `proxy.ts`).
 *
 * Responsabilidades:
 *  1. MODO DEMO (sin Supabase): no protege nada, deja pasar toda request.
 *  2. Con Supabase: refresca la sesión en cada request (patrón @supabase/ssr,
 *     leyendo/escribiendo cookies sobre la request y la response) y redirige a
 *     /login las rutas del panel cuando no hay sesión.
 *
 * Se ejecuta en el runtime Node.js (por defecto en Next 16) y NO importa código
 * `server-only`: trabaja directamente con las cookies de la request/response,
 * como exige el entorno de proxy.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { DEMO_MODE, SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/config";

/** Rutas públicas que nunca exigen sesión. */
const RUTAS_PUBLICAS = ["/login", "/auth", "/nosotros", "/noticias", "/contacto", "/verificar"];

function esPublica(pathname: string): boolean {
  if (pathname === "/") return true;
  return RUTAS_PUBLICAS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`)
  );
}

export async function proxy(request: NextRequest) {
  // En demostración no hay backend ni sesión: nada que proteger ni refrescar.
  if (DEMO_MODE) {
    return NextResponse.next();
  }

  // Respuesta base; el cliente de Supabase escribirá aquí las cookies renovadas.
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANTE: getUser() refresca la sesión y revalida el token con el servidor.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  // Sin sesión y en ruta protegida → al ingreso, recordando el destino.
  if (!user && !esPublica(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("proximo", pathname + search);
    return NextResponse.redirect(url);
  }

  // Con sesión y visitando /login → directo al panel.
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  /**
   * Ejecuta el proxy en todas las rutas salvo assets estáticos, optimización de
   * imágenes y archivos de metadatos. Imprescindible: no devolver `response`
   * recién creadas sin las cookies refrescadas, de ahí el matcher acotado.
   */
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
