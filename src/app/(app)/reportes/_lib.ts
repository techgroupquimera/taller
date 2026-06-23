/**
 * _lib.ts — capa SERVER-ONLY del módulo de Reportes.
 *
 * Lee del repo y delega TODO el cálculo a `logic.ts` (puro, testeable).
 * La vista (page.tsx) y los Route Handlers usan estos wrappers, de modo que
 * pantalla y CSV calculen exactamente lo mismo.
 *
 * Compatibilidad: se re-exportan los nombres puros desde `logic.ts` para que
 * el código existente que importaba de "../_lib" siga funcionando.
 */
import "server-only";
import { repo } from "@/lib/data/repo";
import { nombreCompleto } from "@/lib/format";
import {
  type Asistencia,
  type Miembro,
  type Movimiento,
  type Obolo,
  type Oficio,
  type Plancha,
  type Tenida,
} from "@/lib/types";
import {
  buildCuadroAsistencia,
  buildCuadroOficiales,
  buildEstadoTesoreria,
  buildMorosos,
  buildResumenMembresia,
  buildResumenPlanchas,
  type CuadroAsistencia,
  type CuadroOficiales,
  type EstadoTesoreria,
  type RangoFechas,
  type ReporteMorosos,
  type ResumenMembresia,
  type ResumenPlanchas,
} from "./logic";

/* ───────── Re-exports de compatibilidad (núcleo puro vive en logic.ts) ───────── */
export {
  ASIS_TEXTO,
  buildCsv,
  cuadroAsistenciaCsv,
  morososCsv,
  oficialesCsv,
  planchasCsv,
  resumenMembresiaCsv,
  simboloAsistencia,
  tesoreriaCsv,
  hoyISO,
} from "./logic";
export type {
  CuadroAsistencia,
  CuadroOficiales,
  EstadoTesoreria,
  LineaCategoria,
  LineaMora,
  LineaOficial,
  LineaPlancha,
  RangoFechas,
  ReporteMorosos,
  ResumenMembresia,
  ResumenPlanchas,
} from "./logic";

/* ───────────────────────── Response CSV ───────────────────────── */

/** Construye una `Response` de descarga CSV con nombre de archivo. */
export function csvResponse(filename: string, csv: string): Response {
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

/* ───────────────────────── Wrappers con repo ───────────────────────── */

export async function getCuadroAsistencia(
  rango?: RangoFechas
): Promise<CuadroAsistencia> {
  const [tenidas, miembros, asistencias] = await Promise.all([
    repo.list<Tenida>("tenida"),
    repo.list<Miembro>("miembro"),
    repo.list<Asistencia>("asistencia"),
  ]);
  return buildCuadroAsistencia(tenidas, miembros, asistencias, rango);
}

export async function getEstadoTesoreria(
  periodo?: string
): Promise<EstadoTesoreria> {
  const movimientos = await repo.list<Movimiento>("movimiento");
  return buildEstadoTesoreria(movimientos, periodo);
}

export async function getMorosos(): Promise<ReporteMorosos> {
  const [obolos, miembros] = await Promise.all([
    repo.list<Obolo>("obolo"),
    repo.list<Miembro>("miembro"),
  ]);
  return buildMorosos(obolos, miembros);
}

export async function getResumenMembresia(): Promise<ResumenMembresia> {
  const miembros = await repo.list<Miembro>("miembro");
  return buildResumenMembresia(miembros);
}

export async function getResumenPlanchas(
  rango?: RangoFechas
): Promise<ResumenPlanchas> {
  const [planchas, miembros] = await Promise.all([
    repo.list<Plancha>("plancha"),
    repo.list<Miembro>("miembro"),
  ]);
  const autores = new Map(miembros.map((m) => [m.id, nombreCompleto(m)]));
  return buildResumenPlanchas(planchas, autores, rango);
}

export async function getCuadroOficiales(
  periodo?: string | null
): Promise<CuadroOficiales> {
  const [oficios, miembros] = await Promise.all([
    repo.list<Oficio>("oficio"),
    repo.list<Miembro>("miembro"),
  ]);
  return buildCuadroOficiales(oficios, miembros, periodo);
}
