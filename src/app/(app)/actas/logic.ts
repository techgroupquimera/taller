/**
 * Lógica PURA del módulo Actas.
 *
 * Funciones sin dependencias de React, Next ni el repo: reciben datos por
 * parámetro y devuelven valores. Así se pueden testear en aislamiento y
 * reusar tanto desde la página (Server Component) como desde el editor
 * (Client Component).
 *
 * Cubre: cálculo de totales, ordenamientos, filtros, armado de opciones,
 * conteo de palabras y render de la plantilla de acta pre-rellenada.
 */
import {
  TIPO_TENIDA_LABEL,
  GRADO_LABEL,
  GRADO_ABREV,
  ESTADO_ACTA_LABEL,
  type Acta,
  type Tenida,
  type EstadoActa,
} from "@/lib/types";

// ───────────────────────────── Etiquetas seguras ─────────────────────────────

/** Etiqueta de grado tolerante a grados fuera del mapa (4..33). */
export function gradoNombre(grado: number): string {
  return GRADO_LABEL[grado] ?? `${grado}°`;
}

/** Abreviatura de grado tolerante a grados fuera del mapa. */
export function gradoAbrevSeguro(grado: number): string {
  return GRADO_ABREV[grado] ?? `${grado}°`;
}

/**
 * Grado efectivo de un acta para el control de acceso por grado: usa el grado
 * desnormalizado del acta y, si no estuviera, el de su tenida. 0 si no hay dato.
 */
export function gradoDeActa(
  acta: Pick<Acta, "grado">,
  tenida?: Pick<Tenida, "grado">
): number {
  return acta.grado ?? tenida?.grado ?? 0;
}

/** Etiqueta del tipo de tenida tolerante a valores desconocidos. */
export function tipoTenidaNombre(tipo: Tenida["tipo"]): string {
  return TIPO_TENIDA_LABEL[tipo] ?? tipo;
}

// ───────────────────────────── Totales / estadística ─────────────────────────

export interface EstadisticasActas {
  total: number;
  borradores: number;
  enRevision: number;
  aprobadas: number;
  pendientes: number; // todo lo que no está aprobado
  /** Tenidas realizadas que aún no tienen acta levantada. */
  sinActa: number;
  /** Porcentaje 0..100 de actas aprobadas sobre el total. */
  porcentajeAprobadas: number;
}

/**
 * Calcula las estadísticas del tablero de actas.
 * @param actas listado de actas
 * @param tenidas listado de tenidas (para detectar realizadas sin acta)
 */
export function calcularEstadisticasActas(
  actas: Acta[],
  tenidas: Tenida[]
): EstadisticasActas {
  const total = actas.length;
  const aprobadas = actas.filter((a) => a.estado === "aprobada").length;
  const borradores = actas.filter((a) => a.estado === "borrador").length;
  const enRevision = actas.filter((a) => a.estado === "revision").length;
  const pendientes = total - aprobadas;

  const conActa = new Set(actas.map((a) => a.tenida_id));
  const sinActa = tenidas.filter(
    (t) => t.estado === "realizada" && !conActa.has(t.id)
  ).length;

  const porcentajeAprobadas = total === 0 ? 0 : Math.round((aprobadas / total) * 100);

  return {
    total,
    borradores,
    enRevision,
    aprobadas,
    pendientes,
    sinActa,
    porcentajeAprobadas,
  };
}

// ───────────────────────────── Ordenamientos / filtros ───────────────────────

/**
 * Ordena las actas por la fecha de su tenida, descendente (más reciente
 * primero). No muta el arreglo de entrada.
 * @param actas listado de actas
 * @param tenidas listado de tenidas para resolver la fecha
 */
export function ordenarActasPorFechaTenida(
  actas: Acta[],
  tenidas: Tenida[]
): Acta[] {
  const fechaPorTenida = new Map(tenidas.map((t) => [t.id, t.fecha]));
  return [...actas].sort((a, b) => {
    const fa = fechaPorTenida.get(a.tenida_id) ?? "";
    const fb = fechaPorTenida.get(b.tenida_id) ?? "";
    return fb.localeCompare(fa);
  });
}

/**
 * Filtra las tenidas que todavía no tienen acta y las ordena priorizando
 * las realizadas y luego por fecha descendente. No muta la entrada.
 * @param tenidas listado de tenidas
 * @param actas listado de actas (para saber cuáles ya tienen acta)
 */
export function tenidasSinActa(tenidas: Tenida[], actas: Acta[]): Tenida[] {
  const conActa = new Set(actas.map((a) => a.tenida_id));
  return tenidas
    .filter((t) => !conActa.has(t.id))
    .sort((a, b) => {
      if (a.estado !== b.estado) return a.estado === "realizada" ? -1 : 1;
      return b.fecha.localeCompare(a.fecha);
    });
}

// ───────────────────────────── Conteo de palabras ────────────────────────────

export interface ConteoTexto {
  palabras: number;
  caracteres: number;
  /** Caracteres sin contar espacios. */
  caracteresSinEspacios: number;
  parrafos: number;
}

/**
 * Cuenta palabras, caracteres y párrafos de un texto. Robusto ante null,
 * espacios múltiples y saltos de línea.
 * @param texto contenido del acta (o cualquier texto)
 */
export function contarTexto(texto: string | null | undefined): ConteoTexto {
  const t = (texto ?? "").trim();
  const palabras = t === "" ? 0 : t.split(/\s+/).filter(Boolean).length;
  const caracteres = (texto ?? "").length;
  const caracteresSinEspacios = (texto ?? "").replace(/\s/g, "").length;
  const parrafos =
    t === ""
      ? 0
      : t
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean).length;
  return { palabras, caracteres, caracteresSinEspacios, parrafos };
}

// ───────────────────────────── Opciones de tenida ────────────────────────────

export interface OpcionTenidaPura {
  id: string;
  etiqueta: string;
}

/**
 * Arma las etiquetas legibles para el selector de "Nueva acta".
 * @param tenidas tenidas disponibles (ya filtradas sin acta)
 * @param formatFechaHora función de formato inyectada (evita acoplar a Next/format)
 */
export function construirOpcionesTenida(
  tenidas: Tenida[],
  formatFechaHora: (iso: string) => string
): OpcionTenidaPura[] {
  return tenidas.map((t) => ({
    id: t.id,
    etiqueta:
      `${tipoTenidaNombre(t.tipo)} · ${gradoAbrevSeguro(t.grado)} · ${formatFechaHora(t.fecha)}` +
      (t.estado === "programada" ? " (programada)" : ""),
  }));
}

// ───────────────────────────── Flujo de estados ──────────────────────────────

/** Orden canónico del flujo borrador → revisión → aprobada. */
export const FLUJO_ESTADOS_ACTA: readonly EstadoActa[] = [
  "borrador",
  "revision",
  "aprobada",
] as const;

/**
 * Próximo estado en el flujo borrador→revisión→aprobada, o null si ya está
 * en el último estado. Útil para botones de "avanzar".
 */
export function siguienteEstadoActa(estado: EstadoActa): EstadoActa | null {
  const i = FLUJO_ESTADOS_ACTA.indexOf(estado);
  if (i === -1 || i === FLUJO_ESTADOS_ACTA.length - 1) return null;
  return FLUJO_ESTADOS_ACTA[i + 1];
}

/** Etiqueta de la acción para avanzar al siguiente estado (o null si no hay). */
export function etiquetaAvanzarEstado(estado: EstadoActa): string | null {
  const sig = siguienteEstadoActa(estado);
  if (!sig) return null;
  const acciones: Record<EstadoActa, string> = {
    borrador: "Enviar a revisión",
    revision: "Aprobar acta",
    aprobada: "Aprobada",
  };
  return acciones[estado];
}

/** ¿Es válido pasar de `desde` a `hacia`? Solo avanza o retrocede un paso. */
export function transicionValida(desde: EstadoActa, hacia: EstadoActa): boolean {
  const a = FLUJO_ESTADOS_ACTA.indexOf(desde);
  const b = FLUJO_ESTADOS_ACTA.indexOf(hacia);
  if (a === -1 || b === -1) return false;
  return Math.abs(a - b) <= 1;
}

// ───────────────────────────── Plantilla de acta ─────────────────────────────

export interface DatosPlantillaActa {
  tenida: Tenida;
  /** Nombre de la logia (p.ej. "Luz del Oriente"). */
  logiaNombre?: string | null;
  /** Número de la logia. */
  logiaNumero?: number | null;
  /** Oriente (p.ej. "Santa Cruz de la Sierra"). */
  oriente?: string | null;
  /** Nombre del Venerable Maestro, si se conoce. */
  venerable?: string | null;
  /** Nombre del Secretario, si se conoce. */
  secretario?: string | null;
}

/** Fecha larga es-BO con día de la semana. Pura: no depende de @/lib/format. */
export function fechaLargaActa(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Hora HH:MM es-BO. Pura. */
export function horaActa(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "20:00";
  return d.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Render de la PLANTILLA de acta pre-rellenada: encabezado (logia / fecha /
 * grado), apertura, desarrollo y cierre, con marcadores [ ... ] para que el
 * Secretario complete. Texto plano (sin markdown), tono masónico sobrio.
 *
 * Es determinista y pura: mismo input → mismo output.
 */
export function renderPlantillaActa(datos: DatosPlantillaActa): string {
  const { tenida } = datos;
  const logiaNombre = datos.logiaNombre?.trim() || "Luz del Oriente";
  const logiaNumero = datos.logiaNumero ?? 7;
  const oriente = datos.oriente?.trim() || "Santa Cruz de la Sierra";
  const venerable = datos.venerable?.trim() || "[Nombre del V∴M∴]";
  const secretario = datos.secretario?.trim() || "[Nombre del Secretario]";

  const tipo = tipoTenidaNombre(tenida.tipo);
  const grado = gradoNombre(tenida.grado);
  const lugar = tenida.lugar?.trim() || "Templo de la Resp∴ Log∴";
  const hora = horaActa(tenida.fecha);
  const fecha = fechaLargaActa(tenida.fecha);
  const ordenDelDia =
    tenida.orden_del_dia?.trim() || "[Detallar el orden del día tratado]";

  const enc = [
    `RESP∴ LOG∴ "${logiaNombre.toUpperCase()}" N° ${logiaNumero}`,
    `OR∴ DE ${oriente.toUpperCase()}`,
    `ACTA DE TENIDA ${tipo.toUpperCase()} — GRADO DE ${grado.toUpperCase()} (${tenida.grado}°)`,
    `Fecha: ${fecha}  ·  Hora de apertura: ${hora}  ·  Lugar: ${lugar}`,
    `Preside: V∴M∴ ${venerable}   ·   Levanta el acta: ${secretario}`,
  ].join("\n");

  const apertura =
    `I. APERTURA DE LOS TRABAJOS\n` +
    `En el Or∴ de ${oriente}, siendo las ${hora} horas del ${fecha}, el V∴M∴ ${venerable} ` +
    `ordenó cubrir el Templo y, comprobado el número reglamentario de QQ∴HH∴, declaró abiertos los ` +
    `trabajos de esta tenida ${tipo.toLowerCase()} en el grado de ${grado.toLowerCase()}, a la gloria del ` +
    `Gran Arquitecto del Universo. Verificada la presencia de las Luces y Dignidades, se constató el ` +
    `quórum reglamentario. [Indicar visitas de QQ∴HH∴ de otros Talleres si las hubo.]`;

  const actaAnterior =
    `II. LECTURA Y APROBACIÓN DEL ACTA ANTERIOR\n` +
    `El Q∴H∴ Secretario dio lectura al acta de la tenida anterior, la cual fue ` +
    `[aprobada por unanimidad / aprobada con las observaciones siguientes: ...].`;

  const desarrollo =
    `III. DESARROLLO Y ORDEN DEL DÍA\n` +
    `Conforme al orden del día —${ordenDelDia}—, se desarrollaron los trabajos con la solemnidad ` +
    `acostumbrada. [Resumir las intervenciones de los QQ∴HH∴, planchas leídas, acuerdos tomados y ` +
    `votaciones, en el orden en que ocurrieron.]`;

  const beneficencia =
    `IV. TRONCO DE BENEFICENCIA\n` +
    `El Q∴H∴ Hosp∴ hizo circular el Tronco de la Viuda, recolectándose la suma de Bs [monto], ` +
    `destinada a [obra de caridad / fondo de beneficencia del Taller].`;

  const cierre =
    `V. CIERRE DE LOS TRABAJOS\n` +
    `Circulado el saco de proposiciones [sin novedad / con las siguientes: ...] y no habiendo más ` +
    `asuntos que tratar, el V∴M∴ cerró los trabajos en la debida forma siendo las [hora de cierre] horas, ` +
    `invitando a los QQ∴HH∴ a perseverar en la senda de la Virtud. Se levantó la presente acta en ${lugar}.`;

  const firmas =
    `T∴A∴F∴\n\n` +
    `V∴M∴ ${venerable}                              Secretario ${secretario}`;

  return [
    enc,
    "",
    apertura,
    "",
    actaAnterior,
    "",
    desarrollo,
    "",
    beneficencia,
    "",
    cierre,
    "",
    firmas,
  ].join("\n");
}

/** Texto de resumen del estado para mostrar junto al editor. */
export function descripcionEstadoActa(estado: EstadoActa): string {
  const desc: Record<EstadoActa, string> = {
    borrador: "Acta en redacción. Aún no enviada a revisión del Taller.",
    revision: "Acta en revisión por las Luces antes de su aprobación.",
    aprobada: "Acta aprobada por la Resp∴ Log∴; queda asentada en el Taller.",
  };
  return `${ESTADO_ACTA_LABEL[estado]}: ${desc[estado]}`;
}
