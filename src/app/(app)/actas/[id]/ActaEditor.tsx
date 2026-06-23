"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Save,
  CheckCircle2,
  Info,
  AlertTriangle,
  FileText,
} from "lucide-react";
import {
  Button,
  Field,
  Label,
  Textarea,
  Select,
  Badge,
} from "@/components/ui";
import type { EstadoActa } from "@/lib/types";
import { ESTADO_ACTA_LABEL } from "@/lib/types";
import {
  guardarActa,
  aprobarActa,
  generarConIA,
  type ActaActionState,
} from "../actions";
import { contarTexto, descripcionEstadoActa } from "../logic";

const INICIAL: ActaActionState = { ok: false };

export interface ActaEditorProps {
  id: string;
  contenidoInicial: string;
  transcripcionInicial: string;
  estadoInicial: EstadoActa;
  puedeEscribir: boolean;
  tieneAudio: boolean;
  /** Plantilla de acta pre-rellenada (encabezado, apertura, desarrollo, cierre). */
  plantilla?: string;
}

const ESTADOS: EstadoActa[] = ["borrador", "revision", "aprobada"];

export function ActaEditor({
  id,
  contenidoInicial,
  transcripcionInicial,
  estadoInicial,
  puedeEscribir,
  tieneAudio,
  plantilla = "",
}: ActaEditorProps) {
  const [contenido, setContenido] = useState(contenidoInicial);
  const [transcripcion, setTranscripcion] = useState(transcripcionInicial);
  const [estado, setEstado] = useState<EstadoActa>(estadoInicial);

  // Conteo de palabras/caracteres del contenido (lógica pura testeable).
  const conteo = useMemo(() => contarTexto(contenido), [contenido]);

  // Inserta la plantilla pre-rellenada. Si ya hay texto, pide confirmación.
  function usarPlantilla() {
    if (!plantilla) return;
    if (
      contenido.trim() &&
      !window.confirm(
        "Esto reemplazará el contenido actual del acta con la plantilla. ¿Desea continuar?"
      )
    ) {
      return;
    }
    setContenido(plantilla);
  }

  const [guardarState, guardarAction, guardando] = useActionState(guardarActa, INICIAL);
  const [aprobarState, aprobarAction, aprobando] = useActionState(aprobarActa, INICIAL);
  const [iaState, iaAction, generando] = useActionState(generarConIA, INICIAL);

  // Cuando la IA devuelve contenido, lo volcamos en el Textarea (sin guardar).
  const ultimoIa = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (iaState.ok && iaState.contenido && iaState.contenido !== ultimoIa.current) {
      ultimoIa.current = iaState.contenido;
      setContenido(iaState.contenido);
    }
  }, [iaState]);

  const soloLectura = !puedeEscribir;

  return (
    <div className="space-y-6">
      {/* Editor de contenido */}
      <form action={guardarAction} className="space-y-5">
        <input type="hidden" name="id" value={id} />

        <div className="mb-4">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <Label className="mb-0">Contenido del acta</Label>
            {puedeEscribir && plantilla ? (
              <button
                type="button"
                onClick={usarPlantilla}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-midnight hover:underline"
              >
                <FileText className="h-3.5 w-3.5" />
                Usar plantilla pre-rellenada
              </button>
            ) : null}
          </div>
          <Textarea
            name="contenido"
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            readOnly={soloLectura}
            rows={18}
            className="min-h-[28rem] font-serif leading-relaxed"
            placeholder="En el Or∴ de Santa Cruz de la Sierra, siendo las…"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Plancha de trazado de la tenida. Redáctela a mano, parta de la plantilla o genérela con IA, y luego revísela.
            </p>
            <p className="shrink-0 text-xs tabular-nums text-muted">
              {conteo.palabras} palabra{conteo.palabras === 1 ? "" : "s"} ·{" "}
              {conteo.caracteres} caracteres · {conteo.parrafos} párrafo
              {conteo.parrafos === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <Field
          label="Transcripción / notas de la tenida"
          hint="Apuntes del Secretario. La IA los usa como insumo para redactar el acta."
        >
          <Textarea
            name="transcripcion"
            value={transcripcion}
            onChange={(e) => setTranscripcion(e.target.value)}
            readOnly={soloLectura}
            rows={5}
            placeholder="Notas tomadas durante la tenida…"
          />
        </Field>

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-48">
            <Label>Estado</Label>
            <Select
              name="estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoActa)}
              disabled={soloLectura}
            >
              {ESTADOS.map((s) => (
                <option key={s} value={s}>
                  {ESTADO_ACTA_LABEL[s]}
                </option>
              ))}
            </Select>
          </div>

          {puedeEscribir && (
            <Button type="submit" disabled={guardando}>
              <Save className="h-4 w-4" />
              {guardando ? "Guardando…" : "Guardar acta"}
            </Button>
          )}
        </div>

        <p className="text-xs text-muted">{descripcionEstadoActa(estado)}</p>

        {guardarState.error ? (
          <Aviso tono="danger" texto={guardarState.error} />
        ) : guardarState.ok && guardarState.mensaje ? (
          <Aviso tono="success" texto={guardarState.mensaje} />
        ) : null}
      </form>

      {puedeEscribir && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          {/* Generar con IA: incluye la transcripción actual del editor. */}
          <form action={iaAction}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="transcripcion" value={transcripcion} />
            <Button type="submit" variant="gold" disabled={generando}>
              <Sparkles className="h-4 w-4" />
              {generando ? "Redactando…" : "Generar borrador con IA"}
            </Button>
          </form>

          {/* Aprobar acta */}
          <form action={aprobarAction}>
            <input type="hidden" name="id" value={id} />
            <Button type="submit" variant="secondary" disabled={aprobando || estado === "aprobada"}>
              <CheckCircle2 className="h-4 w-4" />
              {aprobando ? "Aprobando…" : "Aprobar acta"}
            </Button>
          </form>

          {tieneAudio ? (
            <Badge tone="info">Audio adjunto: la IA lo transcribirá</Badge>
          ) : null}
        </div>
      )}

      {/* Avisos de IA y aprobación */}
      {iaState.ok && iaState.mensaje ? (
        <Aviso
          tono={iaState.origen === "stub" ? "warning" : "info"}
          texto={
            iaState.origen === "stub"
              ? `${iaState.mensaje} El borrador se cargó en el editor; revíselo y guárdelo.`
              : `${iaState.mensaje} El borrador se cargó en el editor.`
          }
        />
      ) : iaState.error ? (
        <Aviso tono="danger" texto={iaState.error} />
      ) : null}

      {aprobarState.error ? (
        <Aviso tono="danger" texto={aprobarState.error} />
      ) : aprobarState.ok && aprobarState.mensaje ? (
        <Aviso tono="success" texto={aprobarState.mensaje} />
      ) : null}
    </div>
  );
}

function Aviso({
  tono,
  texto,
}: {
  tono: "success" | "danger" | "warning" | "info";
  texto: string;
}) {
  const estilos: Record<typeof tono, string> = {
    success: "border-success/30 bg-success/5 text-success",
    danger: "border-danger/30 bg-danger/5 text-danger",
    warning: "border-warning/40 bg-warning/10 text-warning",
    info: "border-midnight/20 bg-midnight/5 text-midnight",
  };
  const Icono = tono === "success" ? CheckCircle2 : tono === "danger" ? AlertTriangle : tono === "warning" ? AlertTriangle : Info;
  return (
    <div className={`flex items-start gap-2 rounded-[var(--radius)] border px-3 py-2 text-sm ${estilos[tono]}`}>
      <Icono className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{texto}</span>
    </div>
  );
}
