/**
 * Lógica PURA del módulo Promociones (motor de elegibilidad de grado en el
 * escocismo REAA).
 *
 * Funciones sin dependencias de React, Next.js ni del repo. Reciben los datos
 * por parámetro (miembro + sus asistencias, balaustradas, oficios y la fecha de
 * su grado actual) y devuelven el `HistorialMiembro` que consume
 * `evaluarElegibilidad` de `@/lib/promocion`. `ahora` se inyecta para que el
 * cálculo de meses sea puro y testeable.
 *
 * NO importar: "@/lib/data/repo", "react", "next/*". Solo tipos del dominio.
 */
import {
  evaluarElegibilidad,
  type HistorialMiembro,
  type ResultadoElegibilidad,
} from "@/lib/promocion";
import type {
  Miembro,
  Asistencia,
  Oficio,
  Balaustrada,
  RegistroEscocismo,
} from "@/lib/types";

/** Estados de asistencia que cuentan como "asistió" para la promoción. */
const ASISTENCIA_CUENTA: ReadonlySet<string> = new Set(["presente", "justificado"]);

/**
 * Meses enteros transcurridos entre dos fechas (aritmética simple,
 * 30,4375 días/mes promedio). Devuelve 0 si la fecha es inválida o futura.
 * `ahora` inyectable para tests.
 */
export function mesesEntre(
  desde: string | null | undefined,
  ahora: Date = new Date(),
): number {
  if (!desde) return 0;
  const ini = new Date(desde);
  if (Number.isNaN(ini.getTime())) return 0;
  const ms = ahora.getTime() - ini.getTime();
  if (ms <= 0) return 0;
  return Math.floor(ms / (30.4375 * 24 * 3600 * 1000));
}

/**
 * Fecha de inicio del grado actual del miembro: la `fecha_promocion` del
 * registro de escocismo cuyo grado coincide con el grado del miembro; si no hay
 * registro escocés (miembro simbólico 3°) se usa `fecha_maestro`.
 */
export function fechaGradoActual(
  miembro: Miembro,
  registros: RegistroEscocismo[],
): string | null {
  const reg = registros.find((r) => r.grado === miembro.grado && r.fecha_promocion);
  if (reg?.fecha_promocion) return reg.fecha_promocion;
  return miembro.fecha_maestro ?? null;
}

/** ¿El miembro tiene algún oficio activo en el escocismo (con cuerpo asignado)? */
export function tieneOficialidadEscocismo(oficios: Oficio[]): boolean {
  return oficios.some((o) => o.activo && o.cuerpo_id != null);
}

/**
 * Nº de asistencias que cuentan (presente/justificado) sobre tenidas YA
 * realizadas. `idsTenidasRealizadas` es el conjunto de ids de tenidas del rito
 * del miembro que ya se celebraron.
 */
export function contarAsistencias(
  asistencias: Asistencia[],
  idsTenidasRealizadas: ReadonlySet<string>,
): number {
  return asistencias.filter(
    (a) => ASISTENCIA_CUENTA.has(a.estado) && idsTenidasRealizadas.has(a.tenida_id),
  ).length;
}

/**
 * Arma el `HistorialMiembro` de un hermano a partir de sus datos crudos.
 *
 * - `mesesEnGradoActual`: desde la `fecha_promocion` del grado actual (o
 *   `fecha_maestro` si es simbólico) hasta `ahora`.
 * - `asistenciasContadas`: nº de asistencias presente/justificado a tenidas ya
 *   realizadas.
 * - `balaustradasContadas`: nº de balaustradas/planchas del miembro.
 * - `tieneOficialidad`: tiene algún oficio activo en el escocismo.
 */
export function armarHistorial(
  miembro: Miembro,
  datos: {
    asistencias: Asistencia[];
    balaustradas: Balaustrada[];
    oficios: Oficio[];
    registros: RegistroEscocismo[];
    idsTenidasRealizadas: ReadonlySet<string>;
  },
  ahora: Date = new Date(),
): HistorialMiembro {
  const fecha = fechaGradoActual(miembro, datos.registros);
  return {
    grado: miembro.grado,
    mesesEnGradoActual: mesesEntre(fecha, ahora),
    asistenciasContadas: contarAsistencias(datos.asistencias, datos.idsTenidasRealizadas),
    balaustradasContadas: datos.balaustradas.length,
    tieneOficialidad: tieneOficialidadEscocismo(datos.oficios),
  };
}

/**
 * Conveniencia: arma el historial y evalúa la elegibilidad en un solo paso.
 */
export function evaluarMiembro(
  miembro: Miembro,
  datos: {
    asistencias: Asistencia[];
    balaustradas: Balaustrada[];
    oficios: Oficio[];
    registros: RegistroEscocismo[];
    idsTenidasRealizadas: ReadonlySet<string>;
  },
  ahora: Date = new Date(),
): ResultadoElegibilidad {
  return evaluarElegibilidad(armarHistorial(miembro, datos, ahora));
}
