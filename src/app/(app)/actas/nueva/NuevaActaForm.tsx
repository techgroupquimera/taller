"use client";

import { useActionState } from "react";
import { ScrollText } from "lucide-react";
import { Button, ButtonLink, Field, Select } from "@/components/ui";
import { crearActa, type ActaActionState } from "../actions";

export interface OpcionTenida {
  id: string;
  etiqueta: string;
}

const ESTADO_INICIAL: ActaActionState = { ok: false };

export function NuevaActaForm({ opciones }: { opciones: OpcionTenida[] }) {
  const [state, action, pending] = useActionState(crearActa, ESTADO_INICIAL);

  return (
    <form action={action}>
      <Field label="Tenida" hint="Solo se listan tenidas que aún no tienen acta levantada.">
        <Select name="tenida_id" defaultValue="" required disabled={opciones.length === 0}>
          <option value="" disabled>
            Seleccione una tenida…
          </option>
          {opciones.map((o) => (
            <option key={o.id} value={o.id}>
              {o.etiqueta}
            </option>
          ))}
        </Select>
      </Field>

      {state.error ? (
        <p className="mb-4 text-sm text-danger">{state.error}</p>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" variant="gold" disabled={pending || opciones.length === 0}>
          <ScrollText className="h-4 w-4" />
          {pending ? "Creando…" : "Crear acta"}
        </Button>
        <ButtonLink href="/actas" variant="ghost">
          Cancelar
        </ButtonLink>
      </div>
    </form>
  );
}
