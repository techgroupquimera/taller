/**
 * Cierre de sesión del Taller. GET /logout cierra la sesión real (si la hay) y
 * devuelve al ingreso. Se sirve como enlace simple desde el panel.
 *
 * En MODO DEMO no hay sesión que cerrar: igualmente redirige a /login para
 * conservar un flujo coherente.
 */
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_MODE } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!DEMO_MODE) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
}
