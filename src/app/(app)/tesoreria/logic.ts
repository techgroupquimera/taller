/**
 * Lógica de CÁLCULO PURO del módulo Tesorería.
 *
 * Sin repo, sin React, sin next/*: todas las funciones reciben los datos por
 * parámetro y devuelven valores. Así son testeables de forma aislada y la
 * página (Server Component) las consume tras leer del repo.
 *
 * Todas operan sobre `Movimiento` (ver "@/lib/types"): el monto está en Bs,
 * el tipo es "ingreso" | "egreso" y `es_beneficencia` marca el Tronco.
 */
import type { Movimiento, TipoMovimiento } from "@/lib/types";

/** Saldo agregado de un conjunto de movimientos. */
export interface Saldo {
  ingresos: number;
  egresos: number;
  saldo: number;
}

/** Filtros (solo lectura) aplicables a la tabla de movimientos. */
export interface FiltrosMovimiento {
  tipo?: TipoMovimiento;
  categoria?: string;
  /** Fecha ISO (YYYY-MM-DD) inclusiva de inicio del rango. */
  desde?: string;
  /** Fecha ISO (YYYY-MM-DD) inclusiva de fin del rango. */
  hasta?: string;
}

/** Resumen de una categoría dentro de un conjunto de movimientos. */
export interface ResumenCategoria {
  categoria: string;
  ingresos: number;
  egresos: number;
  neto: number;
  /** Total movido (ingresos + egresos), base para las barras. */
  total: number;
  /** Cantidad de movimientos en la categoría. */
  cantidad: number;
  /** Porcentaje (0..100) del total movido frente al gran total. */
  porcentaje: number;
}

/** Un movimiento con su saldo acumulado (running balance) hasta ese punto. */
export interface MovimientoConSaldo {
  movimiento: Movimiento;
  /** Saldo acumulado tras aplicar este movimiento. */
  acumulado: number;
}

/**
 * Suma ingresos y egresos y calcula el saldo (ingresos − egresos).
 */
export function calcularSaldo(movs: Movimiento[]): Saldo {
  let ingresos = 0;
  let egresos = 0;
  for (const m of movs) {
    if (m.tipo === "ingreso") ingresos += m.monto;
    else egresos += m.monto;
  }
  return { ingresos, egresos, saldo: ingresos - egresos };
}

/**
 * Comparador para ordenar por fecha descendente (más reciente primero).
 */
export function porFechaDesc(a: Movimiento, b: Movimiento): number {
  return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
}

/**
 * Comparador para ordenar por fecha ascendente (más antiguo primero).
 */
export function porFechaAsc(a: Movimiento, b: Movimiento): number {
  return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
}

/**
 * Sólo los movimientos del Tronco de Beneficencia (es_beneficencia === true).
 */
export function soloBeneficencia(movs: Movimiento[]): Movimiento[] {
  return movs.filter((m) => m.es_beneficencia);
}

/**
 * Aplica los filtros de tipo, categoría y rango de fechas (todos opcionales).
 * El rango es inclusivo: compara la parte de fecha (YYYY-MM-DD) del movimiento.
 * No muta el arreglo de entrada.
 */
export function filtrarMovimientos(
  movs: Movimiento[],
  filtros: FiltrosMovimiento
): Movimiento[] {
  const { tipo, categoria, desde, hasta } = filtros;
  return movs.filter((m) => {
    if (tipo && m.tipo !== tipo) return false;
    if (categoria && m.categoria !== categoria) return false;
    const dia = fechaISO(m.fecha);
    if (desde && dia < desde) return false;
    if (hasta && dia > hasta) return false;
    return true;
  });
}

/**
 * Devuelve la parte de fecha (YYYY-MM-DD) de un valor ISO/fecha.
 * Si no es parseable, devuelve los primeros 10 caracteres del string.
 */
export function fechaISO(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(0, 10);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

/**
 * Lista de categorías disponibles: combina las sugeridas con las presentes en
 * los datos, sin duplicar, ordenadas alfabéticamente (es).
 */
export function categoriasDisponibles(
  sugeridas: readonly string[],
  movs: Movimiento[]
): string[] {
  return Array.from(
    new Set<string>([...sugeridas, ...movs.map((m) => m.categoria)])
  ).sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Resumen por categoría: para cada categoría acumula ingresos, egresos, neto,
 * total movido, cantidad y el porcentaje del total movido frente al gran total.
 * Devuelve las categorías ordenadas por total movido descendente.
 */
export function resumenPorCategoria(movs: Movimiento[]): ResumenCategoria[] {
  const mapa = new Map<string, ResumenCategoria>();
  for (const m of movs) {
    const r =
      mapa.get(m.categoria) ??
      {
        categoria: m.categoria,
        ingresos: 0,
        egresos: 0,
        neto: 0,
        total: 0,
        cantidad: 0,
        porcentaje: 0,
      };
    if (m.tipo === "ingreso") r.ingresos += m.monto;
    else r.egresos += m.monto;
    r.neto = r.ingresos - r.egresos;
    r.total = r.ingresos + r.egresos;
    r.cantidad += 1;
    mapa.set(m.categoria, r);
  }

  const filas = Array.from(mapa.values());
  const granTotal = filas.reduce((acc, r) => acc + r.total, 0);
  for (const r of filas) {
    r.porcentaje = granTotal > 0 ? (r.total / granTotal) * 100 : 0;
  }
  return filas.sort((a, b) => b.total - a.total);
}

/**
 * Calcula el saldo acumulado (running balance) recorriendo los movimientos en
 * orden cronológico ascendente. Devuelve cada movimiento con su acumulado, en
 * el orden pedido (`orden`, por defecto descendente para mostrar primero el
 * más reciente). El acumulado de cada fila es el saldo TRAS ese movimiento.
 */
export function conSaldoAcumulado(
  movs: Movimiento[],
  orden: "desc" | "asc" = "desc"
): MovimientoConSaldo[] {
  const asc = [...movs].sort(porFechaAsc);
  let acumulado = 0;
  const conSaldo: MovimientoConSaldo[] = asc.map((m) => {
    acumulado += m.tipo === "ingreso" ? m.monto : -m.monto;
    return { movimiento: m, acumulado };
  });
  return orden === "asc" ? conSaldo : conSaldo.reverse();
}

/**
 * Construye una query string (?tipo=...&categoria=...&desde=...&hasta=...) a
 * partir de un conjunto de filtros, omitiendo los vacíos. Devuelve "" si no
 * hay ninguno. No incluye la "?" inicial.
 */
export function construirQuery(filtros: FiltrosMovimiento): string {
  const params = new URLSearchParams();
  if (filtros.tipo) params.set("tipo", filtros.tipo);
  if (filtros.categoria) params.set("categoria", filtros.categoria);
  if (filtros.desde) params.set("desde", filtros.desde);
  if (filtros.hasta) params.set("hasta", filtros.hasta);
  return params.toString();
}

/**
 * Construye un href hacia una ruta base conservando filtros y aplicando un
 * parche parcial (un campo en `undefined` lo elimina del resultado).
 */
export function hrefConFiltros(
  base: string,
  filtros: FiltrosMovimiento,
  patch: Partial<FiltrosMovimiento>
): string {
  const next: FiltrosMovimiento = { ...filtros, ...patch };
  const qs = construirQuery(next);
  return qs ? `${base}?${qs}` : base;
}

/**
 * Normaliza el valor de tipo recibido por searchParams a un TipoMovimiento
 * válido, o undefined si no corresponde.
 */
export function normalizarTipo(value: string | undefined): TipoMovimiento | undefined {
  return value === "ingreso" || value === "egreso" ? value : undefined;
}

/**
 * Normaliza una fecha ISO de searchParams: devuelve YYYY-MM-DD si es válida,
 * o undefined. Acepta solo el formato de fecha de un <input type="date">.
 */
export function normalizarFecha(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const m = /^\d{4}-\d{2}-\d{2}$/.exec(value.trim());
  if (!m) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : value.trim();
}
