/**
 * Piezas presentacionales del módulo Recordatorios (sin estado, server-safe).
 */
import { Badge } from "@/components/ui";
import type { EstadoRecordatorio } from "@/lib/types";
import { ESTADO_RECORDATORIO_LABEL } from "./constants";

const ESTADO_TONE: Record<EstadoRecordatorio, React.ComponentProps<typeof Badge>["tone"]> = {
  pendiente: "warning",
  enviado: "success",
  error: "danger",
  cancelado: "neutral",
};

export function EstadoRecordatorioBadge({ estado }: { estado: EstadoRecordatorio }) {
  return <Badge tone={ESTADO_TONE[estado]}>{ESTADO_RECORDATORIO_LABEL[estado]}</Badge>;
}

export function TipoRecordatorioBadge({ tipo }: { tipo: string }) {
  if (tipo === "obolo") return <Badge tone="gold">Óbolos</Badge>;
  if (tipo === "citacion") return <Badge tone="info">Citación</Badge>;
  return <Badge tone="neutral">{tipo}</Badge>;
}
