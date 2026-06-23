"use client";

/**
 * Controles interactivos del módulo Recordatorios (componentes "use client").
 * Toda mutación se delega a las Server Actions de ./actions.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  HandCoins,
  CalendarClock,
  Send,
  Ban,
  Check,
  AlertCircle,
  Download,
} from "lucide-react";
import {
  Button,
  Select,
  Field,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";
import {
  generarRecordatoriosObolos,
  generarCitacion,
  enviarRecordatorio,
  cancelarRecordatorio,
  exportarHistorialCsv,
  type RecordatorioActionState,
} from "./actions";

/** Opción de plantilla para los selectores (sin acoplar a constants). */
export interface OpcionPlantilla {
  id: string;
  nombre: string;
}

/* ───────────── Generador: recordar óbolos en mora ───────────── */

export function GeneradorObolos({
  enMora,
  plantillas,
}: {
  enMora: number;
  plantillas: OpcionPlantilla[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [estado, setEstado] = React.useState<RecordatorioActionState | null>(null);
  const [plantillaId, setPlantillaId] = React.useState<string>(
    plantillas[0]?.id ?? ""
  );

  function ejecutar() {
    setEstado(null);
    start(async () => {
      const res = await generarRecordatoriosObolos(plantillaId || null);
      setEstado(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HandCoins className="size-5 text-gold" />
          Recordar óbolos en mora
        </CardTitle>
        <CardDescription>
          Genera un mensaje fraternal por WhatsApp para cada HH∴ activo con
          capitación en mora.{" "}
          {enMora > 0
            ? `Hay ${enMora} óbolo(s) en mora actualmente.`
            : "No hay óbolos en mora en este momento."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {plantillas.length > 1 ? (
          <Field label="Plantilla del mensaje">
            <Select
              value={plantillaId}
              onChange={(e) => setPlantillaId(e.target.value)}
              className="w-full sm:w-80"
            >
              {plantillas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Button variant="gold" disabled={pending} onClick={ejecutar}>
          <HandCoins className="size-4" />
          {pending ? "Generando..." : "Generar recordatorios de óbolos"}
        </Button>
        <EstadoMsg estado={estado} />
      </CardContent>
    </Card>
  );
}

/* ───────────── Generador: citar a tenida ───────────── */

function SubmitCitar() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending}>
      <CalendarClock className="size-4" />
      {pending ? "Generando..." : "Citar a tenida"}
    </Button>
  );
}

export function GeneradorCitacion({
  tenidas,
  plantillas,
}: {
  tenidas: { id: string; etiqueta: string }[];
  plantillas: OpcionPlantilla[];
}) {
  const router = useRouter();
  const [state, formAction] = useActionState<RecordatorioActionState | null, FormData>(
    async (prev, fd) => {
      const res = await generarCitacion(prev, fd);
      if (res.ok) router.refresh();
      return res;
    },
    null
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-5 text-gold" />
          Citar a tenida
        </CardTitle>
        <CardDescription>
          Genera la citación por WhatsApp a todos los HH∴ activos para una tenida
          programada.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {tenidas.length ? (
          <form action={formAction} className="flex flex-wrap items-end gap-3">
            <Field label="Tenida programada" className="mb-0">
              <Select name="tenidaId" required className="w-72">
                {tenidas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.etiqueta}
                  </option>
                ))}
              </Select>
            </Field>
            {plantillas.length > 1 ? (
              <Field label="Plantilla" className="mb-0">
                <Select name="plantillaId" className="w-56" defaultValue={plantillas[0]?.id}>
                  {plantillas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <input type="hidden" name="plantillaId" value={plantillas[0]?.id ?? ""} />
            )}
            <SubmitCitar />
          </form>
        ) : (
          <p className="text-sm text-muted">
            No hay tenidas programadas para citar. Programe una desde el módulo de
            Tenidas.
          </p>
        )}
        <EstadoMsg estado={state} />
      </CardContent>
    </Card>
  );
}

/* ───────────── Acciones por fila: enviar / cancelar ───────────── */

export function AccionesRecordatorio({
  id,
  estado,
}: {
  id: string;
  estado: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function enviar() {
    setError(null);
    start(async () => {
      const res = await enviarRecordatorio(id);
      if (res.ok) router.refresh();
      else setError(res.error ?? "No se pudo enviar.");
    });
  }

  function cancelar() {
    setError(null);
    start(async () => {
      const res = await cancelarRecordatorio(id);
      if (res.ok) router.refresh();
      else setError(res.error ?? "No se pudo cancelar.");
    });
  }

  const puedeEnviar = estado === "pendiente" || estado === "error";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        {puedeEnviar ? (
          <>
            <Button size="sm" variant="gold" disabled={pending} onClick={enviar}>
              <Send className="size-4" />
              {pending ? "..." : estado === "error" ? "Reintentar" : "Enviar ahora"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={cancelar}
              aria-label="Cancelar recordatorio"
              title="Cancelar"
            >
              <Ban className="size-4" />
            </Button>
          </>
        ) : estado === "enviado" ? (
          <span className="inline-flex items-center gap-1 text-xs text-success">
            <Check className="size-3.5" />
            Enviado
          </span>
        ) : (
          <span className="text-xs text-muted">Cancelado</span>
        )}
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

/* ───────────── Exportar historial de enviados (CSV) ───────────── */

export function ExportarHistorial({ disabled }: { disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function exportar() {
    setError(null);
    start(async () => {
      const res = await exportarHistorialCsv();
      if (!res.ok || !res.csv) {
        setError(res.error ?? "No se pudo exportar.");
        return;
      }
      // Descarga en el navegador con BOM para que Excel respete los acentos.
      const blob = new Blob([`﻿${res.csv}`], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `recordatorios-enviados-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || pending}
        onClick={exportar}
        title="Descargar historial de enviados en CSV"
      >
        <Download className="size-4" />
        {pending ? "Exportando..." : "Exportar historial"}
      </Button>
      {error ? (
        <p className="inline-flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="size-3.5" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ───────────── Utilidad: mensaje de estado de una acción ───────────── */

function EstadoMsg({ estado }: { estado: RecordatorioActionState | null }) {
  if (!estado) return null;
  return estado.ok ? (
    <p className="mt-2 text-sm text-success">{estado.mensaje}</p>
  ) : (
    <p className="mt-2 text-sm text-danger">{estado.error}</p>
  );
}
