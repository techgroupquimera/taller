"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Trash2, Users, UserPlus, ShieldCheck, ShieldAlert, Save } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Button,
  Input,
  Avatar,
} from "@/components/ui";
import { nombreCompleto, gradoAbrev } from "@/lib/format";
import type { EstadoAsistencia, Miembro } from "@/lib/types";
import { guardarAsistencia, type GuardarResultado } from "./actions";
import { contarQuorum, QUORUM_MINIMO } from "./logic";

const QUORUM = QUORUM_MINIMO;

const ESTADOS: { value: EstadoAsistencia; label: string }[] = [
  { value: "presente", label: "Presente" },
  { value: "ausente", label: "Ausente" },
  { value: "justificado", label: "Justific." },
];

type HermanoForm = {
  miembro: Pick<Miembro, "id" | "nombres" | "apellidos" | "grado" | "foto_url">;
  estado: EstadoAsistencia;
};

type VisitanteForm = {
  key: string;
  visitante_nombre: string;
  visitante_logia: string;
  estado: EstadoAsistencia;
};

function SegmentEstado({
  value,
  onChange,
}: {
  value: EstadoAsistencia;
  onChange: (v: EstadoAsistencia) => void;
}) {
  const toneFor = (e: EstadoAsistencia): string => {
    if (e !== value) return "bg-surface text-muted hover:bg-black/5";
    switch (e) {
      case "presente":
        return "bg-success text-white";
      case "ausente":
        return "bg-danger text-white";
      case "justificado":
        return "bg-warning text-white";
    }
  };
  return (
    <div className="inline-flex overflow-hidden rounded-[var(--radius)] border border-border">
      {ESTADOS.map((e) => (
        <button
          key={e.value}
          type="button"
          onClick={() => onChange(e.value)}
          aria-pressed={value === e.value}
          className={`px-3 py-1.5 text-xs font-medium transition-colors ${toneFor(e.value)}`}
        >
          {e.label}
        </button>
      ))}
    </div>
  );
}

function GuardarBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="gold" disabled={pending}>
      <Save size={16} />
      {pending ? "Guardando…" : "Guardar lista"}
    </Button>
  );
}

export function PasarLista({
  tenidaId,
  miembros,
  iniciales,
  visitantesIniciales,
  puedeEditar,
}: {
  tenidaId: string;
  miembros: Pick<Miembro, "id" | "nombres" | "apellidos" | "grado" | "foto_url">[];
  iniciales: Record<string, EstadoAsistencia>;
  visitantesIniciales: { visitante_nombre: string; visitante_logia: string | null; estado: EstadoAsistencia }[];
  puedeEditar: boolean;
}) {
  const [hermanos, setHermanos] = React.useState<HermanoForm[]>(() =>
    miembros.map((m) => ({ miembro: m, estado: iniciales[m.id] ?? "ausente" }))
  );
  const [visitantes, setVisitantes] = React.useState<VisitanteForm[]>(() =>
    visitantesIniciales.map((v, i) => ({
      key: `vis_init_${i}`,
      visitante_nombre: v.visitante_nombre,
      visitante_logia: v.visitante_logia ?? "",
      estado: v.estado,
    }))
  );

  const [state, formAction] = useActionState<GuardarResultado | null, FormData>(
    guardarAsistencia,
    null
  );

  const setEstadoHermano = (id: string, estado: EstadoAsistencia) =>
    setHermanos((prev) =>
      prev.map((h) => (h.miembro.id === id ? { ...h, estado } : h))
    );

  const marcarTodos = (estado: EstadoAsistencia) =>
    setHermanos((prev) => prev.map((h) => ({ ...h, estado })));

  const addVisitante = () =>
    setVisitantes((prev) => [
      ...prev,
      {
        key: `vis_${Date.now()}_${prev.length}`,
        visitante_nombre: "",
        visitante_logia: "",
        estado: "presente",
      },
    ]);

  const updateVisitante = (key: string, patch: Partial<VisitanteForm>) =>
    setVisitantes((prev) => prev.map((v) => (v.key === key ? { ...v, ...patch } : v)));

  const removeVisitante = (key: string) =>
    setVisitantes((prev) => prev.filter((v) => v.key !== key));

  const conteo = contarQuorum(
    hermanos.map((h) => h.estado),
    visitantes.filter((v) => v.visitante_nombre.trim()).map((v) => v.estado),
    QUORUM
  );
  const { presentesHH, justificados, presentesVisitantes: presentesVis, totalPresentes, cubreQuorum, faltanParaQuorum } = conteo;

  const payload = JSON.stringify({
    tenidaId,
    hermanos: hermanos.map((h) => ({ miembro_id: h.miembro.id, estado: h.estado })),
    visitantes: visitantes
      .filter((v) => v.visitante_nombre.trim())
      .map((v) => ({
        visitante_nombre: v.visitante_nombre.trim(),
        visitante_logia: v.visitante_logia.trim() || null,
        estado: v.estado,
      })),
  });

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />

      {/* Indicador de quórum en vivo */}
      <Card className={`p-5 ${cubreQuorum ? "ring-1 ring-success/40" : "ring-1 ring-warning/40"}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {cubreQuorum ? (
              <ShieldCheck className="text-success" size={32} />
            ) : (
              <ShieldAlert className="text-warning" size={32} />
            )}
            <div>
              <p className="text-sm text-muted">Quórum en vivo (mínimo {QUORUM})</p>
              <p
                className={`text-2xl font-bold ${
                  cubreQuorum ? "text-success" : "text-warning"
                }`}
              >
                {totalPresentes} {totalPresentes === 1 ? "presente" : "presentes"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="success">{presentesHH} HH∴ en columnas</Badge>
            {presentesVis > 0 ? <Badge tone="gold">{presentesVis} visit∴</Badge> : null}
            <Badge tone="warning">{justificados} justif.</Badge>
            <Badge tone={cubreQuorum ? "success" : "danger"}>
              {cubreQuorum ? "Tenida puede abrirse" : `Faltan ${faltanParaQuorum}`}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Lista de HH∴ */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users size={18} className="text-gold" /> Pasar lista a los HH∴
            </CardTitle>
            <CardDescription>{hermanos.length} hermanos activos del Taller</CardDescription>
          </div>
          {puedeEditar ? (
            <div className="flex flex-wrap gap-1">
              <Button type="button" variant="secondary" size="sm" onClick={() => marcarTodos("presente")}>
                Todos presentes
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => marcarTodos("justificado")}>
                Justificar todos
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => marcarTodos("ausente")}>
                Limpiar
              </Button>
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {hermanos.map((h) => (
              <li key={h.miembro.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar nombre={nombreCompleto(h.miembro)} src={h.miembro.foto_url} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {nombreCompleto(h.miembro)}
                    </p>
                    <p className="text-xs text-muted">{gradoAbrev(h.miembro.grado)}</p>
                  </div>
                </div>
                {puedeEditar ? (
                  <SegmentEstado
                    value={h.estado}
                    onChange={(v) => setEstadoHermano(h.miembro.id, v)}
                  />
                ) : (
                  <Badge
                    tone={
                      h.estado === "presente"
                        ? "success"
                        : h.estado === "justificado"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {ESTADOS.find((e) => e.value === h.estado)?.label}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Visitantes */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <UserPlus size={18} className="text-gold" /> Visitantes
            </CardTitle>
            <CardDescription>HH∴ de otras logias presentes en la tenida</CardDescription>
          </div>
          {puedeEditar ? (
            <Button type="button" variant="secondary" size="sm" onClick={addVisitante}>
              <Plus size={16} /> Añadir
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {visitantes.length === 0 ? (
            <p className="py-2 text-sm text-muted">Sin visitantes registrados.</p>
          ) : (
            <ul className="space-y-3">
              {visitantes.map((v) => (
                <li
                  key={v.key}
                  className="flex flex-col gap-2 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3 sm:flex-row sm:items-center"
                >
                  <Input
                    placeholder="Nombre del visitante (Q∴H∴ …)"
                    value={v.visitante_nombre}
                    disabled={!puedeEditar}
                    onChange={(e) => updateVisitante(v.key, { visitante_nombre: e.target.value })}
                    className="sm:flex-1"
                  />
                  <Input
                    placeholder="Logia de procedencia"
                    value={v.visitante_logia}
                    disabled={!puedeEditar}
                    onChange={(e) => updateVisitante(v.key, { visitante_logia: e.target.value })}
                    className="sm:flex-1"
                  />
                  {puedeEditar ? (
                    <div className="flex items-center gap-2">
                      <SegmentEstado
                        value={v.estado}
                        onChange={(estado) => updateVisitante(v.key, { estado })}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Quitar visitante"
                        onClick={() => removeVisitante(v.key)}
                      >
                        <Trash2 size={16} className="text-danger" />
                      </Button>
                    </div>
                  ) : (
                    <Badge tone="gold">{ESTADOS.find((e) => e.value === v.estado)?.label}</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {puedeEditar ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {state ? (
            <p className={`text-sm ${state.ok ? "text-success" : "text-danger"}`}>
              {state.mensaje}
            </p>
          ) : null}
          <GuardarBtn />
        </div>
      ) : (
        <p className="text-right text-sm text-muted">
          No tiene atribuciones para modificar la asistencia.
        </p>
      )}
    </form>
  );
}
