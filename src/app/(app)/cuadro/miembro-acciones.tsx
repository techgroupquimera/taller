"use client";

/**
 * Acciones interactivas de la ficha del hermano: aumento de salario y cambio de estado.
 * Solo se renderizan si el usuario tiene atribuciones de escritura en "cuadro".
 */
import { useActionState, useState } from "react";
import { ChevronUp, RefreshCw } from "lucide-react";
import { Button, Select, Field, Dialog } from "@/components/ui";
import { ESTADO_MIEMBRO_LABEL, GRADO_LABEL, type Miembro } from "@/lib/types";
import { aumentarGrado, cambiarEstado, type FormState } from "./actions";

const ESTADO_KEYS = Object.keys(ESTADO_MIEMBRO_LABEL) as (keyof typeof ESTADO_MIEMBRO_LABEL)[];

export function MiembroAcciones({ miembro }: { miembro: Miembro }) {
  const [estadoAbierto, setEstadoAbierto] = useState(false);

  const [aumentoState, aumentoAction, aumentoPending] = useActionState<FormState, FormData>(
    aumentarGrado,
    { ok: false },
  );
  const [estadoState, estadoAction, estadoPending] = useActionState<FormState, FormData>(
    cambiarEstado,
    { ok: false },
  );

  const proximoGrado = miembro.grado < 3 ? GRADO_LABEL[miembro.grado + 1] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {proximoGrado ? (
        <form action={aumentoAction}>
          <input type="hidden" name="id" value={miembro.id} />
          <Button type="submit" variant="gold" size="sm" disabled={aumentoPending}>
            <ChevronUp size={16} />
            {aumentoPending ? "Confiriendo…" : `Aumento a ${proximoGrado}`}
          </Button>
        </form>
      ) : null}

      <Button type="button" variant="secondary" size="sm" onClick={() => setEstadoAbierto(true)}>
        <RefreshCw size={16} />
        Cambiar estado
      </Button>

      {aumentoState.error ? (
        <span className="w-full text-xs text-danger">{aumentoState.error}</span>
      ) : null}

      <Dialog
        open={estadoAbierto}
        onClose={() => setEstadoAbierto(false)}
        title="Cambiar estado del hermano"
      >
        <form action={estadoAction}>
          <input type="hidden" name="id" value={miembro.id} />
          <Field label="Nuevo estado">
            <Select name="estado" defaultValue={miembro.estado}>
              {ESTADO_KEYS.map((e) => (
                <option key={e} value={e}>
                  {ESTADO_MIEMBRO_LABEL[e]}
                </option>
              ))}
            </Select>
          </Field>
          {estadoState.error ? (
            <p className="mb-3 text-sm text-danger">{estadoState.error}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEstadoAbierto(false)}
              disabled={estadoPending}
            >
              Cerrar
            </Button>
            <Button type="submit" variant="primary" disabled={estadoPending}>
              {estadoPending ? "Guardando…" : "Aplicar"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
