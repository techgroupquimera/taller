/**
 * LÓGICA PURA del Tablero del Taller.
 *
 * Todas las funciones de este archivo son PURAS: no tocan el repo, ni React,
 * ni next/*. Reciben datos por parámetro y devuelven valores. Así la página
 * (Server Component) solo se encarga de cargar datos y renderizar, mientras
 * que el cálculo (totales, filtros, ordenamientos, porcentajes, tendencias)
 * queda aquí — testeable de forma aislada.
 */
import type {
  Miembro,
  Tenida,
  Asistencia,
  Obolo,
  Movimiento,
  Plancha,
  Acta,
  EstadoObolo,
  Cuerpo,
  MiembroTaller,
} from "@/lib/types";
import { GRADOS_ESCOCISMO } from "@/lib/grados";
import { evaluarElegibilidad, type HistorialMiembro } from "@/lib/promocion";

// ───────────────────────────── Periodos ─────────────────────────────

/** Periodo actual del Taller (AAAA-MM) a partir de una fecha (default: ahora). */
export function periodoActual(ref: Date = new Date()): string {
  return `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;
}

/** ¿La cadena tiene forma de periodo "AAAA-MM" válido (mes 01..12)? */
export function esPeriodoValido(periodo: string | null | undefined): boolean {
  if (!periodo) return false;
  const m = /^(\d{4})-(\d{2})$/.exec(periodo);
  if (!m) return false;
  const mes = parseInt(m[2], 10);
  return mes >= 1 && mes <= 12;
}

/**
 * Normaliza un periodo recibido por searchParams: si es válido lo devuelve,
 * de lo contrario cae al periodo por defecto (actual).
 */
export function resolverPeriodo(
  raw: string | string[] | null | undefined,
  fallback: string = periodoActual()
): string {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return esPeriodoValido(v) ? (v as string) : fallback;
}

/** Periodo anterior a uno dado: "2026-01" → "2025-12". */
export function periodoAnterior(periodo: string): string {
  const [y, m] = periodo.split("-").map((n) => parseInt(n, 10));
  const d = new Date(y, (m || 1) - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Lista descendente de periodos disponibles para el selector.
 * Combina los periodos presentes en los óbolos con el periodo actual,
 * ordenados del más reciente al más antiguo, sin duplicados.
 */
export function periodosDisponibles(
  obolos: Pick<Obolo, "periodo">[],
  actual: string = periodoActual()
): string[] {
  const set = new Set<string>([actual]);
  for (const o of obolos) if (esPeriodoValido(o.periodo)) set.add(o.periodo);
  return [...set].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}

// ───────────────────────────── Membresía ─────────────────────────────

export function miembrosActivos(miembros: Miembro[]): Miembro[] {
  return miembros.filter((m) => m.estado === "activo");
}

/** Tamaño del cuadro lógico: activos + en sueños + honorarios. */
export function totalCuadro(miembros: Miembro[]): number {
  return miembros.filter(
    (m) => m.estado === "activo" || m.estado === "sueno" || m.estado === "honorario"
  ).length;
}

/** Distribución de hermanos por grado (1..3) sobre el conjunto dado. */
export function distribucionPorGrado(
  miembros: Miembro[],
  grados: number[] = [1, 2, 3]
): { grado: number; count: number }[] {
  return grados.map((g) => ({
    grado: g,
    count: miembros.filter((m) => m.grado === g).length,
  }));
}

/**
 * Grados del escocismo que se muestran en el Tablero del Supremo Consejo
 * (IV–XXXIII). Data-driven a partir de `GRADOS_ESCOCISMO` de `@/lib/grados`.
 */
export const GRADOS_TABLERO: readonly number[] = GRADOS_ESCOCISMO;

/**
 * Distribución de hermanos por los 8 cuerpos del Supremo Consejo.
 *
 * Cada miembro se imputa a un único cuerpo: el indicado por su `cuerpo_id`
 * (cache de su cuerpo principal según el grado tope). Como respaldo, si el
 * miembro no tiene `cuerpo_id` pero sí pertenencias a talleres, se usa el
 * cuerpo del primer taller en el que esté activo. El conteo respeta el orden
 * jerárquico ascendente de los cuerpos (campo `orden`).
 */
export function distribucionPorCuerpo(
  miembros: Miembro[],
  cuerpos: Cuerpo[],
  talleres: { id: string; cuerpo_id: string }[] = [],
  miembroTalleres: MiembroTaller[] = []
): { cuerpo: Cuerpo; count: number }[] {
  const cuerpoPorTaller = new Map(talleres.map((t) => [t.id, t.cuerpo_id]));
  const cuerpoIds = new Set(cuerpos.map((c) => c.id));

  function cuerpoDeMiembro(m: Miembro): string | null {
    if (m.cuerpo_id && cuerpoIds.has(m.cuerpo_id)) return m.cuerpo_id;
    const pertenencia = miembroTalleres.find(
      (mt) => mt.miembro_id === m.id && mt.activo
    );
    if (pertenencia) {
      const cid = cuerpoPorTaller.get(pertenencia.taller_id);
      if (cid && cuerpoIds.has(cid)) return cid;
    }
    return null;
  }

  const conteo = new Map<string, number>();
  for (const m of miembros) {
    const cid = cuerpoDeMiembro(m);
    if (cid) conteo.set(cid, (conteo.get(cid) ?? 0) + 1);
  }

  return [...cuerpos]
    .sort((a, b) => a.orden - b.orden)
    .map((c) => ({ cuerpo: c, count: conteo.get(c.id) ?? 0 }));
}

// ───────────────────────────── Promociones ─────────────────────────────

/**
 * Cuenta cuántos miembros activos son ELEGIBLES para su siguiente grado.
 *
 * Como en modo demo no existe aún un historial completo por hermano, se
 * arma un `HistorialMiembro` APROXIMADO con los datos disponibles:
 *  - `mesesEnGradoActual`: meses transcurridos desde `fecha_maestro` (la última
 *    fecha de promoción registrada en el modelo simbólico) hasta `ref`.
 *  - `asistenciasContadas`: tenidas a las que el hermano asistió como presente.
 *  - `balaustradasContadas`: planchas de su autoría ya presentadas/aprobadas.
 *  - `tieneOficialidad`: si tiene algún oficio activo registrado.
 *
 * Devuelve el total de elegibles y la lista de sus resultados, para enlazar a
 * /promociones. La evaluación fina (cualitativa) la hace el módulo destino.
 */
export interface PromocionPendiente {
  miembro: Miembro;
  gradoSiguiente: number;
}

export function promocionesPendientes(args: {
  miembros: Miembro[];
  asistencias: Asistencia[];
  planchas: Plancha[];
  oficiosMiembroIds: Set<string>;
  ref?: number;
}): { total: number; elegibles: PromocionPendiente[] } {
  const { miembros, asistencias, planchas, oficiosMiembroIds } = args;
  const ref = args.ref ?? Date.now();

  const presentesPorMiembro = new Map<string, number>();
  for (const a of asistencias) {
    if (!a.es_visitante && a.estado === "presente" && a.miembro_id) {
      presentesPorMiembro.set(
        a.miembro_id,
        (presentesPorMiembro.get(a.miembro_id) ?? 0) + 1
      );
    }
  }

  const balaustradasPorAutor = new Map<string, number>();
  for (const p of planchas) {
    if (p.autor_id && p.estado !== "borrador") {
      balaustradasPorAutor.set(
        p.autor_id,
        (balaustradasPorAutor.get(p.autor_id) ?? 0) + 1
      );
    }
  }

  const elegibles: PromocionPendiente[] = [];
  for (const m of miembrosActivos(miembros)) {
    const historial: HistorialMiembro = {
      grado: m.grado,
      mesesEnGradoActual: mesesDesde(m.fecha_maestro, ref),
      asistenciasContadas: presentesPorMiembro.get(m.id) ?? 0,
      balaustradasContadas: balaustradasPorAutor.get(m.id) ?? 0,
      tieneOficialidad: oficiosMiembroIds.has(m.id),
    };
    const r = evaluarElegibilidad(historial);
    if (r.elegible && r.gradoSiguiente !== null) {
      elegibles.push({ miembro: m, gradoSiguiente: r.gradoSiguiente });
    }
  }

  return { total: elegibles.length, elegibles };
}

/** Meses enteros transcurridos entre una fecha ISO y `ref` (0 si falta/futura). */
export function mesesDesde(
  desde: string | null | undefined,
  ref: number = Date.now()
): number {
  if (!desde) return 0;
  const d = new Date(desde);
  if (Number.isNaN(d.getTime())) return 0;
  const ms = ref - d.getTime();
  if (ms <= 0) return 0;
  return Math.floor(ms / (1000 * 60 * 60 * 24 * 30.4375));
}

// ───────────────────────────── Tenidas ─────────────────────────────

/** Tenidas realizadas, ordenadas de la más reciente a la más antigua. */
export function tenidasRealizadasDesc(tenidas: Tenida[]): Tenida[] {
  return tenidas
    .filter((t) => t.estado === "realizada")
    .sort((a, b) => +new Date(b.fecha) - +new Date(a.fecha));
}

/**
 * Próxima tenida programada: la programada futura más cercana a `ref`;
 * si no hay futuras, la programada más próxima en general; si no, null.
 */
export function proximaTenida(tenidas: Tenida[], ref: number = Date.now()): Tenida | null {
  const programadas = tenidas.filter((t) => t.estado === "programada");
  const futura = programadas
    .filter((t) => +new Date(t.fecha) >= ref)
    .sort((a, b) => +new Date(a.fecha) - +new Date(b.fecha))[0];
  if (futura) return futura;
  return programadas.sort((a, b) => +new Date(a.fecha) - +new Date(b.fecha))[0] ?? null;
}

/** Divide el orden del día (separado por "·") en ítems limpios. */
export function parseOrdenDelDia(ordenDelDia: string | null | undefined): string[] {
  return (ordenDelDia ?? "")
    .split("·")
    .map((s) => s.trim())
    .filter(Boolean);
}

// ───────────────────────────── Asistencia ─────────────────────────────

export interface ResumenAsistencia {
  tenida: Tenida;
  presentes: number;
  convocados: number;
  visitantes: number;
  pct: number;
}

/** Resumen de asistencia (HH∴ del cuadro, sin visitantes) de una tenida. */
export function resumenAsistencia(
  tenida: Tenida,
  asistencias: Asistencia[]
): ResumenAsistencia {
  const propias = asistencias.filter(
    (a) => a.tenida_id === tenida.id && !a.es_visitante
  );
  const presentes = propias.filter((a) => a.estado === "presente").length;
  const convocados = propias.length;
  const visitantes = asistencias.filter(
    (a) => a.tenida_id === tenida.id && a.es_visitante
  ).length;
  return {
    tenida,
    presentes,
    convocados,
    visitantes,
    pct: convocados > 0 ? Math.round((presentes / convocados) * 100) : 0,
  };
}

/**
 * Mini-tendencia de asistencia de las últimas N tenidas realizadas,
 * en orden CRONOLÓGICO ascendente (de izquierda a derecha para graficar).
 */
export function tendenciaAsistencia(
  tenidas: Tenida[],
  asistencias: Asistencia[],
  ultimas: number = 6
): ResumenAsistencia[] {
  return tenidasRealizadasDesc(tenidas)
    .slice(0, ultimas)
    .reverse()
    .map((t) => resumenAsistencia(t, asistencias));
}

// ───────────────────────────── Óbolos ─────────────────────────────

export interface ResumenObolos {
  periodo: string;
  pagados: Obolo[];
  mora: Obolo[];
  pendientes: Obolo[];
  exentos: Obolo[];
  recaudado: number;
  enMora: number;
  pctCobranza: number;
}

/** Métricas de óbolos para un periodo dado. */
export function resumenObolos(obolos: Obolo[], periodo: string): ResumenObolos {
  const delPeriodo = obolos.filter((o) => o.periodo === periodo);
  const pagados = delPeriodo.filter((o) => o.estado === "pagado");
  const mora = delPeriodo.filter((o) => o.estado === "mora");
  const pendientes = delPeriodo.filter((o) => o.estado === "pendiente");
  const exentos = delPeriodo.filter((o) => o.estado === "exento");
  const exigibles = delPeriodo.filter((o) => o.estado !== "exento");
  return {
    periodo,
    pagados,
    mora,
    pendientes,
    exentos,
    recaudado: sumarMontos(pagados),
    enMora: sumarMontos([...mora, ...pendientes]),
    pctCobranza:
      exigibles.length > 0
        ? Math.round((pagados.length / exigibles.length) * 100)
        : 0,
  };
}

/** Suma de montos de una lista de óbolos (o cualquier objeto con `monto`). */
export function sumarMontos(items: { monto: number }[]): number {
  return items.reduce((s, o) => s + o.monto, 0);
}

export interface OboloConHermano {
  obolo: Obolo;
  miembro: Miembro | undefined;
}

/**
 * Óbolos en mora + pendientes de un periodo, emparejados con su hermano,
 * ordenados (mora antes que pendiente, luego por monto descendente) y
 * recortados a `limite`.
 */
export function morosos(
  obolos: Obolo[],
  miembros: Miembro[],
  periodo: string,
  limite: number = 5
): OboloConHermano[] {
  const porId = new Map(miembros.map((m) => [m.id, m]));
  const peso = (e: EstadoObolo) => (e === "mora" ? 0 : 1);
  return obolos
    .filter((o) => o.periodo === periodo && (o.estado === "mora" || o.estado === "pendiente"))
    .map((o) => ({ obolo: o, miembro: porId.get(o.miembro_id) }))
    .sort((a, b) => {
      const d = peso(a.obolo.estado) - peso(b.obolo.estado);
      return d !== 0 ? d : b.obolo.monto - a.obolo.monto;
    })
    .slice(0, limite);
}

// ───────────────────────────── Tesorería ─────────────────────────────

export interface ResumenTesoreria {
  ingresos: number;
  egresos: number;
  saldo: number;
  saldoBeneficencia: number;
}

/** Caja general y saldo del Tronco de Beneficencia. */
export function resumenTesoreria(movimientos: Movimiento[]): ResumenTesoreria {
  const ingresos = movimientos
    .filter((m) => m.tipo === "ingreso")
    .reduce((s, m) => s + m.monto, 0);
  const egresos = movimientos
    .filter((m) => m.tipo === "egreso")
    .reduce((s, m) => s + m.monto, 0);
  const saldoBeneficencia = movimientos
    .filter((m) => m.es_beneficencia)
    .reduce((s, m) => s + (m.tipo === "ingreso" ? m.monto : -m.monto), 0);
  return { ingresos, egresos, saldo: ingresos - egresos, saldoBeneficencia };
}

// ───────────────────────────── Índice de salud ─────────────────────────────

export type SaludTone = "success" | "warning" | "danger";

export interface IndiceSalud {
  salud: number;
  tone: SaludTone;
  label: string;
  ejeMembresia: number; // 0..100
  ejeAsistencia: number; // 0..100
  ejeFinanzas: number; // 0..100
}

/**
 * Índice de salud del Taller (0–100). Combina membresía (40%),
 * asistencia (30%) y cobranza de óbolos (30%).
 */
export function indiceSalud(args: {
  activos: number;
  totalCuadro: number;
  pctAsistencia: number;
  pctCobranza: number;
}): IndiceSalud {
  const ejeMembresia = args.totalCuadro > 0 ? args.activos / args.totalCuadro : 0;
  const ejeAsistencia = args.pctAsistencia / 100;
  const ejeFinanzas = args.pctCobranza / 100;
  const salud = Math.round(
    (ejeMembresia * 0.4 + ejeAsistencia * 0.3 + ejeFinanzas * 0.3) * 100
  );
  const tone: SaludTone = salud >= 75 ? "success" : salud >= 50 ? "warning" : "danger";
  const label =
    salud >= 75
      ? "Templo en orden"
      : salud >= 50
        ? "Requiere atención"
        : "Llamado a columnas";
  return {
    salud,
    tone,
    label,
    ejeMembresia: Math.round(ejeMembresia * 100),
    ejeAsistencia: Math.round(ejeAsistencia * 100),
    ejeFinanzas: Math.round(ejeFinanzas * 100),
  };
}

// ───────────────────────────── Alertas ─────────────────────────────

export type SeveridadAlerta = "danger" | "warning" | "info";

export interface Alerta {
  id: string;
  severidad: SeveridadAlerta;
  titulo: string;
  detalle: string;
  href: string;
  cta: string;
}

/**
 * Panel de alertas accionables del Tablero. Detecta:
 *  - Óbolos en mora del periodo (severidad alta).
 *  - Óbolos pendientes del periodo (severidad media).
 *  - Planchas en borrador sin presentar (severidad media).
 *  - Tenidas realizadas sin acta, o con acta en borrador (severidad media).
 *
 * Devuelve la lista ordenada por severidad (danger → warning → info).
 */
export function construirAlertas(args: {
  obolos: Obolo[];
  planchas: Plancha[];
  tenidas: Tenida[];
  actas: Acta[];
  periodo: string;
}): Alerta[] {
  const { obolos, planchas, tenidas, actas, periodo } = args;
  const alertas: Alerta[] = [];

  const delPeriodo = obolos.filter((o) => o.periodo === periodo);
  const mora = delPeriodo.filter((o) => o.estado === "mora");
  const pendientes = delPeriodo.filter((o) => o.estado === "pendiente");

  if (mora.length > 0) {
    alertas.push({
      id: "obolos-mora",
      severidad: "danger",
      titulo: `${mora.length} ${mora.length === 1 ? "óbolo en mora" : "óbolos en mora"}`,
      detalle: `Capitaciones vencidas por ${formatoSimpleBs(sumarMontos(mora))} en el periodo seleccionado.`,
      href: "/obolos",
      cta: "Gestionar cobranza",
    });
  }

  if (pendientes.length > 0) {
    alertas.push({
      id: "obolos-pendientes",
      severidad: "warning",
      titulo: `${pendientes.length} ${pendientes.length === 1 ? "óbolo pendiente" : "óbolos pendientes"}`,
      detalle: `Capitaciones por cobrar por ${formatoSimpleBs(sumarMontos(pendientes))} antes del vencimiento.`,
      href: "/obolos",
      cta: "Ver óbolos",
    });
  }

  const borradores = planchas.filter((p) => p.estado === "borrador");
  if (borradores.length > 0) {
    alertas.push({
      id: "planchas-borrador",
      severidad: "warning",
      titulo: `${borradores.length} ${borradores.length === 1 ? "plancha en borrador" : "planchas en borrador"}`,
      detalle: "Trabajos sin presentar al Taller. Conviene agendarlos en una tenida.",
      href: "/trabajos",
      cta: "Ver trabajos",
    });
  }

  const idsConActa = new Set(actas.map((a) => a.tenida_id));
  const actaPorTenida = new Map(actas.map((a) => [a.tenida_id, a]));
  const realizadas = tenidas.filter((t) => t.estado === "realizada");
  const sinActa = realizadas.filter((t) => {
    if (!idsConActa.has(t.id)) return true;
    return actaPorTenida.get(t.id)?.estado === "borrador";
  });
  if (sinActa.length > 0) {
    alertas.push({
      id: "tenidas-sin-acta",
      severidad: "warning",
      titulo: `${sinActa.length} ${sinActa.length === 1 ? "tenida sin acta" : "tenidas sin acta"}`,
      detalle: "Sesiones realizadas cuya acta falta redactar o aún está en borrador.",
      href: "/actas",
      cta: "Redactar actas",
    });
  }

  const orden: Record<SeveridadAlerta, number> = { danger: 0, warning: 1, info: 2 };
  return alertas.sort((a, b) => orden[a.severidad] - orden[b.severidad]);
}

/**
 * Formato compacto de bolivianos para textos de alerta ("Bs 1.350").
 * Pura y sin Intl con decimales para que sea estable en tests; la UI usa
 * `formatBs` de @/lib/format para los importes destacados.
 */
export function formatoSimpleBs(monto: number): string {
  const entero = Math.round(monto);
  const s = String(Math.abs(entero)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Bs ${entero < 0 ? "-" : ""}${s}`;
}
