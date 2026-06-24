/**
 * Lógica pura del módulo Tenidas (sesiones del Taller).
 *
 * Funciones SIN dependencias de React, repo ni next/*: reciben datos por
 * parámetro y devuelven valores. Se usan desde la página y se prueban en
 * la etapa de tests. NO importar nada con efectos secundarios aquí.
 */
import type {
  Tenida,
  Asistencia,
  EstadoTenida,
  TipoTenida,
} from "@/lib/types";

/** Quórum reglamentario simbólico: al menos 7 HH∴ presentes (sin visitantes). */
export const QUORUM_MIN = 7;

// ───────────────────────────── Ordenamientos ─────────────────────────────

/** Compara dos tenidas por fecha ascendente (más antigua primero). */
export function ordenarAsc(a: Tenida, b: Tenida): number {
  return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
}

/** Compara dos tenidas por fecha descendente (más reciente primero). */
export function ordenarDesc(a: Tenida, b: Tenida): number {
  return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
}

// ───────────────────────────── Conteo de asistencia ─────────────────────────────

/**
 * Mapa tenida_id → cantidad de presentes (HH∴ + visitantes).
 * Sólo cuenta asistencias en estado "presente".
 */
export function conteoPresentesPorTenida(
  asistencias: Asistencia[]
): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of asistencias) {
    if (a.estado === "presente") {
      m.set(a.tenida_id, (m.get(a.tenida_id) ?? 0) + 1);
    }
  }
  return m;
}

/** Resumen de asistencia de UNA tenida (ya filtradas sus asistencias). */
export interface ResumenAsistencia {
  presentes: number;
  justificados: number;
  ausentes: number;
  total: number;
  /** Presentes que son HH∴ del Taller (excluye visitantes). */
  presentesHermanos: number;
  visitantes: number;
  hayQuorum: boolean;
  /** Porcentaje de presentes sobre el total de registros (0..100, redondeado). */
  porcentajePresentes: number;
}

/**
 * Calcula el resumen de asistencia a partir de las asistencias de una tenida.
 * El quórum se evalúa sobre HH∴ presentes (no visitantes) contra QUORUM_MIN.
 */
export function resumenAsistencia(asistencias: Asistencia[]): ResumenAsistencia {
  const presentes = asistencias.filter((a) => a.estado === "presente").length;
  const justificados = asistencias.filter((a) => a.estado === "justificado").length;
  const ausentes = asistencias.filter((a) => a.estado === "ausente").length;
  const total = asistencias.length;
  const presentesHermanos = asistencias.filter(
    (a) => a.estado === "presente" && !a.es_visitante
  ).length;
  const visitantes = asistencias.filter((a) => a.es_visitante).length;
  return {
    presentes,
    justificados,
    ausentes,
    total,
    presentesHermanos,
    visitantes,
    hayQuorum: presentesHermanos >= QUORUM_MIN,
    porcentajePresentes: porcentaje(presentes, total),
  };
}

/** Porcentaje entero (0..100). Devuelve 0 si el total es 0. */
export function porcentaje(parte: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((parte / total) * 100);
}

// ───────────────────────────── Filtros ─────────────────────────────

export interface FiltrosTenida {
  tipo?: string | null;
  grado?: string | number | null;
  estado?: string | null;
}

/**
 * Aplica filtros opcionales (tipo / grado / estado) a una lista de tenidas.
 * Valores vacíos/null se ignoran. No muta la entrada.
 */
export function filtrarTenidas(tenidas: Tenida[], filtros: FiltrosTenida): Tenida[] {
  const tipo = filtros.tipo || null;
  const estado = filtros.estado || null;
  const gradoNum =
    filtros.grado === null || filtros.grado === undefined || filtros.grado === ""
      ? null
      : Number(filtros.grado);
  return tenidas
    .filter((t) => (tipo ? t.tipo === tipo : true))
    .filter((t) => (gradoNum != null && !Number.isNaN(gradoNum) ? t.grado === gradoNum : true))
    .filter((t) => (estado ? t.estado === estado : true));
}

// ───────────────────────────── Agrupación próximas / realizadas ─────────────────────────────

export interface GruposTenidas {
  proximas: Tenida[];
  realizadas: Tenida[];
  conteoProximas: number;
  conteoRealizadas: number;
}

/**
 * Separa las tenidas en "próximas" (programadas, asc) y
 * "realizadas" (realizadas + suspendidas, desc), con sus conteos.
 */
export function agruparTenidas(tenidas: Tenida[]): GruposTenidas {
  const proximas = tenidas.filter((t) => t.estado === "programada").sort(ordenarAsc);
  const realizadas = tenidas
    .filter((t) => t.estado === "realizada" || t.estado === "suspendida")
    .sort(ordenarDesc);
  return {
    proximas,
    realizadas,
    conteoProximas: proximas.length,
    conteoRealizadas: realizadas.length,
  };
}

/** Cuenta tenidas por estado concreto. */
export function contarPorEstado(tenidas: Tenida[], estado: EstadoTenida): number {
  return tenidas.filter((t) => t.estado === estado).length;
}

// ───────────────────────────── Orden del día ─────────────────────────────

/**
 * Convierte la orden del día (texto con · o saltos de línea) en puntos limpios.
 * Devuelve [] si no hay contenido.
 */
export function parsearOrdenDelDia(orden: string | null | undefined): string[] {
  return (
    orden
      ?.split(/·|\n/)
      .map((p) => p.trim())
      .filter(Boolean) ?? []
  );
}

// ───────────────────────────── Duplicar tenida ─────────────────────────────

/**
 * Construye el payload de una NUEVA tenida programada a partir de una existente,
 * conservando tipo, grado, lugar y orden del día. La fecha se desplaza +7 días
 * respecto del original (siguiente semana) y el estado vuelve a "programada".
 * Función pura: no escribe en el repo; sólo arma los valores.
 */
export function construirDuplicado(
  origen: Pick<
    Tenida,
    "fecha" | "tipo" | "grado" | "lugar" | "orden_del_dia" | "cuerpo_id" | "taller_id"
  >,
  ahora: Date = new Date()
): {
  fecha: string;
  tipo: TipoTenida;
  grado: number;
  lugar: string | null;
  orden_del_dia: string | null;
  estado: EstadoTenida;
  cuerpo_id: string | null;
  taller_id: string | null;
} {
  return {
    fecha: proximaFechaSemana(origen.fecha, ahora).toISOString(),
    tipo: origen.tipo,
    grado: origen.grado,
    lugar: origen.lugar ?? null,
    orden_del_dia: origen.orden_del_dia ?? null,
    estado: "programada",
    cuerpo_id: origen.cuerpo_id ?? null,
    taller_id: origen.taller_id ?? null,
  };
}

/**
 * A partir de la fecha de origen, devuelve una fecha futura conservando el día
 * de la semana y la hora del original, sumando semanas hasta superar `ahora`.
 * Si la fecha origen no es válida, usa `ahora` + 7 días.
 */
export function proximaFechaSemana(fechaOrigen: string, ahora: Date = new Date()): Date {
  const base = new Date(fechaOrigen);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date(ahora.getTime());
    fallback.setDate(fallback.getDate() + 7);
    return fallback;
  }
  const candidata = new Date(base.getTime());
  // Avanza de semana en semana hasta quedar estrictamente en el futuro.
  while (candidata.getTime() <= ahora.getTime()) {
    candidata.setDate(candidata.getDate() + 7);
  }
  return candidata;
}
