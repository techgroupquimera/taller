"use client";

/**
 * Formulario de plancha / trabajo (crear / editar). Cliente, usa useActionState.
 * Se le pasa la acción ya enlazada (bind) desde el Server Component padre,
 * junto con las opciones de autores (miembros) y tenidas.
 */
import { useActionState } from "react";
import { AlertCircle, Save } from "lucide-react";
import { Button, ButtonLink, Field, Input, Select, Textarea } from "@/components/ui";
import { ESTADO_PLANCHA_LABEL, GRADO_LABEL } from "@/lib/types";
import type { Plancha } from "@/lib/types";
import type { PlanchaFormState } from "./actions";

const ESTADOS = ["borrador", "presentada", "aprobada", "archivada"] as const;
const GRADOS = [1, 2, 3];

/** ISO → valor para <input type="date"> (yyyy-mm-dd). */
function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

function ErrorMsg({ msgs }: { msgs?: string[] }) {
  if (!msgs?.length) return null;
  return <p className="mt-1 text-xs text-danger">{msgs[0]}</p>;
}

export interface OpcionMiembro {
  id: string;
  nombre: string;
  gradoAbrev: string;
}

export interface OpcionTenida {
  id: string;
  etiqueta: string;
}

export function PlanchaForm({
  action,
  plancha,
  miembros,
  tenidas,
  modo,
}: {
  action: (state: PlanchaFormState, formData: FormData) => Promise<PlanchaFormState>;
  plancha?: Plancha;
  miembros: OpcionMiembro[];
  tenidas: OpcionTenida[];
  modo: "crear" | "editar";
}) {
  const [state, formAction, pending] = useActionState<PlanchaFormState, FormData>(action, {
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

      <Field label="Título de la plancha">
        <Input
          type="text"
          name="titulo"
          required
          placeholder="La Escuadra y el Compás como símbolos del equilibrio"
          defaultValue={plancha?.titulo ?? ""}
        />
        <ErrorMsg msgs={e?.titulo} />
      </Field>

      <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
        <Field label="Autor" hint="Hermano que firma el trabajo.">
          <Select name="autor_id" defaultValue={plancha?.autor_id ?? ""}>
            <option value="">— Sin asignar —</option>
            {miembros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} · {m.gradoAbrev}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.autor_id} />
        </Field>

        <Field label="Grado del trabajo">
          <Select name="grado" defaultValue={String(plancha?.grado ?? 1)}>
            {GRADOS.map((g) => (
              <option key={g} value={g}>
                {g}° · {GRADO_LABEL[g]}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.grado} />
        </Field>

        <Field label="Tema" hint="Eje temático del trabajo.">
          <Input
            type="text"
            name="tema"
            placeholder="Simbolismo"
            defaultValue={plancha?.tema ?? ""}
          />
          <ErrorMsg msgs={e?.tema} />
        </Field>

        <Field label="Fecha">
          <Input type="date" name="fecha" defaultValue={toDateInput(plancha?.fecha)} />
          <ErrorMsg msgs={e?.fecha} />
        </Field>

        <Field label="Estado">
          <Select name="estado" defaultValue={plancha?.estado ?? "borrador"}>
            {ESTADOS.map((s) => (
              <option key={s} value={s}>
                {ESTADO_PLANCHA_LABEL[s]}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.estado} />
        </Field>

        <Field label="Tenida asociada" hint="Sesión donde se presenta (opcional).">
          <Select name="tenida_id" defaultValue={plancha?.tenida_id ?? ""}>
            <option value="">— Ninguna —</option>
            {tenidas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.etiqueta}
              </option>
            ))}
          </Select>
          <ErrorMsg msgs={e?.tenida_id} />
        </Field>
      </div>

      <Field label="Resumen" hint="Síntesis del contenido de la plancha.">
        <Textarea
          name="resumen"
          rows={5}
          placeholder="Análisis del simbolismo de las herramientas en el primer grado…"
          defaultValue={plancha?.resumen ?? ""}
        />
        <ErrorMsg msgs={e?.resumen} />
      </Field>

      <Field label="Enlace al archivo" hint="URL del documento (Drive, PDF, etc.). Opcional.">
        <Input
          type="url"
          name="archivo_url"
          placeholder="https://…"
          defaultValue={plancha?.archivo_url ?? ""}
        />
        <ErrorMsg msgs={e?.archivo_url} />
      </Field>

      <div className="flex items-center justify-end gap-2 pt-2">
        <ButtonLink
          href={plancha ? `/trabajos/${plancha.id}` : "/trabajos"}
          variant="secondary"
        >
          Cancelar
        </ButtonLink>
        <Button type="submit" variant="gold" disabled={pending}>
          <Save className="size-4" />
          {pending
            ? "Guardando…"
            : modo === "crear"
              ? "Subir plancha"
              : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
