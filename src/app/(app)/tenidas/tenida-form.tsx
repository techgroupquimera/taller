"use client";

/**
 * Formulario de tenida (crear / editar). Cliente, usa useActionState.
 * Se le pasa la acción ya enlazada (bind) desde el Server Component padre.
 */
import { useActionState, useState } from "react";
import { AlertCircle, Save } from "lucide-react";
import { Button, ButtonLink, Field, Input, Select, Textarea } from "@/components/ui";
import { TIPO_TENIDA_LABEL, GRADO_LABEL, GRADOS_CON_ACTA } from "@/lib/types";
import type { Tenida, Cuerpo, Taller } from "@/lib/types";
import { gradoCompleto } from "@/lib/grados";
import type { TenidaFormState } from "./actions";

const TIPOS = ["ordinaria", "extraordinaria", "blanca", "magna", "funebre", "aniversario"] as const;
const ESTADOS: { value: string; label: string }[] = [
  { value: "programada", label: "Programada" },
  { value: "realizada", label: "Realizada" },
  { value: "suspendida", label: "Suspendida" },
];
/** Grados disponibles: simbolismo (1–3) + escocismo con acta (IV–XXXIII). */
const GRADOS: number[] = [1, 2, 3, ...GRADOS_CON_ACTA];

/** Etiqueta de grado para el <option>: simbolismo simple, escocismo completo. */
function etiquetaGrado(g: number): string {
  if (g <= 3) return `${g}° · ${GRADO_LABEL[g]}`;
  return gradoCompleto(g);
}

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
  cuerpos,
  talleres,
}: {
  action: (state: TenidaFormState, formData: FormData) => Promise<TenidaFormState>;
  tenida?: Tenida;
  modo: "crear" | "editar";
  cuerpos: Cuerpo[];
  talleres: Taller[];
}) {
  const [state, formAction, pending] = useActionState<TenidaFormState, FormData>(action, {
    ok: false,
  });

  // Cuerpo seleccionado → filtra los talleres ofrecidos en el select de Taller.
  const [cuerpoId, setCuerpoId] = useState<string>(tenida?.cuerpo_id ?? "");
  const talleresDelCuerpo = cuerpoId
    ? talleres.filter((t) => t.cuerpo_id === cuerpoId)
    : talleres;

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
                {etiquetaGrado(g)}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.grado} />
        </Field>

        <Field label="Cuerpo" hint="Cuerpo del escocismo que celebra la tenida.">
          <Select
            name="cuerpo_id"
            value={cuerpoId}
            onChange={(ev) => setCuerpoId(ev.target.value)}
          >
            <option value="">— Sin cuerpo (simbolismo) —</option>
            {cuerpos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.abreviatura ?? c.nombre}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.cuerpo_id} />
        </Field>

        <Field label="Taller" hint="Unidad nombrada dentro del cuerpo.">
          <Select name="taller_id" defaultValue={tenida?.taller_id ?? ""}>
            <option value="">— Sin taller —</option>
            {talleresDelCuerpo.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
                {t.numero != null ? ` N° ${t.numero}` : ""}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.taller_id} />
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
