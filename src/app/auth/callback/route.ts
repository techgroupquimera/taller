/**
 * Callback de autenticación (OAuth / enlaces por correo).
 *
 * Supabase redirige aquí con un `code` en la URL; se intercambia por una sesión
 * (exchangeCodeForSession), que queda persistida en cookies vía createClient.
 * Tras ello se conduce al destino solicitado (`proximo`) o al panel.
 *
 * Route Handler GET (Next 16): el acceso a cookies ya es async dentro de
 * createClient. En MODO DEMO no aplica → simplemente vuelve al panel.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_MODE } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Sólo rutas internas como destino (anti open-redirect). */
function destinoSeguro(proximo: string | null): string {
  if (proximo && proximo.startsWith("/") && !proximo.startsWith("//")) {
    return proximo;
  }
  return "/dashboard";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const destino = destinoSeguro(searchParams.get("proximo") ?? searchParams.get("next"));

  if (DEMO_MODE) {
    return NextResponse.redirect(new URL(destino, origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=callback", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login?error=callback", origin));
  }

  return NextResponse.redirect(new URL(destino, origin));
}
