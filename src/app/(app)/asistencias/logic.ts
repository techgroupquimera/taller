/**
 * Lógica PURA del módulo Asistencias.
 *
 * Funciones sin React, sin repo, sin next/*. Reciben datos por parámetro y
 * devuelven valores. La página (Server Component) y el componente cliente las
 * usan; la etapa de tests las ejercita directamente.
 *
 * Convenciones del Taller:
 *  - Quórum mínimo simbólico = 7 HH∴ (incluye visitantes presentes).
 *  - El % de asistencia de un HH∴ se calcula sobre las tenidas REALIZADAS.
 */
import type {
  Tenida,
  Asistencia,
  Miembro,
  EstadoAsistencia,
} from "@/lib/types";

/** Quórum mínimo simbólico para abrir tenida. */
export const QUORUM_MINIMO = 7;

// ───────────────────────── Tonos / presentación (puro) ─────────────────────────

export type Tono = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

/** Tono de Badge según el tipo de tenida. */
export function tonoTipoTenida(tipo: Tenida["tipo"]): Tono {
  if (tipo === "magna" || tipo === "aniversario") return "gold";
  if (tipo === "funebre") return "neutral";
  return "info";
}

/** Tono de Badge según el estado de la tenida. */
export function tonoEstadoTenida(estado: Tenida["estado"]): Tono {
  if (estado === "realizada") return "success";
  if (estado === "suspendida") return "danger";
  return "neutral";
}

/** Tono según un porcentaje de asistencia (0..100). */
export function tonoPorcentaje(pct: number): Tono {
  if (pct >= 75) return "success";
  if (pct >= 50) return "warning";
  return "danger";
}

/** Tono de un estado de asistencia individual. */
export function tonoEstadoAsistencia(estado: EstadoAsistencia): Tono {
  if (estado === "presente") return "success";
  if (estado === "justificado") return "warning";
  return "danger";
}

// ───────────────────────── Tenidas: orden y selección ─────────────────────────

/** Orden de relevancia: fecha descendente (más reciente primero). No muta. */
export function ordenarTenidas(tenidas: Tenida[]): Tenida[] {
  return [...tenidas].sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  );
}

/** Elige la tenida por defecto: la última realizada, o la próxima programada. */
export function tenidaPorDefecto(tenidas: Tenida[]): Tenida | undefined {
  const ord = ordenarTenidas(tenidas);
  const realizada = ord.find((t) => t.estado === "realizada");
  if (realizada) return realizada;
  const programadas = [...tenidas]
    .filter((t) => t.estado === "programada")
    .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  return programadas[0] ?? ord[0];
}

/** Resuelve la tenida seleccionada a partir de un id opcional (param de URL). */
export function resolverTenidaSeleccionada(
  tenidas: Tenida[],
  tenidaId?: string | null
): Tenida | undefined {
  const explicita = tenidaId ? tenidas.find((t) => t.id === tenidaId) : undefined;
  return explicita ?? tenidaPorDefecto(tenidas);
}

// ───────────────────────── Miembros activos (columnas) ─────────────────────────

/** HH∴ activos ordenados por grado descendente y luego apellido. No muta. */
export function miembrosActivos(miembros: Miembro[]): Miembro[] {
  return miembros
    .filter((m) => m.estado === "activo")
    .sort((a, b) => b.grado - a.grado || a.apellidos.localeCompare(b.apellidos));
}

/**
 * Convocables a una tenida: a una tenida de grado G pueden asistir los HH∴ de
 * grado igual o superior (grado ≥ G). Regla del escocismo del Supremo Consejo.
 * Recibe ya los activos (p.ej. de `miembrosActivos`) y el grado de la tenida.
 */
export function convocablesPorGrado(
  activos: Miembro[],
  gradoTenida: number
): Miembro[] {
  return activos.filter((m) => m.grado >= gradoTenida);
}

// ───────────────────────── Estado inicial del pase de lista ─────────────────────────

/**
 * Mapa miembro_id → estado para la tenida indicada (solo HH∴, no visitantes).
 * Sirve para precargar el segmento de cada hermano.
 */
export function inicialesPorMiembro(
  asistencias: Asistencia[],
  tenidaId: string
): Record<string, EstadoAsistencia> {
  const out: Record<string, EstadoAsistencia> = {};
  for (const a of asistencias) {
    if (a.tenida_id === tenidaId && !a.es_visitante && a.miembro_id) {
      out[a.miembro_id] = a.estado;
    }
  }
  return out;
}

export type VisitanteInicial = {
  visitante_nombre: string;
  visitante_logia: string | null;
  estado: EstadoAsistencia;
};

/** Visitantes ya registrados para la tenida, listos para precargar el formulario. */
export function visitantesDeTenida(
  asistencias: Asistencia[],
  tenidaId: string
): VisitanteInicial[] {
  return asistencias
    .filter((a) => a.tenida_id === tenidaId && a.es_visitante)
    .map((a) => ({
      visitante_nombre: a.visitante_nombre ?? "",
      visitante_logia: a.visitante_logia,
      estado: a.estado,
    }));
}

// ───────────────────────── Quórum en vivo ─────────────────────────

export type ConteoQuorum = {
  presentesHH: number;
  presentesVisitantes: number;
  justificados: number;
  ausentes: number;
  totalPresentes: number;
  cubreQuorum: boolean;
  faltanParaQuorum: number;
};

/**
 * Cuenta presentes/justificados/ausentes a partir de los estados ya elegidos.
 * `estadosHH`: lista de estados de cada hermano.
 * `estadosVisitantes`: estados de visitantes con nombre válido (ya filtrados).
 */
export function contarQuorum(
  estadosHH: EstadoAsistencia[],
  estadosVisitantes: EstadoAsistencia[],
  quorum: number = QUORUM_MINIMO
): ConteoQuorum {
  const presentesHH = estadosHH.filter((e) => e === "presente").length;
  const justificados = estadosHH.filter((e) => e === "justificado").length;
  const ausentes = estadosHH.filter((e) => e === "ausente").length;
  const presentesVisitantes = estadosVisitantes.filter((e) => e === "presente").length;
  const totalPresentes = presentesHH + presentesVisitantes;
  return {
    presentesHH,
    presentesVisitantes,
    justificados,
    ausentes,
    totalPresentes,
    cubreQuorum: totalPresentes >= quorum,
    faltanParaQuorum: Math.max(0, quorum - totalPresentes),
  };
}

/** Mensaje de resultado tras guardar (usado por la Server Action). */
export function mensajeQuorum(
  totalPresentes: number,
  quorum: number = QUORUM_MINIMO
): string {
  return totalPresentes >= quorum
    ? `Lista guardada. Quórum cubierto con ${totalPresentes} presentes.`
    : `Lista guardada. Atención: solo ${totalPresentes} presentes (quórum mínimo ${quorum}).`;
}

// ───────────────────────── Ranking de asistencia por hermano ─────────────────────────

export type FilaRanking = {
  miembro: Miembro;
  presentes: number;
  justificadas: number;
  ausencias: number;
  registradas: number; // tenidas realizadas en que tuvo registro
  totalRealizadas: number;
  pct: number; // 0..100, presentes sobre total de tenidas realizadas
};

export type CampoRanking = "nombre" | "presentes" | "justificadas" | "pct";
export type DireccionOrden = "asc" | "desc";

/** Campos válidos para ordenar el ranking (defensivo ante params de URL). */
export function esCampoRanking(v: unknown): v is CampoRanking {
  return v === "nombre" || v === "presentes" || v === "justificadas" || v === "pct";
}

export function esDireccionOrden(v: unknown): v is DireccionOrden {
  return v === "asc" || v === "desc";
}

/** Tenidas con estado "realizada". */
export function tenidasRealizadas(tenidas: Tenida[]): Tenida[] {
  return tenidas.filter((t) => t.estado === "realizada");
}

/**
 * Construye el ranking de asistencia de cada hermano activo sobre las tenidas
 * realizadas. El % es presentes / totalRealizadas (un HH∴ sin registro cuenta
 * como ausente para el %). NO ordena: usar `ordenarRanking`.
 */
export function calcularRanking(
  activos: Miembro[],
  asistencias: Asistencia[],
  realizadas: Tenida[]
): FilaRanking[] {
  const idsRealizadas = new Set(realizadas.map((t) => t.id));
  const totalRealizadas = realizadas.length;

  return activos.map((m) => {
    const suyas = asistencias.filter(
      (a) => a.miembro_id === m.id && idsRealizadas.has(a.tenida_id)
    );
    const presentes = suyas.filter((a) => a.estado === "presente").length;
    const justificadas = suyas.filter((a) => a.estado === "justificado").length;
    const ausencias = Math.max(0, totalRealizadas - presentes - justificadas);
    const pct =
      totalRealizadas > 0 ? Math.round((presentes / totalRealizadas) * 100) : 0;
    return {
      miembro: m,
      presentes,
      justificadas,
      ausencias,
      registradas: suyas.length,
      totalRealizadas,
      pct,
    };
  });
}

/**
 * Ordena el ranking por el campo y dirección dados. No muta la entrada.
 * Desempate estable por % desc y luego apellido asc.
 */
export function ordenarRanking(
  filas: FilaRanking[],
  campo: CampoRanking = "pct",
  direccion: DireccionOrden = "desc"
): FilaRanking[] {
  const factor = direccion === "asc" ? 1 : -1;
  const apellido = (f: FilaRanking) =>
    `${f.miembro.apellidos} ${f.miembro.nombres}`.trim().toLowerCase();

  return [...filas].sort((a, b) => {
    let base: number;
    switch (campo) {
      case "nombre":
        base = apellido(a).localeCompare(apellido(b));
        break;
      case "presentes":
        base = a.presentes - b.presentes;
        break;
      case "justificadas":
        base = a.justificadas - b.justificadas;
        break;
      case "pct":
      default:
        base = a.pct - b.pct;
        break;
    }
    if (base !== 0) return base * factor;
    // Desempate estable: % desc, luego apellido asc.
    const porPct = b.pct - a.pct;
    if (porPct !== 0) return porPct;
    return apellido(a).localeCompare(apellido(b));
  });
}

/** Atajo: calcula y ordena el ranking en una sola llamada. */
export function rankingOrdenado(
  activos: Miembro[],
  asistencias: Asistencia[],
  realizadas: Tenida[],
  campo: CampoRanking = "pct",
  direccion: DireccionOrden = "desc"
): FilaRanking[] {
  return ordenarRanking(calcularRanking(activos, asistencias, realizadas), campo, direccion);
}

/** Promedio de asistencia del Taller (0..100). */
export function promedioAsistencia(filas: FilaRanking[]): number {
  if (filas.length === 0) return 0;
  const suma = filas.reduce((acc, f) => acc + f.pct, 0);
  return Math.round(suma / filas.length);
}
