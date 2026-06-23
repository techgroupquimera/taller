"use client";

/**
 * Botones para avanzar / revertir el estado de una plancha desde el detalle.
 * Flujo: borrador → presentada → aprobada → archivada (con reversiones).
 * Llaman a la Server Action cambiarEstadoPlancha con transición.
 */
import { useState, useTransition } from "react";
import {
  Send,
  CheckCircle2,
  Archive,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui";
import type { EstadoPlancha } from "@/lib/types";
import { cambiarEstadoPlancha } from "../actions";

export function EstadoAcciones({
  id,
  estado,
}: {
  id: string;
  estado: EstadoPlancha;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function cambiar(nuevo: EstadoPlancha) {
    setError(null);
    startTransition(async () => {
      const res = await cambiarEstadoPlancha(id, nuevo);
      if (!res.ok && res.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {estado === "borrador" ? (
          <Button variant="gold" size="sm" disabled={pending} onClick={() => cambiar("presentada")}>
            <Send className="size-4" />
            Marcar presentada
          </Button>
        ) : null}

        {estado === "presentada" ? (
          <>
            <Button
              variant="gold"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("aprobada")}
            >
              <CheckCircle2 className="size-4" />
              Aprobar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("borrador")}
            >
              <RotateCcw className="size-4" />
              Devolver a borrador
            </Button>
          </>
        ) : null}

        {estado === "aprobada" ? (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("archivada")}
            >
              <Archive className="size-4" />
              Archivar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => cambiar("presentada")}
            >
              <RotateCcw className="size-4" />
              Reabrir
            </Button>
          </>
        ) : null}

        {estado === "archivada" ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => cambiar("aprobada")}
          >
            <RotateCcw className="size-4" />
            Desarchivar
          </Button>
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
