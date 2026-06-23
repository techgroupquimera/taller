"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Cake,
  Coins,
  Gavel,
  CalendarRange,
  X,
} from "lucide-react";
import { Card, Button, Badge } from "@/components/ui";
import { formatBs, gradoAbrev } from "@/lib/format";
import { ESTADO_OBOLO_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  MESES,
  DIAS_SEMANA,
  type TipoEvento,
  type EventoCalendario,
  type EventoUbicado,
  claveMes,
  avanzarMes,
  partesISOSimple,
  celdasDelMes,
  filtrarPorTipo,
  ubicarEventosDelMes,
  agruparPorDia,
  proximosEventos,
  esHoy as esHoyLogic,
  contarPorTipo,
  totalObolos,
  tituloCorto,
  detalleEvento,
  lineaSecundaria,
  tituloDiaSeleccionado,
} from "./logic";

// Re-export para compatibilidad con quien importaba el tipo desde aquí.
export type { EventoCalendario, TipoEvento } from "./logic";

/* ─────────────────────────── Estilos por tipo ─────────────────────────── */

const ESTILO_EVENTO: Record<
  TipoEvento,
  { punto: string; chip: string; icon: React.ReactNode; etiqueta: string }
> = {
  tenida: {
    punto: "bg-midnight",
    chip: "bg-midnight/10 text-midnight",
    icon: <Gavel className="h-3.5 w-3.5" />,
    etiqueta: "Tenidas",
  },
  cumple: {
    punto: "bg-gold",
    chip: "bg-gold/20 text-accent-foreground",
    icon: <Cake className="h-3.5 w-3.5" />,
    etiqueta: "Aniversarios",
  },
  obolo: {
    punto: "bg-warning",
    chip: "bg-warning/15 text-warning",
    icon: <Coins className="h-3.5 w-3.5" />,
    etiqueta: "Óbolos",
  },
};

const TODOS_LOS_TIPOS: TipoEvento[] = ["tenida", "cumple", "obolo"];

/* ─────────────────────────────── Componente ─────────────────────────── */

export function CalendarioMensual({
  eventos,
  anioInicial,
  mesInicial,
  hoyISO,
}: {
  eventos: EventoCalendario[];
  anioInicial: number;
  mesInicial: number;
  hoyISO: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [anio, setAnio] = React.useState(anioInicial);
  const [mes, setMes] = React.useState(mesInicial); // 0-11
  const [tiposActivos, setTiposActivos] = React.useState<Set<TipoEvento>>(
    () => new Set(TODOS_LOS_TIPOS)
  );
  const [diaSel, setDiaSel] = React.useState<number | null>(null);

  // Mantén el estado sincronizado si cambia el mes inicial vía URL/navegación.
  React.useEffect(() => {
    setAnio(anioInicial);
    setMes(mesInicial);
  }, [anioInicial, mesInicial]);

  /** Persiste el mes visible en la URL (?mes=AAAA-MM) sin recargar la página. */
  const persistirMes = React.useCallback(
    (nuevoAnio: number, nuevoMes: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("mes", claveMes(nuevoAnio, nuevoMes));
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const irMes = (delta: number) => {
    const { anio: a, mes: m } = avanzarMes(anio, mes, delta);
    setAnio(a);
    setMes(m);
    setDiaSel(null);
    persistirMes(a, m);
  };
  const irHoy = () => {
    const [y, m] = partesISOSimple(hoyISO);
    setAnio(y);
    setMes(m - 1);
    setDiaSel(null);
    persistirMes(y, m - 1);
  };

  const toggleTipo = (t: TipoEvento) => {
    setTiposActivos((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      // Nunca dejar el filtro completamente vacío: re-activa todos.
      return next.size === 0 ? new Set(TODOS_LOS_TIPOS) : next;
    });
  };

  // ── Cálculos derivados (delegados a logic.ts) ──────────────────────────
  const eventosFiltrados = React.useMemo(
    () => filtrarPorTipo(eventos, tiposActivos),
    [eventos, tiposActivos]
  );

  const eventosPorDia = React.useMemo(() => {
    const ubicados: EventoUbicado[] = ubicarEventosDelMes(eventosFiltrados, anio, mes);
    return agruparPorDia(ubicados);
  }, [eventosFiltrados, anio, mes]);

  const celdas = React.useMemo(() => celdasDelMes(anio, mes), [anio, mes]);

  const proximos = React.useMemo(
    () => proximosEventos(eventosFiltrados, hoyISO, 8),
    [eventosFiltrados, hoyISO]
  );

  const conteo = React.useMemo(
    () => contarPorTipo(eventosPorDiaPlano(eventosPorDia)),
    [eventosPorDia]
  );

  const eventosDiaSel = diaSel != null ? eventosPorDia.get(diaSel) ?? [] : [];
  const totalDiaSel = totalObolos(eventosDiaSel);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      {/* ── Cuadrícula del mes ── */}
      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-gold" />
            <h2 className="text-lg font-semibold text-midnight">
              {MESES[mes]} {anio}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={irHoy}>
              Hoy
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Mes anterior"
              onClick={() => irMes(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Mes siguiente"
              onClick={() => irMes(1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* filtro por tipo de evento */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {TODOS_LOS_TIPOS.map((t) => {
            const est = ESTILO_EVENTO[t];
            const activo = tiposActivos.has(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleTipo(t)}
                aria-pressed={activo}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  activo
                    ? "border-midnight/30 bg-surface text-foreground"
                    : "border-border bg-surface-2/40 text-muted line-through opacity-60"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-3.5 w-3.5 items-center justify-center rounded-full",
                    activo ? est.punto : "bg-muted/40"
                  )}
                />
                {est.etiqueta}
                <span className="text-muted">({conteo[t]})</span>
              </button>
            );
          })}
        </div>

        {/* cabecera de días */}
        <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center text-xs font-medium uppercase tracking-wide text-muted">
          {DIAS_SEMANA.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* celdas */}
        <div className="mt-1 grid grid-cols-7 gap-1">
          {celdas.map((dia, i) => {
            if (dia === null) {
              return <div key={`v-${i}`} className="min-h-24 rounded-md bg-surface-2/30" />;
            }
            const delDia = eventosPorDia.get(dia) ?? [];
            const hoy = esHoyLogic(anio, mes, dia, hoyISO);
            const seleccionado = diaSel === dia;
            return (
              <button
                type="button"
                key={dia}
                onClick={() => setDiaSel(seleccionado ? null : dia)}
                aria-pressed={seleccionado}
                className={cn(
                  "min-h-24 rounded-md border p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                  hoy
                    ? "border-gold bg-gold/5"
                    : "border-border bg-surface hover:bg-surface-2/50",
                  seleccionado && "ring-2 ring-midnight/40"
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      hoy ? "bg-gold font-semibold text-accent-foreground" : "text-foreground"
                    )}
                  >
                    {dia}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {delDia.map((e) => {
                    const est = ESTILO_EVENTO[e.tipo];
                    return (
                      <div
                        key={e.id}
                        title={detalleEvento(e, gradoAbrev, formatBs)}
                        className={cn(
                          "flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px] leading-tight",
                          est.chip,
                          e.tipo === "obolo" && e.estadoObolo === "mora" && "bg-danger/10 text-danger"
                        )}
                      >
                        <span className="shrink-0">{est.icon}</span>
                        <span className="truncate">{tituloCorto(e, gradoAbrev)}</span>
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        {/* leyenda */}
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted">
          <Leyenda color="bg-midnight" icon={<Gavel className="h-3.5 w-3.5" />} texto="Tenida" />
          <Leyenda color="bg-gold" icon={<Cake className="h-3.5 w-3.5" />} texto="Aniversario natalicio HH∴" />
          <Leyenda color="bg-warning" icon={<Coins className="h-3.5 w-3.5" />} texto="Óbolo pendiente" />
          <Leyenda color="bg-danger" icon={<Coins className="h-3.5 w-3.5" />} texto="Óbolo en mora" />
        </div>
      </Card>

      {/* ── Columna lateral: detalle del día o próximos eventos ── */}
      <div className="flex flex-col gap-5">
        {diaSel != null ? (
          <Card className="h-fit p-5">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-gold" />
                <h2 className="text-base font-semibold text-midnight">
                  {tituloDiaSeleccionado(anio, mes, diaSel)}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cerrar detalle del día"
                onClick={() => setDiaSel(null)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {eventosDiaSel.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-surface-2/40 p-5 text-center text-sm text-muted">
                Sin eventos del Taller para este día.
              </p>
            ) : (
              <>
                <ul className="flex flex-col divide-y divide-border">
                  {eventosDiaSel.map((e) => {
                    const est = ESTILO_EVENTO[e.tipo];
                    const mora = e.tipo === "obolo" && e.estadoObolo === "mora";
                    return (
                      <li key={e.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <span
                          className={cn(
                            "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white",
                            mora ? "bg-danger" : est.punto
                          )}
                        >
                          {est.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{e.titulo}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {lineaSecundaria(e, gradoAbrev, formatBs)}
                          </p>
                        </div>
                        {e.tipo === "obolo" ? (
                          <Badge tone={mora ? "danger" : "warning"} className="h-fit self-center">
                            {ESTADO_OBOLO_LABEL[e.estadoObolo ?? "pendiente"]}
                          </Badge>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {totalDiaSel > 0 ? (
                  <p className="mt-3 border-t border-border pt-3 text-right text-xs text-muted">
                    Óbolos del día:{" "}
                    <span className="font-semibold text-midnight">{formatBs(totalDiaSel)}</span>
                  </p>
                ) : null}
              </>
            )}
          </Card>
        ) : null}

        {/* ── Próximos eventos ── */}
        <Card className="h-fit p-5">
          <div className="mb-3 flex items-center gap-2">
            <CalendarRange className="h-5 w-5 text-gold" />
            <h2 className="text-lg font-semibold text-midnight">Próximos eventos</h2>
          </div>
          {proximos.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-surface-2/40 p-6 text-center text-sm text-muted">
              No hay eventos próximos en la agenda del Taller.
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {proximos.map((e) => {
                const est = ESTILO_EVENTO[e.tipo];
                const mora = e.tipo === "obolo" && e.estadoObolo === "mora";
                return (
                  <li key={`${e.id}-${e.anioMostrar}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex w-10 shrink-0 flex-col items-center justify-center rounded-md bg-surface-2/70 py-1">
                      <span className="text-base font-bold leading-none text-midnight">{e.dia}</span>
                      <span className="text-[10px] uppercase text-muted">{MESES[e.mes].slice(0, 3)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("text-gold", mora && "text-danger")}>{est.icon}</span>
                        <span className="truncate text-sm font-medium text-foreground">{e.titulo}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {lineaSecundaria(e, gradoAbrev, formatBs)}
                      </p>
                    </div>
                    {e.tipo === "obolo" ? (
                      <Badge tone={mora ? "danger" : "warning"} className="h-fit self-center">
                        {ESTADO_OBOLO_LABEL[e.estadoObolo ?? "pendiente"]}
                      </Badge>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ─────────────────────────────── Auxiliares ─────────────────────────── */

/** Aplana el mapa día→eventos en una lista (para conteos del mes visible). */
function eventosPorDiaPlano(map: Map<number, EventoUbicado[]>): EventoUbicado[] {
  const out: EventoUbicado[] = [];
  for (const arr of map.values()) out.push(...arr);
  return out;
}

function Leyenda({ color, icon, texto }: { color: string; icon: React.ReactNode; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("inline-flex h-4 w-4 items-center justify-center rounded-full text-white", color)}>
        {icon}
      </span>
      {texto}
    </span>
  );
}
