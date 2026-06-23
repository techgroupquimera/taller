/**
 * Lógica PURA del módulo Óbolos (capitación).
 *
 * Funciones sin dependencias de React, Next.js ni del repo. Reciben los datos
 * por parámetro y devuelven valores. Así pueden testearse de forma aislada y
 * reutilizarse desde la página (Server Component) y el route handler de CSV.
 *
 * NO importar: "@/lib/data/repo", "react", "next/*". Solo tipos del dominio.
 */
import {
  ESTADO_OBOLO_LABEL,
  GRADO_LABEL,
  type Obolo,
  type Miembro,
  type EstadoObolo,
} from "@/lib/types";

// ───────────────────────────── Tipos auxiliares ─────────────────────────────

/** Estados válidos de un óbolo (orden de prioridad para listados). */
export const ESTADOS_OBOLO: readonly EstadoObolo[] = [
  "mora",
  "pendiente",
  "pagado",
  "exento",
] as const;

/** Filtro de estado en la página: un estado concreto o "todos". */
export type FiltroEstado = EstadoObolo | "todos";

/** Mínimo necesario para describir a un hermano en este módulo. */
export type MiembroLike = Pick<
  Miembro,
  "id" | "nombres" | "apellidos" | "grado" | "foto_url"
>;

// ───────────────────────────── Periodo (AAAA-MM) ─────────────────────────────

/** Patrón de un periodo válido "AAAA-MM" (mes 01..12). */
export const RE_PERIODO = /^\d{4}-(0[1-9]|1[0-2])$/;

/** ¿La cadena es un periodo "AAAA-MM" válido? */
export function esPeriodoValido(periodo: string | null | undefined): boolean {
  return typeof periodo === "string" && RE_PERIODO.test(periodo);
}

/** Periodo "AAAA-MM" correspondiente a una fecha dada (por defecto, hoy). */
export function periodoDe(ahora: Date = new Date()): string {
  if (Number.isNaN(ahora.getTime())) return "1970-01";
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}`;
}

/** Año (AAAA) extraído de un periodo "AAAA-MM"; null si no es válido. */
export function anioDePeriodo(periodo: string): number | null {
  if (!esPeriodoValido(periodo)) return null;
  return Number(periodo.slice(0, 4));
}

/**
 * Lista ordenada (desc) de periodos disponibles, garantizando que `actual`
 * esté presente. Útil para el selector de periodo.
 */
export function periodosDisponibles(
  obolos: Pick<Obolo, "periodo">[],
  actual: string,
): string[] {
  const set = new Set<string>([actual]);
  for (const o of obolos) if (esPeriodoValido(o.periodo)) set.add(o.periodo);
  return Array.from(set).sort().reverse();
}

// ───────────────────────────── Nombre / orden ─────────────────────────────

/** Quita tildes y pasa a minúsculas para comparaciones tolerantes. */
export function normalizarTexto(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Nombre completo de un hermano (o un texto neutro si falta). */
export function nombreDe(m: MiembroLike | null | undefined): string {
  if (!m) return "Hermano desconocido";
  return `${m.nombres} ${m.apellidos}`.trim();
}

/** Comparador alfabético por apellido+nombre, tolerante a tildes. */
export function compararPorNombre(
  a: MiembroLike | null | undefined,
  b: MiembroLike | null | undefined,
): number {
  const ka = a ? normalizarTexto(`${a.apellidos} ${a.nombres}`) : "";
  const kb = b ? normalizarTexto(`${b.apellidos} ${b.nombres}`) : "";
  return ka.localeCompare(kb, "es");
}

// ───────────────────────────── Filtro y orden ─────────────────────────────

/** Filtra óbolos por periodo. No muta el arreglo original. */
export function obolosDePeriodo<T extends Pick<Obolo, "periodo">>(
  obolos: T[],
  periodo: string,
): T[] {
  return obolos.filter((o) => o.periodo === periodo);
}

/** Filtra óbolos por estado; "todos" no filtra. No muta el arreglo. */
export function filtrarPorEstado<T extends Pick<Obolo, "estado">>(
  obolos: T[],
  estado: FiltroEstado,
): T[] {
  if (estado === "todos") return [...obolos];
  return obolos.filter((o) => o.estado === estado);
}

/** Prioridad de un estado para ordenar (mora primero, exento al final). */
export function prioridadEstado(estado: EstadoObolo): number {
  const i = ESTADOS_OBOLO.indexOf(estado);
  return i === -1 ? ESTADOS_OBOLO.length : i;
}

/**
 * Ordena una COPIA de los óbolos por estado (mora→pendiente→pagado→exento) y,
 * en empate, por el nombre del hermano (usando `porMiembro`: id → hermano).
 */
export function ordenarObolos<T extends Pick<Obolo, "estado" | "miembro_id">>(
  obolos: T[],
  porMiembro: Map<string, MiembroLike>,
): T[] {
  return [...obolos].sort((a, b) => {
    const pe = prioridadEstado(a.estado) - prioridadEstado(b.estado);
    if (pe !== 0) return pe;
    return compararPorNombre(porMiembro.get(a.miembro_id), porMiembro.get(b.miembro_id));
  });
}

// ───────────────────────────── Vencimiento / mora ─────────────────────────────

/**
 * Días vencidos de un óbolo respecto a `ahora`. Positivo si ya venció.
 * Devuelve 0 si no hay fecha de vencimiento, si es inválida o si aún no vence.
 */
export function diasVencido(
  fechaVencimiento: string | null | undefined,
  ahora: Date = new Date(),
): number {
  if (!fechaVencimiento) return 0;
  const venc = new Date(fechaVencimiento);
  if (Number.isNaN(venc.getTime())) return 0;
  const ms = ahora.getTime() - venc.getTime();
  if (ms <= 0) return 0;
  return Math.floor(ms / (24 * 3600 * 1000));
}

/**
 * ¿El óbolo está vencido y aún sin pagar? (pendiente o ya en mora, con
 * vencimiento pasado).
 */
export function estaVencido(
  o: Pick<Obolo, "estado" | "fecha_vencimiento">,
  ahora: Date = new Date(),
): boolean {
  if (o.estado !== "pendiente" && o.estado !== "mora") return false;
  return diasVencido(o.fecha_vencimiento, ahora) > 0;
}

/** Parámetros del cálculo de recargo por mora. */
export interface ParamsRecargo {
  /** Recargo porcentual por mes de atraso (p.ej. 0.02 = 2% mensual). */
  tasaMensual?: number;
  /** Días de gracia antes de comenzar a cobrar recargo. */
  diasGracia?: number;
  /** Tope del recargo como fracción del monto (p.ej. 0.5 = máx. 50%). */
  topeFraccion?: number;
}

/** Valores por defecto del recargo por mora (2% mensual, 5 días de gracia, tope 50%). */
export const RECARGO_DEFAULT: Required<ParamsRecargo> = {
  tasaMensual: 0.02,
  diasGracia: 5,
  topeFraccion: 0.5,
};

/**
 * Calcula el recargo en Bs por mora de un óbolo según los días vencidos.
 * Lineal por día (tasaMensual prorrateada a 30 días), tras los días de gracia,
 * con tope. Devuelve 0 si no hay atraso efectivo. Redondea a 2 decimales.
 */
export function calcularRecargo(
  monto: number,
  dias: number,
  params: ParamsRecargo = {},
): number {
  const { tasaMensual, diasGracia, topeFraccion } = { ...RECARGO_DEFAULT, ...params };
  if (!(monto > 0)) return 0;
  const efectivos = dias - diasGracia;
  if (efectivos <= 0) return 0;
  const tasaDiaria = tasaMensual / 30;
  const bruto = monto * tasaDiaria * efectivos;
  const tope = monto * topeFraccion;
  const recargo = Math.min(bruto, tope);
  return Math.round(recargo * 100) / 100;
}

/**
 * Recargo de un óbolo concreto a la fecha `ahora`. Solo aplica a óbolos
 * vencidos sin pagar (pendiente/mora). 0 en cualquier otro caso.
 */
export function recargoDeObolo(
  o: Pick<Obolo, "estado" | "monto" | "fecha_vencimiento">,
  ahora: Date = new Date(),
  params: ParamsRecargo = {},
): number {
  if (!estaVencido(o, ahora)) return 0;
  return calcularRecargo(o.monto, diasVencido(o.fecha_vencimiento, ahora), params);
}

/** Total adeudado de un óbolo (monto + recargo si está vencido sin pagar). */
export function totalConRecargo(
  o: Pick<Obolo, "estado" | "monto" | "fecha_vencimiento">,
  ahora: Date = new Date(),
  params: ParamsRecargo = {},
): number {
  return o.monto + recargoDeObolo(o, ahora, params);
}

// ───────────────────────────── Totales del periodo ─────────────────────────────

export interface ResumenPeriodo {
  total: number;        // cantidad de óbolos del periodo
  recaudado: number;    // Bs efectivamente pagados
  pendiente: number;    // Bs pendientes (no vencidos)
  enMora: number;       // Bs en mora
  exento: number;       // Bs exentos
  recargos: number;     // Bs de recargo acumulado por mora/vencidos
  porCobrar: number;    // pendiente + enMora + recargos
  pagados: number;      // cantidad de óbolos pagados
  morosos: number;      // cantidad de óbolos en mora
}

/** Suma de montos de los óbolos que cumplen el predicado. */
export function sumarMontos<T extends Pick<Obolo, "monto">>(
  obolos: T[],
  predicado: (o: T) => boolean = () => true,
): number {
  return obolos.reduce((s, o) => (predicado(o) ? s + o.monto : s), 0);
}

/** Calcula el resumen económico de un conjunto de óbolos (de un periodo). */
export function resumenPeriodo(
  obolos: Pick<Obolo, "estado" | "monto" | "fecha_vencimiento">[],
  ahora: Date = new Date(),
  params: ParamsRecargo = {},
): ResumenPeriodo {
  const recaudado = sumarMontos(obolos, (o) => o.estado === "pagado");
  const pendiente = sumarMontos(obolos, (o) => o.estado === "pendiente");
  const enMora = sumarMontos(obolos, (o) => o.estado === "mora");
  const exento = sumarMontos(obolos, (o) => o.estado === "exento");
  const recargos =
    Math.round(
      obolos.reduce((s, o) => s + recargoDeObolo(o, ahora, params), 0) * 100,
    ) / 100;
  return {
    total: obolos.length,
    recaudado,
    pendiente,
    enMora,
    exento,
    recargos,
    porCobrar: pendiente + enMora + recargos,
    pagados: obolos.filter((o) => o.estado === "pagado").length,
    morosos: obolos.filter((o) => o.estado === "mora").length,
  };
}

/** Porcentaje entero seguro (evita división por cero). */
export function porcentaje(parte: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((parte / total) * 100);
}

/**
 * Porcentaje de cumplimiento (recaudación) del periodo: Bs pagados sobre el
 * total exigible (todos menos exentos).
 */
export function porcentajeCumplimiento(
  obolos: Pick<Obolo, "estado" | "monto">[],
): number {
  const exigible = sumarMontos(obolos, (o) => o.estado !== "exento");
  const pagado = sumarMontos(obolos, (o) => o.estado === "pagado");
  return porcentaje(pagado, exigible);
}

/**
 * Mediana de montos (para sugerir el valor de capitación a emitir).
 * `fallback` si no hay datos. Redondea al entero.
 */
export function medianaMonto(montos: number[], fallback = 150): number {
  if (!montos.length) return fallback;
  const s = [...montos].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

// ───────────────────────────── Resumen anual por hermano ─────────────────────────────

export interface FilaResumenAnual {
  miembroId: string;
  nombre: string;
  grado: number;
  /** Cantidad de óbolos del año por estado. */
  total: number;
  pagados: number;
  pendientes: number;
  enMora: number;
  exentos: number;
  /** Bs aportados (pagados) y Bs aún adeudados (pendiente + mora). */
  aportado: number;
  adeudado: number;
  /** Cumplimiento % (pagados sobre exigibles del año). */
  cumplimiento: number;
}

/**
 * Construye el resumen ANUAL por hermano: agrupa los óbolos del `anio`
 * (formato del periodo "AAAA-MM") por miembro y calcula conteos y montos.
 * Ordena por cumplimiento ascendente (los más atrasados primero) y luego por
 * nombre. `porMiembro` mapea id → hermano para el nombre/grado.
 */
export function resumenAnualPorHermano(
  obolos: Pick<Obolo, "miembro_id" | "periodo" | "estado" | "monto">[],
  anio: number,
  porMiembro: Map<string, MiembroLike>,
): FilaResumenAnual[] {
  const prefijo = `${anio}-`;
  const grupos = new Map<string, Pick<Obolo, "estado" | "monto">[]>();
  for (const o of obolos) {
    if (!o.periodo.startsWith(prefijo)) continue;
    const arr = grupos.get(o.miembro_id) ?? [];
    arr.push(o);
    grupos.set(o.miembro_id, arr);
  }

  const filas: FilaResumenAnual[] = [];
  for (const [miembroId, lista] of grupos) {
    const m = porMiembro.get(miembroId);
    const aportado = sumarMontos(lista, (o) => o.estado === "pagado");
    const adeudado = sumarMontos(
      lista,
      (o) => o.estado === "pendiente" || o.estado === "mora",
    );
    filas.push({
      miembroId,
      nombre: nombreDe(m),
      grado: m?.grado ?? 0,
      total: lista.length,
      pagados: lista.filter((o) => o.estado === "pagado").length,
      pendientes: lista.filter((o) => o.estado === "pendiente").length,
      enMora: lista.filter((o) => o.estado === "mora").length,
      exentos: lista.filter((o) => o.estado === "exento").length,
      aportado,
      adeudado,
      cumplimiento: porcentajeCumplimiento(lista),
    });
  }

  filas.sort(
    (a, b) =>
      a.cumplimiento - b.cumplimiento ||
      normalizarTexto(a.nombre).localeCompare(normalizarTexto(b.nombre), "es"),
  );
  return filas;
}

// ───────────────────────────── Generación de óbolos ─────────────────────────────

/** Fecha de vencimiento por defecto de un periodo: día 10. */
export function vencimientoPorDefecto(periodo: string, dia = 10): string {
  return `${periodo}-${String(dia).padStart(2, "0")}`;
}

/**
 * Dada la lista de HH∴ activos y los óbolos ya existentes del periodo, devuelve
 * los miembro_id a los que FALTA emitir óbolo (sin duplicar). Función pura: el
 * caller hace los repo.insert con estos ids.
 */
export function miembrosSinObolo(
  activos: Pick<Miembro, "id">[],
  existentes: Pick<Obolo, "miembro_id">[],
): string[] {
  const con = new Set(existentes.map((o) => o.miembro_id));
  return activos.filter((m) => !con.has(m.id)).map((m) => m.id);
}

/**
 * Calcula qué óbolos pendientes deben pasar a mora por vencimiento a la fecha
 * `ahora`. Devuelve los ids. Función pura: el caller hace los repo.update.
 */
export function obolosAVencer(
  obolos: Pick<Obolo, "id" | "estado" | "fecha_vencimiento">[],
  ahora: Date = new Date(),
): string[] {
  return obolos
    .filter((o) => o.estado === "pendiente" && diasVencido(o.fecha_vencimiento, ahora) > 0)
    .map((o) => o.id);
}

// ───────────────────────────── CSV ─────────────────────────────

/** Escapa un valor para CSV (comillas, comas, saltos de línea). */
export function csvEscape(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Une una fila de campos en una línea CSV. */
export function csvRow(campos: unknown[]): string {
  return campos.map(csvEscape).join(",");
}

/** Etiqueta legible del estado de un óbolo. */
export function estadoOboloLabel(estado: EstadoObolo): string {
  return ESTADO_OBOLO_LABEL[estado] ?? estado;
}

/** Cabeceras del CSV de óbolos por periodo. */
export const CSV_HEADERS_OBOLOS = [
  "Hermano",
  "Grado",
  "Periodo",
  "Concepto",
  "Monto (Bs)",
  "Estado",
  "Vencimiento",
  "Días vencido",
  "Recargo (Bs)",
  "Total adeudado (Bs)",
  "Fecha de pago",
  "Método",
] as const;

/**
 * Genera el contenido CSV del estado de óbolos de un periodo (o conjunto dado).
 * `porMiembro` mapea id → hermano. Antepone BOM UTF-8 para Excel.
 */
export function generarCsvObolos(
  obolos: Obolo[],
  porMiembro: Map<string, MiembroLike>,
  ahora: Date = new Date(),
  params: ParamsRecargo = {},
): string {
  const lineas: string[] = [csvRow([...CSV_HEADERS_OBOLOS])];
  for (const o of obolos) {
    const m = porMiembro.get(o.miembro_id);
    const dias = estaVencido(o, ahora) ? diasVencido(o.fecha_vencimiento, ahora) : 0;
    const recargo = recargoDeObolo(o, ahora, params);
    lineas.push(
      csvRow([
        nombreDe(m),
        GRADO_LABEL[m?.grado ?? 0] ?? (m ? `${m.grado}°` : ""),
        o.periodo,
        o.concepto,
        o.monto,
        estadoOboloLabel(o.estado),
        o.fecha_vencimiento ?? "",
        dias,
        recargo,
        o.monto + recargo,
        o.fecha_pago ?? "",
        o.metodo ?? "",
      ]),
    );
  }
  return "﻿" + lineas.join("\r\n");
}

/** Cabeceras del CSV del resumen anual por hermano. */
export const CSV_HEADERS_ANUAL = [
  "Hermano",
  "Grado",
  "Óbolos",
  "Pagados",
  "Pendientes",
  "En mora",
  "Exentos",
  "Aportado (Bs)",
  "Adeudado (Bs)",
  "Cumplimiento (%)",
] as const;

/** Genera el CSV del resumen anual por hermano. Antepone BOM UTF-8 para Excel. */
export function generarCsvResumenAnual(filas: FilaResumenAnual[]): string {
  const lineas: string[] = [csvRow([...CSV_HEADERS_ANUAL])];
  for (const f of filas) {
    lineas.push(
      csvRow([
        f.nombre,
        GRADO_LABEL[f.grado] ?? (f.grado ? `${f.grado}°` : ""),
        f.total,
        f.pagados,
        f.pendientes,
        f.enMora,
        f.exentos,
        f.aportado,
        f.adeudado,
        f.cumplimiento,
      ]),
    );
  }
  return "﻿" + lineas.join("\r\n");
}

/** Nombre de archivo CSV para el estado de óbolos de un periodo. */
export function nombreArchivoObolos(periodo: string): string {
  return `obolos-${periodo}.csv`;
}

/** Nombre de archivo CSV para el resumen anual. */
export function nombreArchivoAnual(anio: number): string {
  return `obolos-resumen-${anio}.csv`;
}
