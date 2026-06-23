/**
 * Helpers presentacionales internos del módulo Certificados.
 * (No es UI compartida; vive dentro de la carpeta del módulo.)
 */
import { Badge } from "@/components/ui";
import type { TipoCertificado } from "@/lib/types";

export const TIPO_CERTIFICADO_LABEL: Record<TipoCertificado, string> = {
  presencia: "Presencia",
  grado: "Grado",
  aniversario: "Aniversario",
};

/** Texto ceremonial que encabeza el cuerpo del diploma según el tipo. */
export const TIPO_CERTIFICADO_LEYENDA: Record<TipoCertificado, string> = {
  presencia:
    "deja constancia de la presencia del Q∴H∴ abajo nombrado en los trabajos del Taller",
  grado:
    "reconoce y proclama la regularidad del grado conferido al Q∴H∴ abajo nombrado",
  aniversario:
    "honra al Q∴H∴ abajo nombrado con ocasión de su aniversario masónico",
};

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

const TIPO_TONE: Record<TipoCertificado, Tone> = {
  presencia: "info",
  grado: "gold",
  aniversario: "success",
};

export function TipoCertificadoBadge({ tipo }: { tipo: TipoCertificado }) {
  return <Badge tone={TIPO_TONE[tipo]}>{TIPO_CERTIFICADO_LABEL[tipo]}</Badge>;
}
