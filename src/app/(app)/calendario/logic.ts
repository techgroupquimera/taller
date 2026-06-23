/**
 * Lógica PURA del módulo Calendario.
 *
 * Sin repo, sin React, sin next/*. Todo recibe datos por parámetro y devuelve
 * valores. Así la página (server) y el componente (client) comparten cálculos
 * y la etapa de tests puede ejercitarlos directamente.
 */

import {
  TIPO_TENIDA_LABEL,
  ESTADO_OBOLO_LABEL,
  type TipoTenida,
  type EstadoObolo,
  type EstadoTenida,
} from "@/lib/types";

/* ─────────────────────────────── Modelo ─────────────────────────────── */

export type TipoEvento = "tenida" | "cumple" | "obolo";

export interface EventoCalendario {
  id: string;
  tipo: TipoEvento;
  /** año/mes/día originales (para cumpleaños el año se ignora al ubicar). */
  anio: number;
  mes: number; // 0-11
  dia: number;
  iso: string;
  titulo: string;
  grado?: number;
  // Tenida
  subtipoTenida?: TipoTenida;
  estadoTenida?: EstadoTenida;
  lugar?: string | null;
  // Óbolo
  estadoObolo?: EstadoObolo;
  monto?: number;
  concepto?: string;
  periodo?: string;
  // Cumpleaños
  anioNacimiento?: number;
}

/** Evento ya ubicado en una celda concreta del mes visible. */
export interface EventoUbicado extends EventoCalendario {
  diaVisible: number; // día del mes visible
}

/** Evento proyectado hacia el futuro para la agenda de próximos. */
export interface EventoProximo extends EventoCalendario {
  fechaOrden: number; // epoch ms del día de ocurrencia
  anioMostrar: number; // año en que ocurre la próxima vez
}

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
] as const;

export const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;

/** Orden de prioridad dentro de un día: tenida → cumple → óbolo. */
export const PESO_TIPO: Record<TipoEvento, number> = { tenida: 0, cumple: 1, obolo: 2 };

/* ─────────────────────────────── Helpers ─────────────────────────────── */

/** Entero a dos dígitos: 3 → "03". */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Extrae año, mes (0-11) y día de un ISO string SIN que la zona horaria lo corra.
 * Devuelve null si la cadena no empieza por AAAA-MM-DD.
 */
export function partesFecha(iso: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
}

/**
 * Mes inicial a partir del parámetro de URL ?mes=AAAA-MM.
 * Si es inválido o ausente, devuelve el mes de `hoy`.
 * Devuelve { anio, mes } con mes 0-11.
 */
export function mesInicialDesdeParam(
  mes: string | undefined,
  hoy: Date
): { anio: number; mes: number } {
  let anio = hoy.getFullYear();
  let m = hoy.getMonth();
  if (mes && /^\d{4}-\d{2}$/.test(mes)) {
    const [y, mm] = mes.split("-").map(Number);
    if (mm >= 1 && mm <= 12) {
      anio = y;
      m = mm - 1;
    }
  }
  return { anio, mes: m };
}

/** Clave de URL para un mes visible: (2026, 5) → "2026-06". */
export function claveMes(anio: number, mes: number): string {
  return `${anio}-${pad2(mes + 1)}`;
}

/** Cadena ISO de fecha (sin hora) para `hoy`: → "2026-06-07". */
export function hoyISODe(hoy: Date): string {
  return `${hoy.getFullYear()}-${pad2(hoy.getMonth() + 1)}-${pad2(hoy.getDate())}`;
}

/** Descompone "AAAA-MM-DD" en [año, mes(1-12), día]. */
export function partesISOSimple(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m, d];
}

/* ─────────────────────────── Cálculos de mes ─────────────────────────── */

/** Días que tiene el mes (0-11) del año dado. */
export function diasEnMes(anio: number, mes: number): number {
  return new Date(anio, mes + 1, 0).getDate();
}

/** Desplazamiento de la primera celda con la semana iniciando en LUNES (0-6). */
export function offsetPrimerDia(anio: number, mes: number): number {
  // getDay(): 0=Dom..6=Sáb → lunes como inicio
  return (new Date(anio, mes, 1).getDay() + 6) % 7;
}

/**
 * Cuadrícula de celdas del mes: nulls de relleno al inicio, los días, y
 * nulls hasta completar semanas de 7.
 */
export function celdasDelMes(anio: number, mes: number): (number | null)[] {
  const total = diasEnMes(anio, mes);
  const offset = offsetPrimerDia(anio, mes);
  const celdas: (number | null)[] = [];
  for (let i = 0; i < offset; i++) celdas.push(null);
  for (let d = 1; d <= total; d++) celdas.push(d);
  while (celdas.length % 7 !== 0) celdas.push(null);
  return celdas;
}

/** Suma `delta` meses a (anio, mes) normalizando el desbordamiento. */
export function avanzarMes(anio: number, mes: number, delta: number): { anio: number; mes: number } {
  const d = new Date(anio, mes + delta, 1);
  return { anio: d.getFullYear(), mes: d.getMonth() };
}

/* ─────────────────────── Filtro / ubicación / agrupación ──────────────── */

/** Filtra una lista de eventos por el conjunto de tipos activos. */
export function filtrarPorTipo(
  eventos: EventoCalendario[],
  tiposActivos: ReadonlySet<TipoEvento>
): EventoCalendario[] {
  return eventos.filter((e) => tiposActivos.has(e.tipo));
}

/**
 * Ubica los eventos que caen en el mes visible.
 * Cumpleaños: coinciden por mes/día en cualquier año (29-feb → 28 en año no
 * bisiesto). Resto: requiere mes Y año exactos.
 */
export function ubicarEventosDelMes(
  eventos: EventoCalendario[],
  anio: number,
  mes: number
): EventoUbicado[] {
  const ult = diasEnMes(anio, mes);
  const out: EventoUbicado[] = [];
  for (const e of eventos) {
    if (e.mes !== mes) continue;
    if (e.tipo === "cumple") {
      out.push({ ...e, diaVisible: Math.min(e.dia, ult) });
    } else if (e.anio === anio) {
      out.push({ ...e, diaVisible: e.dia });
    }
  }
  return out;
}

/**
 * Agrupa eventos ya ubicados por día visible, ordenados dentro del día por
 * prioridad de tipo (tenida → cumple → óbolo).
 */
export function agruparPorDia(eventos: EventoUbicado[]): Map<number, EventoUbicado[]> {
  const map = new Map<number, EventoUbicado[]>();
  for (const e of eventos) {
    const arr = map.get(e.diaVisible) ?? [];
    arr.push(e);
    map.set(e.diaVisible, arr);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => PESO_TIPO[a.tipo] - PESO_TIPO[b.tipo]);
  }
  return map;
}

/**
 * Próximos eventos desde `hoyISO` hacia adelante, ordenados por fecha, hasta
 * `limite`. Los cumpleaños se proyectan al próximo año si ya pasaron.
 */
export function proximosEventos(
  eventos: EventoCalendario[],
  hoyISO: string,
  limite = 8
): EventoProximo[] {
  const [hoyY, hoyM, hoyD] = partesISOSimple(hoyISO);
  const hoyMs = new Date(hoyY, hoyM - 1, hoyD).getTime();
  const lista: EventoProximo[] = [];
  for (const e of eventos) {
    if (e.tipo === "cumple") {
      let y = hoyY;
      let t = new Date(y, e.mes, e.dia).getTime();
      if (t < hoyMs) {
        y = hoyY + 1;
        t = new Date(y, e.mes, e.dia).getTime();
      }
      lista.push({ ...e, fechaOrden: t, anioMostrar: y });
    } else {
      const t = new Date(e.anio, e.mes, e.dia).getTime();
      if (t < hoyMs) continue;
      lista.push({ ...e, fechaOrden: t, anioMostrar: e.anio });
    }
  }
  lista.sort((a, b) => a.fechaOrden - b.fechaOrden);
  return lista.slice(0, limite);
}

/** ¿(anio, mes, dia) es el día de hoyISO? */
export function esHoy(anio: number, mes: number, dia: number, hoyISO: string): boolean {
  const [y, m, d] = partesISOSimple(hoyISO);
  return anio === y && mes === m - 1 && dia === d;
}

/* ───────────────────────── Conteos / resumen ─────────────────────────── */

/** Cuenta cuántos eventos hay de cada tipo en una lista. */
export function contarPorTipo(eventos: EventoCalendario[]): Record<TipoEvento, number> {
  const out: Record<TipoEvento, number> = { tenida: 0, cumple: 0, obolo: 0 };
  for (const e of eventos) out[e.tipo] += 1;
  return out;
}

/** Suma el monto (Bs) de los eventos de óbolo de una lista. */
export function totalObolos(eventos: EventoCalendario[]): number {
  return eventos.reduce((acc, e) => (e.tipo === "obolo" ? acc + (e.monto ?? 0) : acc), 0);
}

/* ─────────────────────────── Render de texto ─────────────────────────── */

/** Etiqueta breve del evento para la celda del calendario. */
export function tituloCorto(e: EventoCalendario, gradoAbrev: (g: number) => string): string {
  if (e.tipo === "tenida") {
    const tipo = e.subtipoTenida ? TIPO_TENIDA_LABEL[e.subtipoTenida] : "Tenida";
    return `${tipo} · ${gradoAbrev(e.grado ?? 1)}`;
  }
  return e.titulo;
}

/** Texto del tooltip / detalle de un evento. */
export function detalleEvento(
  e: EventoCalendario,
  gradoAbrev: (g: number) => string,
  formatBs: (n: number) => string
): string {
  if (e.tipo === "tenida") {
    const tipo = e.subtipoTenida ? TIPO_TENIDA_LABEL[e.subtipoTenida] : "Tenida";
    const lugar = e.lugar ? ` — ${e.lugar}` : "";
    return `Tenida ${tipo} en ${gradoAbrev(e.grado ?? 1)}${lugar}`;
  }
  if (e.tipo === "cumple") {
    return `Aniversario natalicio de ${e.titulo} (${gradoAbrev(e.grado ?? 1)})`;
  }
  const monto = e.monto != null ? ` — ${formatBs(e.monto)}` : "";
  return `Óbolo ${e.concepto ?? ""} de ${e.titulo}${monto} (${ESTADO_OBOLO_LABEL[e.estadoObolo ?? "pendiente"]})`;
}

/** Segunda línea del listado lateral / panel de detalle. */
export function lineaSecundaria(
  e: EventoCalendario,
  gradoAbrev: (g: number) => string,
  formatBs: (n: number) => string
): string {
  if (e.tipo === "tenida") {
    const tipo = e.subtipoTenida ? TIPO_TENIDA_LABEL[e.subtipoTenida] : "Tenida";
    return `${tipo} en ${gradoAbrev(e.grado ?? 1)}${e.lugar ? ` · ${e.lugar}` : ""}`;
  }
  if (e.tipo === "cumple") {
    return `Aniversario natalicio · ${gradoAbrev(e.grado ?? 1)}`;
  }
  const monto = e.monto != null ? formatBs(e.monto) : "";
  return `${e.concepto ?? "Óbolo"}${monto ? ` · ${monto}` : ""}`;
}

/** Etiqueta larga del día seleccionado: "7 de Junio de 2026". */
export function tituloDiaSeleccionado(anio: number, mes: number, dia: number): string {
  return `${dia} de ${MESES[mes]} de ${anio}`;
}
