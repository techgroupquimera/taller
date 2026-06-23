/**
 * Helpers presentacionales internos del módulo Trabajos / Planchas.
 * (No es UI compartida; vive dentro de la carpeta del módulo.)
 */
import { Badge } from "@/components/ui";
import { ESTADO_PLANCHA_LABEL, type EstadoPlancha } from "@/lib/types";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

const ESTADO_TONE: Record<EstadoPlancha, Tone> = {
  borrador: "neutral",
  presentada: "info",
  aprobada: "success",
  archivada: "warning",
};

export function EstadoPlanchaBadge({ estado }: { estado: EstadoPlancha }) {
  return <Badge tone={ESTADO_TONE[estado]}>{ESTADO_PLANCHA_LABEL[estado]}</Badge>;
}

export { ESTADO_TONE };
