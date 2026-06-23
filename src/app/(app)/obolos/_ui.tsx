/**
 * Helpers presentacionales internos del módulo Óbolos (capitación).
 * No es UI compartida; vive dentro de la carpeta del módulo.
 */
import { Badge } from "@/components/ui";
import { ESTADO_OBOLO_LABEL, type EstadoObolo } from "@/lib/types";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

const ESTADO_TONE: Record<EstadoObolo, Tone> = {
  pendiente: "warning",
  pagado: "success",
  mora: "danger",
  exento: "info",
};

export function EstadoOboloBadge({ estado }: { estado: EstadoObolo }) {
  return <Badge tone={ESTADO_TONE[estado]}>{ESTADO_OBOLO_LABEL[estado]}</Badge>;
}
