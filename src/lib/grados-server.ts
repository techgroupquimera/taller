/**
 * Helpers de grado que requieren sesión (server-only).
 * Separado de `grados.ts` para no arrastrar `repo`/`server-only` a la lógica pura.
 */
import "server-only";
import { getProfile } from "@/lib/auth";
import { repo } from "@/lib/data/repo";
import type { Miembro } from "@/lib/types";

/**
 * Grado del miembro asociado al usuario logueado. Las dignidades sin miembro
 * (admin de sistema, Venerable) devuelven 33 para que vean todo.
 */
export async function gradoUsuario(): Promise<number> {
  const p = await getProfile();
  if (!p) return 0;
  if (!p.miembro_id) return p.rol === "admin" || p.rol === "venerable" ? 33 : 0;
  const m = await repo.get<Miembro>("miembro", p.miembro_id);
  if (!m) return p.rol === "admin" || p.rol === "venerable" ? 33 : 0;
  // admin/venerable ven todo aunque su miembro sea de grado menor
  if (p.rol === "admin" || p.rol === "venerable") return Math.max(m.grado, 33);
  return m.grado;
}
