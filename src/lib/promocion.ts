/**
 * Motor de elegibilidad para promoción de grado en el escocismo (REAA).
 *
 * Las reglas provienen del doc "Información de Implementación" del Supremo
 * Consejo de Santa Cruz (hoja REQUISITOS DE PROMOCION). La tabla original es una
 * matriz comprimida; aquí se captura el TEXTO fiel de cada requisito y se
 * chequean automáticamente sólo las partes inequívocas (grado previo,
 * antigüedad en años, nº de asistencias, nº de balaustradas, oficialidad).
 * Las condiciones cualitativas (conocimientos, dignidades específicas) se
 * muestran como recordatorio para verificación humana.
 *
 * Funciones PURAS — sin server-only, testeables.
 */

/** Secuencia de grados que se confieren en el escocismo (tras el 3° simbólico). */
export const SECUENCIA_ESCOCISMO = [3, 4, 9, 14, 18, 24, 28, 30, 31, 32, 33] as const;

export interface RequisitoGrado {
  gradoDestino: number;
  gradoPrevio: number;             // grado que se debe ostentar antes
  antiguedadMinMeses?: number;     // antigüedad mínima en el grado actual
  asistenciasMinimas?: number;     // tenidas asistidas acumuladas exigidas
  balaustradasMinimas?: number;    // planchas/balaustradas leídas
  requiereOficialidad?: boolean;   // haber ejercido oficialidad
  descripcion: string;             // texto fiel del doc (siempre se muestra)
}

/**
 * Reglas por grado destino. Los números provienen de la matriz del doc; donde
 * la matriz era ambigua se deja sólo en `descripcion` (no se autocalifica).
 */
export const REQUISITOS: RequisitoGrado[] = [
  {
    gradoDestino: 4, gradoPrevio: 3, antiguedadMinMeses: 12,
    descripcion:
      "1 año de Maestro Masón (3°), asistencia mínima del 25% al grado en el último año, y ser Maestro del Simbolismo.",
  },
  {
    gradoDestino: 9, gradoPrevio: 4, asistenciasMinimas: 12, requiereOficialidad: true,
    descripcion: "12 asistencias en el grado IV y oficialidad en grado IV.",
  },
  {
    gradoDestino: 14, gradoPrevio: 9, asistenciasMinimas: 12, balaustradasMinimas: 6,
    requiereOficialidad: true,
    descripcion: "6 balaustradas, 12 asistencias en el grado IX y oficialidad en grado IX.",
  },
  {
    gradoDestino: 18, gradoPrevio: 14, asistenciasMinimas: 14, requiereOficialidad: true,
    descripcion:
      "Asistencias en IV/IX/XIV (7+7+14), oficialidad en la Logia de Perfección o 18 tenidas en grado XIV, y oficialidad en las 7 primeras luces del simbolismo.",
  },
  {
    gradoDestino: 24, gradoPrevio: 18, antiguedadMinMeses: 84, asistenciasMinimas: 14,
    requiereOficialidad: true,
    descripcion:
      "7 años desde el grado XIV, 14 asistencias, oficialidad en el Capítulo Rosacruz o 18 tenidas en grado XVIII.",
  },
  {
    gradoDestino: 28, gradoPrevio: 24, antiguedadMinMeses: 84, asistenciasMinimas: 16,
    descripcion: "7 años desde el grado XIV y asistencias en XVIII/XXIV (6+10) sobre grado XXIV.",
  },
  {
    gradoDestino: 30, gradoPrevio: 28, antiguedadMinMeses: 84, asistenciasMinimas: 17,
    requiereOficialidad: true,
    descripcion:
      "7 años desde el grado XVIII, asistencias (7+10), haber sido Maestro de Ceremonia o Experto y Secretario o Tesorero de un Cuerpo, y Past Master / Respetable Maestro en el simbolismo.",
  },
  {
    gradoDestino: 31, gradoPrevio: 30, asistenciasMinimas: 28, requiereOficialidad: true,
    descripcion: "Asistencias (7+7+14) y oficialidad en grado XXX.",
  },
  {
    gradoDestino: 32, gradoPrevio: 31, antiguedadMinMeses: 84, asistenciasMinimas: 21,
    requiereOficialidad: true,
    descripcion:
      "7 años desde el grado XXVIII, asistencias (7+14) y oficialidad en el Soberano Tribunal grado XXXI.",
  },
  {
    gradoDestino: 33, gradoPrevio: 32, antiguedadMinMeses: 84, balaustradasMinimas: 20,
    requiereOficialidad: true,
    descripcion:
      "33° Honorario: 7 años desde el grado XXXI, 20 balaustradas, conocimientos de principios/doctrina/filosofía REAA y haber presidido un Cuerpo Subordinado. " +
      "33° Efectivo: 10 años desde el XXXII, 3 años de Miembro Honorario y 2 años ejerciendo de Inspector Litúrgico.",
  },
];

export interface HistorialMiembro {
  grado: number;
  mesesEnGradoActual: number;
  asistenciasContadas: number;
  balaustradasContadas: number;
  tieneOficialidad: boolean;
}

export interface ChequeoRequisito {
  label: string;
  requerido: string;
  actual: string;
  ok: boolean;
}

export interface ResultadoElegibilidad {
  gradoActual: number;
  gradoSiguiente: number | null;
  elegible: boolean;
  descripcion: string;
  chequeos: ChequeoRequisito[];
  faltantes: string[];
}

/** Grado escocés inmediatamente superior al actual (o null si ya es 33°). */
export function gradoSiguiente(grado: number): number | null {
  const idx = SECUENCIA_ESCOCISMO.indexOf(grado as (typeof SECUENCIA_ESCOCISMO)[number]);
  if (idx === -1) {
    // grado intermedio: buscar el siguiente mayor de la secuencia
    const mayor = SECUENCIA_ESCOCISMO.find((g) => g > grado);
    return mayor ?? null;
  }
  return SECUENCIA_ESCOCISMO[idx + 1] ?? null;
}

/** Evalúa si un miembro cumple los requisitos para su siguiente grado. */
export function evaluarElegibilidad(h: HistorialMiembro): ResultadoElegibilidad {
  const sig = gradoSiguiente(h.grado);
  if (sig === null) {
    return {
      gradoActual: h.grado, gradoSiguiente: null, elegible: false,
      descripcion: "Grado máximo alcanzado.", chequeos: [], faltantes: [],
    };
  }
  const regla = REQUISITOS.find((r) => r.gradoDestino === sig);
  if (!regla) {
    return {
      gradoActual: h.grado, gradoSiguiente: sig, elegible: false,
      descripcion: "Requisitos por definir.", chequeos: [],
      faltantes: ["Requisitos por definir — solicitar al Supremo Consejo."],
    };
  }

  const chequeos: ChequeoRequisito[] = [];
  const faltantes: string[] = [];

  // Grado previo
  const okPrevio = h.grado >= regla.gradoPrevio;
  chequeos.push({
    label: "Grado previo",
    requerido: `≥ ${regla.gradoPrevio}°`,
    actual: `${h.grado}°`,
    ok: okPrevio,
  });
  if (!okPrevio) faltantes.push(`Debe ostentar el grado ${regla.gradoPrevio}°.`);

  if (regla.antiguedadMinMeses != null) {
    const ok = h.mesesEnGradoActual >= regla.antiguedadMinMeses;
    const aniosReq = Math.round(regla.antiguedadMinMeses / 12);
    chequeos.push({
      label: "Antigüedad en el grado",
      requerido: regla.antiguedadMinMeses >= 12 ? `${aniosReq} año(s)` : `${regla.antiguedadMinMeses} meses`,
      actual: `${Math.floor(h.mesesEnGradoActual / 12)}a ${h.mesesEnGradoActual % 12}m`,
      ok,
    });
    if (!ok) faltantes.push("No cumple la antigüedad mínima en el grado.");
  }

  if (regla.asistenciasMinimas != null) {
    const ok = h.asistenciasContadas >= regla.asistenciasMinimas;
    chequeos.push({
      label: "Asistencias",
      requerido: `${regla.asistenciasMinimas}`,
      actual: `${h.asistenciasContadas}`,
      ok,
    });
    if (!ok) {
      faltantes.push(`Faltan ${regla.asistenciasMinimas - h.asistenciasContadas} asistencias.`);
    }
  }

  if (regla.balaustradasMinimas != null) {
    const ok = h.balaustradasContadas >= regla.balaustradasMinimas;
    chequeos.push({
      label: "Balaustradas leídas",
      requerido: `${regla.balaustradasMinimas}`,
      actual: `${h.balaustradasContadas}`,
      ok,
    });
    if (!ok) {
      faltantes.push(`Faltan ${regla.balaustradasMinimas - h.balaustradasContadas} balaustradas.`);
    }
  }

  if (regla.requiereOficialidad) {
    chequeos.push({
      label: "Oficialidad ejercida",
      requerido: "Sí",
      actual: h.tieneOficialidad ? "Sí" : "No",
      ok: h.tieneOficialidad,
    });
    if (!h.tieneOficialidad) faltantes.push("Requiere haber ejercido oficialidad.");
  }

  return {
    gradoActual: h.grado,
    gradoSiguiente: sig,
    elegible: faltantes.length === 0,
    descripcion: regla.descripcion,
    chequeos,
    faltantes,
  };
}
