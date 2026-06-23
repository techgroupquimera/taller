/**
 * Helpers presentacionales internos del módulo Tenidas.
 * (No es UI compartida; vive dentro de la carpeta del módulo.)
 */
import { Badge } from "@/components/ui";
import {
  TIPO_TENIDA_LABEL,
  type EstadoTenida,
  type TipoTenida,
} from "@/lib/types";

const ESTADO_TENIDA_LABEL: Record<EstadoTenida, string> = {
  programada: "Programada",
  realizada: "Realizada",
  suspendida: "Suspendida",
};

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

const ESTADO_TONE: Record<EstadoTenida, Tone> = {
  programada: "info",
  realizada: "success",
  suspendida: "danger",
};

const TIPO_TONE: Record<TipoTenida, Tone> = {
  ordinaria: "neutral",
  extraordinaria: "info",
  blanca: "warning",
  magna: "gold",
  funebre: "neutral",
  aniversario: "gold",
};

export function EstadoBadge({ estado }: { estado: EstadoTenida }) {
  return <Badge tone={ESTADO_TONE[estado]}>{ESTADO_TENIDA_LABEL[estado]}</Badge>;
}

export function TipoBadge({ tipo }: { tipo: TipoTenida }) {
  return <Badge tone={TIPO_TONE[tipo]}>{TIPO_TENIDA_LABEL[tipo]}</Badge>;
}

export { ESTADO_TENIDA_LABEL };
