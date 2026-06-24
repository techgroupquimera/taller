"use client";

/**
 * Cuestionario del Inspector Litúrgico, ligado a la tenida/acta.
 * Muestra PREGUNTAS_INSPECTOR como campos y guarda en la tabla
 * `cuestionario_liturgico` vía la Server Action `guardarCuestionario`.
 */
import { useState } from "react";
import { useActionState } from "react";
import {
  ClipboardCheck,
  Save,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  Button,
  Field,
  Label,
  Textarea,
  Badge,
} from "@/components/ui";
import {
  PREGUNTAS_INSPECTOR,
  ESTADO_CUESTIONARIO_LABEL,
  type EstadoCuestionario,
} from "@/lib/types";
import { guardarCuestionario, type CuestionarioActionState } from "./actions";

const INICIAL: CuestionarioActionState = { ok: false };

const TONO_ESTADO: Record<EstadoCuestionario, "neutral" | "success"> = {
  pendiente: "neutral",
  completado: "success",
};

export function CuestionarioInspector({
  actaId,
  respuestasIniciales,
  observacionesIniciales,
  estadoInicial,
  puedeEditar,
}: {
  actaId: string;
  respuestasIniciales: Record<string, string>;
  observacionesIniciales: string;
  estadoInicial: EstadoCuestionario;
  puedeEditar: boolean;
}) {
  const [respuestas, setRespuestas] = useState<Record<string, string>>(
    () => ({ ...respuestasIniciales })
  );
  const [observaciones, setObservaciones] = useState(observacionesIniciales);

  const [state, formAction, pending] = useActionState(guardarCuestionario, INICIAL);

  const setRespuesta = (pregunta: string, valor: string) =>
    setRespuestas((prev) => ({ ...prev, [pregunta]: valor }));

  const payload = JSON.stringify(respuestas);
  const soloLectura = !puedeEditar;

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="acta_id" value={actaId} />
      <input type="hidden" name="respuestas" value={payload} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          <ClipboardCheck className="h-4 w-4 text-gold" />
          Cuestionario del Inspector Litúrgico
        </h3>
        <Badge tone={TONO_ESTADO[estadoInicial]}>
          {ESTADO_CUESTIONARIO_LABEL[estadoInicial]}
        </Badge>
      </div>

      <p className="text-xs text-muted">
        El Inspector Litúrgico completa este cuestionario después de cada tenida.
      </p>

      <div className="space-y-4">
        {PREGUNTAS_INSPECTOR.slice(0, -1).map((pregunta, i) => (
          <Field key={pregunta} label={`${i + 1}. ${pregunta}`}>
            <Textarea
              name={`pregunta_${i}`}
              rows={2}
              value={respuestas[pregunta] ?? ""}
              onChange={(e) => setRespuesta(pregunta, e.target.value)}
              readOnly={soloLectura}
              placeholder="Respuesta del Inspector Litúrgico…"
            />
          </Field>
        ))}
      </div>

      <div>
        <Label>
          {PREGUNTAS_INSPECTOR[PREGUNTAS_INSPECTOR.length - 1]}
        </Label>
        <Textarea
          name="observaciones"
          rows={3}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          readOnly={soloLectura}
          placeholder="Observaciones litúrgicas y recomendaciones…"
        />
      </div>

      {state.error ? (
        <Aviso tono="danger" texto={state.error} />
      ) : state.ok && state.mensaje ? (
        <Aviso tono="success" texto={state.mensaje} />
      ) : null}

      {puedeEditar ? (
        <div className="flex justify-end">
          <Button type="submit" variant="gold" disabled={pending}>
            <Save className="h-4 w-4" />
            {pending ? "Guardando…" : "Guardar cuestionario"}
          </Button>
        </div>
      ) : (
        <p className="text-right text-sm text-muted">
          Tiene acceso de solo lectura al cuestionario.
        </p>
      )}
    </form>
  );
}

function Aviso({
  tono,
  texto,
}: {
  tono: "success" | "danger";
  texto: string;
}) {
  const estilos: Record<typeof tono, string> = {
    success: "border-success/30 bg-success/5 text-success",
    danger: "border-danger/30 bg-danger/5 text-danger",
  };
  const Icono = tono === "success" ? CheckCircle2 : AlertTriangle;
  return (
    <div
      className={`flex items-start gap-2 rounded-[var(--radius)] border px-3 py-2 text-sm ${estilos[tono]}`}
    >
      <Icono className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{texto}</span>
    </div>
  );
}
