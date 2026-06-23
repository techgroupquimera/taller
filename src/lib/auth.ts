/**
 * Sesión y autorización. En MODO DEMO devuelve un perfil administrador fijo
 * (sin login). Con Supabase, lee la sesión real y el perfil con su rol.
 */
import "server-only";
import { DEMO_MODE } from "@/lib/config";
import { profileDemo } from "@/lib/data/seed";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Rol } from "@/lib/types";

/** Perfil del usuario autenticado (o el demo). null si no hay sesión real. */
export async function getProfile(): Promise<Profile | null> {
  if (DEMO_MODE) return profileDemo;

  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;

  const { data } = await sb.from("profile").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile) ?? null;
}

/** logia_id del usuario actual. Lanza si no hay sesión (fuera de demo). */
export async function currentLogiaId(): Promise<string> {
  const profile = await getProfile();
  if (!profile) throw new Error("No autenticado");
  return profile.logia_id;
}

export async function currentRol(): Promise<Rol | null> {
  const profile = await getProfile();
  return profile?.rol ?? null;
}

/** Matriz de permisos de ESCRITURA por sección (la lectura es para toda la logia). */
const PUEDE_ESCRIBIR: Record<string, Rol[]> = {
  cuadro: ["admin", "venerable", "secretario"],
  tenidas: ["admin", "venerable", "secretario"],
  asistencias: ["admin", "venerable", "secretario"],
  actas: ["admin", "venerable", "secretario"],
  certificados: ["admin", "venerable", "secretario"],
  tesoreria: ["admin", "venerable", "tesorero"],
  beneficencia: ["admin", "venerable", "tesorero", "hospitalario"],
  trabajos: ["admin", "venerable", "orador", "secretario"],
  blog: ["admin", "venerable", "secretario"],
  recordatorios: ["admin", "venerable", "secretario", "tesorero"],
  config: ["admin", "venerable"],
};

/** ¿El usuario actual puede editar esta sección? */
export async function puedeEscribir(seccion: keyof typeof PUEDE_ESCRIBIR): Promise<boolean> {
  const rol = await currentRol();
  if (!rol) return false;
  return (PUEDE_ESCRIBIR[seccion] ?? []).includes(rol);
}
