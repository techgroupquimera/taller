"use server";

/**
 * Server Actions de autenticación del Taller.
 *
 * - `iniciarSesion`: valida credenciales y abre sesión con Supabase
 *   (signInWithPassword). En MODO DEMO no hay credenciales: redirige al panel.
 * - `cerrarSesion`: cierra la sesión real y devuelve a /login.
 *
 * Acceso a Supabase sólo a través de createClient de "@/lib/supabase/server"
 * (la sesión se persiste en cookies; el proxy la refresca en cada request).
 */
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { DEMO_MODE } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Indique su correo.")
    .email("Correo no válido."),
  password: z.string().min(1, "Indique su palabra de paso."),
  proximo: z.string().optional(),
});

/** Sólo permite rutas internas como destino tras el ingreso (anti open-redirect). */
function destinoSeguro(proximo?: string): string {
  if (proximo && proximo.startsWith("/") && !proximo.startsWith("//")) {
    return proximo;
  }
  return "/dashboard";
}

export async function iniciarSesion(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const destino = destinoSeguro(formData.get("proximo")?.toString());

  // En demostración no hay backend: entrar directo al panel.
  if (DEMO_MODE) {
    redirect(destino);
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    proximo: formData.get("proximo"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise el correo y la palabra de paso.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      error: "Credenciales incorrectas. Verifique e intente nuevamente.",
    };
  }

  // Refresca el árbol con la nueva sesión y conduce al panel.
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function cerrarSesion(): Promise<void> {
  if (!DEMO_MODE) {
    const sb = await createClient();
    await sb.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
