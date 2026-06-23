/**
 * LÓGICA PURA del módulo Perfil (vista del hermano autenticado).
 *
 * Todas las funciones aquí son PURAS: sin repo, sin React, sin next/*.
 * Reciben datos por parámetro y devuelven valores. La página las consume y
 * la etapa de tests las puede ejercitar de forma aislada.
 *
 * Tipos del dominio desde "@/lib/types"; formato NO se usa aquí (es presentación).
 */
import type {
  Miembro,
  Oficio,
  Obolo,
  Asistencia,
  Tenida,
  Plancha,
  Certificado,
  EstadoObolo,
} from "@/lib/types";

// ───────────────────────────── Antigüedad ─────────────────────────────

/** Milisegundos en un año (juliano, considerando bisiestos). */
const MS_POR_ANIO = 365.25 * 24 * 3600 * 1000;

/**
 * Años cumplidos desde la fecha de iniciación hasta `ahora`.
 * Devuelve `null` si no hay fecha o es inválida; nunca devuelve negativos.
 * @param fechaIniciacion ISO date o null.
 * @param ahora marca temporal de referencia en ms (por defecto Date.now()).
 */
export function aniosAntiguedad(
  fechaIniciacion: string | null,
  ahora: number = Date.now(),
): number | null {
  if (!fechaIniciacion) return null;
  const ini = new Date(fechaIniciacion);
  if (Number.isNaN(ini.getTime())) return null;
  const anios = Math.floor((ahora - ini.getTime()) / MS_POR_ANIO);
  return anios < 0 ? 0 : anios;
}

/**
 * Texto legible de antigüedad: "5 años", "1 año", "menos de 1 año", "—".
 */
export function antiguedadTexto(
  fechaIniciacion: string | null,
  ahora: number = Date.now(),
): string {
  const anios = aniosAntiguedad(fechaIniciacion, ahora);
  if (anios === null) return "—";
  if (anios <= 0) return "menos de 1 año";
  return `${anios} ${anios === 1 ? "año" : "años"}`;
}

/**
 * Título honorífico por tramos de antigüedad masónica.
 * Devuelve null si no hay antigüedad computable.
 *  0      → "Hermano novel"
 *  1–4    → "Hermano"
 *  5–9    → "Hermano de experiencia"
 *  10–24  → "Decano del Taller"
 *  25+    → "Patriarca de la Logia"
 */
export function tituloAntiguedad(
  fechaIniciacion: string | null,
  ahora: number = Date.now(),
): string | null {
  const anios = aniosAntiguedad(fechaIniciacion, ahora);
  if (anios === null) return null;
  if (anios >= 25) return "Patriarca de la Logia";
  if (anios >= 10) return "Decano del Taller";
  if (anios >= 5) return "Hermano de experiencia";
  if (anios >= 1) return "Hermano";
  return "Hermano novel";
}

/** Tono de insignia (UI BadgeTone) según el tramo de antigüedad. */
export type InsigniaTono = "neutral" | "info" | "success" | "gold";

export function insigniaTono(
  fechaIniciacion: string | null,
  ahora: number = Date.now(),
): InsigniaTono {
  const anios = aniosAntiguedad(fechaIniciacion, ahora);
  if (anios === null) return "neutral";
  if (anios >= 25) return "gold";
  if (anios >= 10) return "success";
  if (anios >= 5) return "info";
  return "neutral";
}

/** Insignia de antigüedad completa: años, texto y título. */
export interface Insignia {
  anios: number | null;
  texto: string;
  titulo: string | null;
  tono: InsigniaTono;
}

export function insigniaAntiguedad(
  fechaIniciacion: string | null,
  ahora: number = Date.now(),
): Insignia {
  return {
    anios: aniosAntiguedad(fechaIniciacion, ahora),
    texto: antiguedadTexto(fechaIniciacion, ahora),
    titulo: tituloAntiguedad(fechaIniciacion, ahora),
    tono: insigniaTono(fechaIniciacion, ahora),
  };
}

// ───────────────────────── Trayectoria de grados ─────────────────────────

export interface HitoGrado {
  grado: number;          // 1 | 2 | 3
  fecha: string | null;   // ISO date del grado, o null si no alcanzado/registrado
  alcanzado: boolean;     // grado actual >= grado del hito
}

/**
 * Línea de tiempo de grados (1°, 2°, 3°) para un miembro, en orden ascendente.
 * `alcanzado` se calcula contra `miembro.grado`. Puro: no formatea fechas.
 */
export function hitosGrado(
  miembro: Pick<
    Miembro,
    "grado" | "fecha_iniciacion" | "fecha_companero" | "fecha_maestro"
  >,
): HitoGrado[] {
  return [
    { grado: 1, fecha: miembro.fecha_iniciacion, alcanzado: miembro.grado >= 1 },
    { grado: 2, fecha: miembro.fecha_companero, alcanzado: miembro.grado >= 2 },
    { grado: 3, fecha: miembro.fecha_maestro, alcanzado: miembro.grado >= 3 },
  ];
}

// ───────────────────────────── Oficios ─────────────────────────────

/** El oficio vigente (activo) del hermano, o null. */
export function oficioVigente(oficios: Oficio[]): Oficio | null {
  return oficios.find((o) => o.activo) ?? null;
}

/**
 * Oficios ordenados: primero el vigente, luego por periodo descendente.
 * No muta el arreglo recibido.
 */
export function ordenarOficios(oficios: Oficio[]): Oficio[] {
  return [...oficios].sort(
    (a, b) =>
      (b.activo ? 1 : 0) - (a.activo ? 1 : 0) || b.periodo.localeCompare(a.periodo),
  );
}

// ───────────────────────────── Óbolos ─────────────────────────────

/** Estados que cuentan como deuda. */
const ESTADOS_DEUDA: EstadoObolo[] = ["pendiente", "mora"];

/** Óbolos ordenados por periodo descendente (más reciente primero). No muta. */
export function ordenarObolos(obolos: Obolo[]): Obolo[] {
  return [...obolos].sort((a, b) => b.periodo.localeCompare(a.periodo));
}

/** Suma de óbolos adeudados (pendiente + mora). */
export function totalAdeudado(obolos: Obolo[]): number {
  return obolos
    .filter((o) => ESTADOS_DEUDA.includes(o.estado))
    .reduce((acc, o) => acc + o.monto, 0);
}

/** Resumen del estado de óbolos del hermano. */
export interface ResumenObolos {
  total: number;          // cantidad de óbolos
  pagados: number;
  pendientes: number;
  enMora: number;
  exentos: number;
  totalAdeudado: number;  // Bs sumados de pendiente + mora
  totalPagado: number;    // Bs sumados de los pagados
  alDia: boolean;         // sin deuda
}

export function resumenObolos(obolos: Obolo[]): ResumenObolos {
  let pagados = 0;
  let pendientes = 0;
  let enMora = 0;
  let exentos = 0;
  let adeudado = 0;
  let totalPagado = 0;

  for (const o of obolos) {
    switch (o.estado) {
      case "pagado":
        pagados += 1;
        totalPagado += o.monto;
        break;
      case "pendiente":
        pendientes += 1;
        adeudado += o.monto;
        break;
      case "mora":
        enMora += 1;
        adeudado += o.monto;
        break;
      case "exento":
        exentos += 1;
        break;
    }
  }

  return {
    total: obolos.length,
    pagados,
    pendientes,
    enMora,
    exentos,
    totalAdeudado: adeudado,
    totalPagado,
    alDia: adeudado === 0,
  };
}

// ───────────────────────────── Asistencia ─────────────────────────────

export interface ResumenAsistencia {
  realizadas: number;   // tenidas realizadas con registro del hermano
  presentes: number;    // presente + justificado cuentan como asistencia
  porcentaje: number | null; // null si no hay tenidas realizadas con registro
}

/**
 * Calcula el % de asistencia del hermano sobre las tenidas REALIZADAS.
 * "presente" y "justificado" cuentan como asistencia; "ausente" no.
 * Devuelve porcentaje entero redondeado, o null si no hay base.
 */
export function resumenAsistencia(
  asistencias: Asistencia[],
  tenidas: Tenida[],
): ResumenAsistencia {
  const realizadasIds = new Set(
    tenidas.filter((t) => t.estado === "realizada").map((t) => t.id),
  );
  const propias = asistencias.filter((a) => realizadasIds.has(a.tenida_id));
  const presentes = propias.filter(
    (a) => a.estado === "presente" || a.estado === "justificado",
  ).length;
  const porcentaje =
    propias.length > 0 ? Math.round((presentes / propias.length) * 100) : null;
  return { realizadas: propias.length, presentes, porcentaje };
}

// ───────────────────────── Planchas / Certificados ─────────────────────────

/**
 * Planchas ordenadas por fecha descendente (usa `fecha` o, en su defecto,
 * `created_at`). No muta el arreglo recibido.
 */
export function ordenarPlanchas(planchas: Plancha[]): Plancha[] {
  return [...planchas].sort((a, b) =>
    (b.fecha ?? b.created_at).localeCompare(a.fecha ?? a.created_at),
  );
}

/** Certificados ordenados por fecha de emisión descendente. No muta. */
export function ordenarCertificados(certificados: Certificado[]): Certificado[] {
  return [...certificados].sort((a, b) => b.emitido.localeCompare(a.emitido));
}
