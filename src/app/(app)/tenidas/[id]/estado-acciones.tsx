"use client";

/**
 * Botones para cambiar el estado de una tenida desde el detalle.
 * Llaman a la Server Action cambiarEstadoTenida con transición.
 */
import { useState, useTransition } from "react";
import { CheckCircle2, RotateCcw, Ban, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";
import type { EstadoTenida } from "@/lib/types";
import { cambiarEstadoTenida } from "../actions";

export function EstadoAcciones({
  id,
  estado,
}: {
  id: string;
  estado: EstadoTenida;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function cambiar(nuevo: EstadoTenida) {
    setError(null);
    startTransition(async () => {
      const res = await cambiarEstadoTenida(id, nuevo);
      if (!res.ok && res.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {estado === "programada" ? (
          <>
            <Button variant="gold" size="sm" disabled={pending} onClick={() => cambiar("realizada")}>
              <CheckCircle2 className="size-4" />
              Marcar realizada
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("suspendida")}
            >
              <Ban className="size-4" />
              Suspender
            </Button>
          </>
        ) : null}

        {estado === "realizada" ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => cambiar("programada")}
          >
            <RotateCcw className="size-4" />
            Reabrir como programada
          </Button>
        ) : null}

        {estado === "suspendida" ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("programada")}
            >
              <RotateCcw className="size-4" />
              Reprogramar
            </Button>
            <Button variant="gold" size="sm" disabled={pending} onClick={() => cambiar("realizada")}>
              <CheckCircle2 className="size-4" />
              Marcar realizada
            </Button>
          </>
        ) : null}
      </div>

      {error ? (
        <p className="inline-flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="size-3.5" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
