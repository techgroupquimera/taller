/**
 * logic.ts — Funciones de CÁLCULO PURO del módulo Trabajos / Planchas.
 *
 * REGLAS: puras, sin repo, sin React, sin next/*. Reciben datos por parámetro
 * y devuelven valores. Se usan desde la página (Server Component) y son
 * testeables de forma aislada en la siguiente etapa.
 *
 * Tipos del dominio desde "@/lib/types"; formato/UI NO se tocan aquí.
 */
import {
  ESTADO_PLANCHA_LABEL,
  GRADOS_CON_ACTA,
  type Plancha,
  type EstadoPlancha,
} from "@/lib/types";

/** Estados de plancha en orden del flujo de trabajo. */
export const ESTADOS_PLANCHA: EstadoPlancha[] = [
  "borrador",
  "presentada",
  "aprobada",
  "archivada",
];

/**
 * Grados disponibles para planchas: simbolismo (1=Apr, 2=Comp, 3=Maestro) +
 * grados del escocismo con acta (IV–XXXIII).
 */
export const GRADOS_PLANCHA: number[] = [1, 2, 3, ...GRADOS_CON_ACTA];

// ───────────────────────────── Filtros ─────────────────────────────

export interface FiltroPlanchas {
  /** Texto libre: busca en título y tema (insensible a may/min y acentos). */
  q?: string | null;
  /** id del autor (autor_id). */
  autor?: string | null;
  /** Grado 1..3. */
  grado?: number | null;
  /** Estado del flujo de trabajo. */
  estado?: EstadoPlancha | null;
  /** Tema exacto. */
  tema?: string | null;
}

/** Normaliza texto: minúsculas y sin acentos, para comparar/buscar. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

/** ¿La plancha coincide con el texto de búsqueda en título o tema? */
export function coincideBusqueda(p: Plancha, q?: string | null): boolean {
  if (!q) return true;
  const needle = normalizar(q);
  if (!needle) return true;
  const enTitulo = normalizar(p.titulo ?? "").includes(needle);
  const enTema = normalizar(p.tema ?? "").includes(needle);
  return enTitulo || enTema;
}

/**
 * Filtra una lista de planchas según búsqueda de texto, autor, grado,
 * estado y tema. Cualquier campo nulo/indefinido NO restringe.
 */
export function filtrarPlanchas(
  planchas: Plancha[],
  filtro: FiltroPlanchas
): Plancha[] {
  return planchas.filter((p) => {
    if (!coincideBusqueda(p, filtro.q)) return false;
    if (filtro.autor && p.autor_id !== filtro.autor) return false;
    if (filtro.grado && p.grado !== filtro.grado) return false;
    if (filtro.estado && p.estado !== filtro.estado) return false;
    if (filtro.tema && p.tema !== filtro.tema) return false;
    return true;
  });
}

/** ¿El filtro tiene algún criterio activo? */
export function hayFiltroActivo(filtro: FiltroPlanchas): boolean {
  return Boolean(
    (filtro.q && filtro.q.trim().length) ||
      filtro.autor ||
      filtro.grado ||
      filtro.estado ||
      filtro.tema
  );
}

// ───────────────────────────── Ordenamientos ─────────────────────────────

function tiempoFecha(p: Plancha): number {
  return p.fecha ? new Date(p.fecha).getTime() : 0;
}

/** Copia ordenada por fecha descendente (más reciente primero). */
export function ordenarPorFechaDesc(planchas: Plancha[]): Plancha[] {
  return [...planchas].sort((a, b) => tiempoFecha(b) - tiempoFecha(a));
}

/** Copia ordenada por fecha ascendente (más próxima/antigua primero). */
export function ordenarPorFechaAsc(planchas: Plancha[]): Plancha[] {
  return [...planchas].sort((a, b) => tiempoFecha(a) - tiempoFecha(b));
}

// ───────────────────────────── Agenda ─────────────────────────────

/**
 * Agenda de presentaciones: planchas en borrador o presentada,
 * ordenadas por fecha ascendente. Recibe la lista completa (no filtrada).
 */
export function agendaPresentaciones(planchas: Plancha[]): Plancha[] {
  const pendientes = planchas.filter(
    (p) => p.estado === "borrador" || p.estado === "presentada"
  );
  return ordenarPorFechaAsc(pendientes);
}

// ───────────────────────────── Contadores ─────────────────────────────

/** Cuenta cuántas planchas hay por cada estado del flujo. */
export function contarPorEstado(
  planchas: Plancha[]
): Record<EstadoPlancha, number> {
  const base: Record<EstadoPlancha, number> = {
    borrador: 0,
    presentada: 0,
    aprobada: 0,
    archivada: 0,
  };
  for (const p of planchas) {
    if (p.estado in base) base[p.estado] += 1;
  }
  return base;
}

/** Cuenta cuántas planchas hay por grado (1..3 garantizados en 0). */
export function contarPorGrado(planchas: Plancha[]): Record<number, number> {
  const base: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  for (const p of planchas) {
    base[p.grado] = (base[p.grado] ?? 0) + 1;
  }
  return base;
}

/** Métricas resumidas para las tarjetas de estadística. */
export interface MetricasPlanchas {
  total: number;
  presentadas: number;
  aprobadas: number;
  enAgenda: number;
}

/** Calcula las métricas resumidas sobre la lista completa de planchas. */
export function calcularMetricas(planchas: Plancha[]): MetricasPlanchas {
  const porEstado = contarPorEstado(planchas);
  return {
    total: planchas.length,
    presentadas: porEstado.presentada,
    aprobadas: porEstado.aprobada,
    enAgenda: porEstado.borrador + porEstado.presentada,
  };
}

/** Porcentaje de planchas aprobadas sobre el total (0..100, redondeado). */
export function porcentajeAprobadas(planchas: Plancha[]): number {
  if (!planchas.length) return 0;
  const aprobadas = planchas.filter((p) => p.estado === "aprobada").length;
  return Math.round((aprobadas / planchas.length) * 100);
}

// ───────────────────────── Temas disponibles ─────────────────────────

/** Lista única y ordenada (es) de temas presentes en las planchas. */
export function temasDisponibles(planchas: Plancha[]): string[] {
  const set = new Set<string>();
  for (const p of planchas) {
    if (p.tema && p.tema.trim().length) set.add(p.tema);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
}

// ───────────────────────── Flujo de estado ─────────────────────────

/**
 * Transiciones permitidas del flujo borrador→presentada→aprobada→archivada
 * (con reversiones razonables). Devuelve los estados destino válidos.
 */
export function transicionesPermitidas(estado: EstadoPlancha): EstadoPlancha[] {
  switch (estado) {
    case "borrador":
      return ["presentada"];
    case "presentada":
      return ["aprobada", "borrador"];
    case "aprobada":
      return ["archivada", "presentada"];
    case "archivada":
      return ["aprobada"];
    default:
      return [];
  }
}

/** ¿Es válido pasar de `desde` a `hacia` según el flujo? */
export function esTransicionValida(
  desde: EstadoPlancha,
  hacia: EstadoPlancha
): boolean {
  return transicionesPermitidas(desde).includes(hacia);
}

/** Siguiente estado natural del flujo (avance), o null si es terminal. */
export function siguienteEstado(estado: EstadoPlancha): EstadoPlancha | null {
  const idx = ESTADOS_PLANCHA.indexOf(estado);
  if (idx === -1 || idx >= ESTADOS_PLANCHA.length - 1) return null;
  return ESTADOS_PLANCHA[idx + 1];
}

// ───────────────────────────── CSV ─────────────────────────────

/** Escapa un campo para CSV (comillas dobles y separadores). */
export function escaparCampoCsv(valor: string): string {
  const v = valor ?? "";
  if (/[",\n;]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

export interface OpcionesCsv {
  /** Resuelve el nombre del autor a partir de su id (opcional). */
  nombreAutor?: (autorId: string | null) => string;
}

/**
 * Genera un CSV del archivo de planchas. Columnas:
 * Título, Autor, Grado, Tema, Estado, Fecha.
 * No formatea fechas/grados con libs externas: salida cruda y estable.
 */
export function generarCsvPlanchas(
  planchas: Plancha[],
  opciones: OpcionesCsv = {}
): string {
  const encabezado = ["Titulo", "Autor", "Grado", "Tema", "Estado", "Fecha"];
  const nombreAutor =
    opciones.nombreAutor ?? ((id: string | null) => id ?? "");
  const filas = planchas.map((p) =>
    [
      p.titulo ?? "",
      nombreAutor(p.autor_id),
      String(p.grado),
      p.tema ?? "",
      ESTADO_PLANCHA_LABEL[p.estado] ?? p.estado,
      p.fecha ?? "",
    ]
      .map((c) => escaparCampoCsv(c))
      .join(",")
  );
  return [encabezado.join(","), ...filas].join("\n");
}
