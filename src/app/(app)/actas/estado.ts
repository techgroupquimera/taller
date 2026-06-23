/** Mapa estado de acta → tono de Badge del UI kit. Helper local del módulo. */
import type { EstadoActa } from "@/lib/types";

export const TONO_ESTADO_ACTA: Record<EstadoActa, "neutral" | "warning" | "success"> = {
  borrador: "neutral",
  revision: "warning",
  aprobada: "success",
};
