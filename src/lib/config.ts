/**
 * Configuración global de la app y bandera de MODO DEMO.
 *
 * MODO DEMO: si no hay credenciales de Supabase, la app corre con datos de
 * ejemplo en memoria (clickeable sin backend). Al pegar las keys en .env,
 * la app usa Supabase real automáticamente. "Stub vivo al pegar keys."
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** true cuando NO hay backend configurado → se usan fixtures en memoria. */
export const DEMO_MODE =
  !SUPABASE_URL ||
  !SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_DEMO === "true";

export const APP = {
  nombre: "Taller",
  tagline: "Ordena tu Taller con la discreción que tu Orden merece.",
  oriente: "Santa Cruz de la Sierra",
  pais: "Bolivia",
  moneda: "BOB",
  monedaSimbolo: "Bs",
  // Cuerpo raíz por defecto (se sobreescribe con datos reales en Supabase).
  logiaSlugDemo: "supremo-consejo-scz",
} as const;
