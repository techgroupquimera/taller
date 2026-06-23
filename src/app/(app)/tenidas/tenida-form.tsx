"use client";

/**
 * Formulario de tenida (crear / editar). Cliente, usa useActionState.
 * Se le pasa la acción ya enlazada (bind) desde el Server Component padre.
 */
import { useActionState } from "react";
import { AlertCircle, Save } from "lucide-react";
import { Button, ButtonLink, Field, Input, Select, Textarea } from "@/components/ui";
import { TIPO_TENIDA_LABEL, GRADO_LABEL } from "@/lib/types";
import type { Tenida } from "@/lib/types";
import type { TenidaFormState } from "./actions";

const TIPOS = ["ordinaria", "extraordinaria", "blanca", "magna", "funebre", "aniversario"] as const;
const ESTADOS: { value: string; label: string }[] = [
  { value: "programada", label: "Programada" },
  { value: "realizada", label: "Realizada" },
  { value: "suspendida", label: "Suspendida" },
];
const GRADOS = [1, 2, 3];

/** ISO → valor para <input type="datetime-local"> (local, sin segundos). */
function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
}

function ErrorMsg({ msgs }: { msgs?: string[] }) {
  if (!msgs?.length) return null;
  return <p className="mt-1 text-xs text-danger">{msgs[0]}</p>;
}

export function TenidaForm({
  action,
  tenida,
  modo,
}: {
  action: (state: TenidaFormState, formData: FormData) => Promise<TenidaFormState>;
  tenida?: Tenida;
  modo: "crear" | "editar";
}) {
  const [state, formAction, pending] = useActionState<TenidaFormState, FormData>(action, {
    ok: false,
  });

  const e = state.errores;

  return (
    <form action={formAction} className="space-y-1">
      {state.error ? (
        <div className="mb-4 flex items-start gap-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
        <Field label="Fecha y hora">
          <Input
            type="datetime-local"
            name="fecha"
            required
            defaultValue={toLocalInput(tenida?.fecha)}
          />
          <ErrorMsg msgs={e?.fecha} />
        </Field>

        <Field label="Lugar" hint="Templo o local donde se trabaja.">
          <Input
            type="text"
            name="lugar"
            placeholder="Templo Principal"
            defaultValue={tenida?.lugar ?? ""}
          />
          <ErrorMsg msgs={e?.lugar} />
        </Field>

        <Field label="Tipo de tenida">
          <Select name="tipo" defaultValue={tenida?.tipo ?? "ordinaria"}>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {TIPO_TENIDA_LABEL[t]}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.tipo} />
        </Field>

        <Field label="Grado en que se trabaja">
          <Select name="grado" defaultValue={String(tenida?.grado ?? 1)}>
            {GRADOS.map((g) => (
              <option key={g} value={g}>
                {g}° · {GRADO_LABEL[g]}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.grado} />
        </Field>

        <Field label="Estado" className="sm:col-span-2">
          <Select name="estado" defaultValue={tenida?.estado ?? "programada"}>
            {ESTADOS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.estado} />
        </Field>
      </div>

      <Field label="Orden del día" hint="Separe los puntos con · o saltos de línea.">
        <Textarea
          name="orden_del_dia"
          rows={5}
          placeholder="Lectura de plancha de arquitectura · Instrucción de Aprendices · Tronco de beneficencia"
          defaultValue={tenida?.orden_del_dia ?? ""}
        />
        <ErrorMsg msgs={e?.orden_del_dia} />
      </Field>

      <div className="flex items-center justify-end gap-2 pt-2">
        <ButtonLink
          href={tenida ? `/tenidas/${tenida.id}` : "/tenidas"}
          variant="secondary"
        >
          Cancelar
        </ButtonLink>
        <Button type="submit" variant="gold" disabled={pending}>
          <Save className="size-4" />
          {pending
            ? "Guardando…"
            : modo === "crear"
              ? "Convocar tenida"
              : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
