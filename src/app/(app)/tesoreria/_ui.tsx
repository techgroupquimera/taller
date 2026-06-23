/**
 * Helpers presentacionales internos del módulo Tesorería.
 * (No es UI compartida; vive dentro de la carpeta del módulo.)
 */
import { Badge } from "@/components/ui";
import type { TipoMovimiento } from "@/lib/types";

const TIPO_MOVIMIENTO_LABEL: Record<TipoMovimiento, string> = {
  ingreso: "Ingreso",
  egreso: "Egreso",
};

export function TipoMovBadge({ tipo }: { tipo: TipoMovimiento }) {
  return (
    <Badge tone={tipo === "ingreso" ? "success" : "danger"}>
      {TIPO_MOVIMIENTO_LABEL[tipo]}
    </Badge>
  );
}

export { TIPO_MOVIMIENTO_LABEL };
