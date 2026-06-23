/**
 * logic.ts — NÚCLEO PURO del módulo de Reportes.
 *
 * REGLA: este archivo NO importa repo, NI React, NI next/*. Solo tipos y
 * helpers de formato puros. Cada función recibe los datos por parámetro
 * (arrays ya leídos del repo) y devuelve valores o el string CSV. Así son
 * testeables de forma aislada y deterministas.
 *
 * `_lib.ts` (server-only) lee del repo y delega el cálculo aquí; los Route
 * Handlers usan los `*Csv(...)` para exportar exactamente lo mismo que se ve.
 */
import {
  ESTADO_MIEMBRO_LABEL,
  ESTADO_OBOLO_LABEL,
  ESTADO_PLANCHA_LABEL,
  GRADO_LABEL,
  type Asistencia,
  type EstadoMiembro,
  type Miembro,
  type Movimiento,
  type Obolo,
  type Oficio,
  type Plancha,
  type Tenida,
} from "@/lib/types";
import {
  formatFecha,
  formatPeriodo,
  gradoLabel,
  nombreCompleto,
} from "@/lib/format";

/* ════════════════════════════ CSV ════════════════════════════ */

/** Escapa un valor para CSV (comillas, comas, `;`, saltos de línea). */
export function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[";,\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Arma un CSV completo. Antepone el BOM UTF-8 para que Excel en español
 * reconozca acentos y símbolos masónicos (∴). Usa `;` como separador
 * (convención es-BO/Excel local) y CRLF como fin de línea.
 */
export function buildCsv(headers: string[], rows: unknown[][]): string {
  const sep = ";";
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(sep));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** Sello de fecha (YYYY-MM-DD) para nombrar archivos. Día opcional inyectable. */
export function hoyISO(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** Porcentaje entero seguro (0 si el total es 0). Ej: pct(3, 4) → 75. */
export function pct(parte: number, total: number): number {
  if (!total) return 0;
  return Math.round((parte / total) * 100);
}

/* ════════════════════════ Helpers de fecha ════════════════════════ */

/** Periodo "YYYY-MM" de una fecha ISO. */
export function periodoDe(fechaISO: string): string {
  return fechaISO.slice(0, 7);
}

/** Periodo por defecto: el mes con datos más reciente, o el mes actual. */
export function periodoPorDefecto(
  fechas: string[],
  hoy: Date = new Date()
): string {
  if (!fechas.length) return hoy.toISOString().slice(0, 7);
  return fechas.map(periodoDe).sort().at(-1) as string;
}

/** Valida un periodo "YYYY-MM". */
export function esPeriodoValido(p: string | null | undefined): p is string {
  return !!p && /^\d{4}-\d{2}$/.test(p);
}

/** Valida una fecha "YYYY-MM-DD". */
export function esFechaValida(f: string | null | undefined): f is string {
  return !!f && /^\d{4}-\d{2}-\d{2}$/.test(f);
}

/**
 * Rango de fechas inclusivo sobre el campo dado. `desde`/`hasta` en
 * "YYYY-MM-DD" (o ISO datetime). Cualquiera puede omitirse (null = sin tope).
 */
export interface RangoFechas {
  desde?: string | null;
  hasta?: string | null;
}

/** ¿La fecha ISO cae dentro del rango (inclusivo por día)? */
export function enRango(fechaISO: string, rango?: RangoFechas): boolean {
  if (!rango) return true;
  const dia = fechaISO.slice(0, 10);
  if (esFechaValida(rango.desde) && dia < rango.desde) return false;
  if (esFechaValida(rango.hasta) && dia > rango.hasta) return false;
  return true;
}

/* ════════════════════════ Ordenamientos ════════════════════════ */

export function porApellido(a: Miembro, b: Miembro): number {
  return nombreCompleto(a).localeCompare(nombreCompleto(b), "es");
}

export function porFechaAsc(
  a: { fecha: string },
  b: { fecha: string }
): number {
  return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
}

/* ════════════ 1. Cuadro de asistencia (matriz) ════════════ */

export interface CuadroAsistencia {
  tenidas: Tenida[];
  miembros: Miembro[];
  /** miembro_id → tenida_id → estado de asistencia (o undefined). */
  matriz: Map<string, Map<string, Asistencia["estado"]>>;
  totalPorMiembro: Map<string, number>; // presencias (presente)
  totalPorTenida: Map<string, number>; // presentes por tenida
}

const SIMBOLO_ASIS: Record<Asistencia["estado"], string> = {
  presente: "•",
  justificado: "j",
  ausente: "—",
};

export const ASIS_TEXTO: Record<Asistencia["estado"], string> = {
  presente: "Presente",
  justificado: "Justificado",
  ausente: "Ausente",
};

export function simboloAsistencia(
  estado: Asistencia["estado"] | undefined
): string {
  return estado ? SIMBOLO_ASIS[estado] : "·";
}

/** Solo HH∴ que cuentan para el cuadro (no fallecidos ni irradiados). */
export function esColumnaCuadro(m: Miembro): boolean {
  return m.estado !== "fallecido" && m.estado !== "irradiado";
}

/**
 * Construye el cuadro de asistencia PURO a partir de los arrays leídos.
 * Considera solo tenidas realizadas; si se pasa `rango`, las acota por fecha.
 */
export function buildCuadroAsistencia(
  tenidasAll: Tenida[],
  miembrosAll: Miembro[],
  asistencias: Asistencia[],
  rango?: RangoFechas
): CuadroAsistencia {
  const tenidas = tenidasAll
    .filter((t) => t.estado === "realizada" && enRango(t.fecha, rango))
    .sort(porFechaAsc);

  const miembros = miembrosAll.filter(esColumnaCuadro).sort(porApellido);

  const matriz = new Map<string, Map<string, Asistencia["estado"]>>();
  const totalPorMiembro = new Map<string, number>();
  const totalPorTenida = new Map<string, number>();

  for (const m of miembros) {
    matriz.set(m.id, new Map());
    totalPorMiembro.set(m.id, 0);
  }
  for (const t of tenidas) totalPorTenida.set(t.id, 0);

  const tenidaIds = new Set(tenidas.map((t) => t.id));

  for (const a of asistencias) {
    if (a.es_visitante || !a.miembro_id) continue;
    if (!tenidaIds.has(a.tenida_id)) continue;
    const fila = matriz.get(a.miembro_id);
    if (!fila) continue;
    fila.set(a.tenida_id, a.estado);
    if (a.estado === "presente") {
      totalPorMiembro.set(
        a.miembro_id,
        (totalPorMiembro.get(a.miembro_id) ?? 0) + 1
      );
      totalPorTenida.set(
        a.tenida_id,
        (totalPorTenida.get(a.tenida_id) ?? 0) + 1
      );
    }
  }

  return { tenidas, miembros, matriz, totalPorMiembro, totalPorTenida };
}

export function cuadroAsistenciaCsv(c: CuadroAsistencia): string {
  const headers = [
    "Hermano",
    "Grado",
    ...c.tenidas.map((t) => formatFecha(t.fecha)),
    "Presencias",
    "Tenidas",
    "% Asistencia",
  ];
  const rows = c.miembros.map((m) => {
    const fila = c.matriz.get(m.id);
    const pres = c.totalPorMiembro.get(m.id) ?? 0;
    return [
      nombreCompleto(m),
      gradoLabel(m.grado),
      ...c.tenidas.map((t) => {
        const est = fila?.get(t.id);
        return est ? ASIS_TEXTO[est] : "";
      }),
      pres,
      c.tenidas.length,
      `${pct(pres, c.tenidas.length)}%`,
    ];
  });
  return buildCsv(headers, rows);
}

/* ════════════ 2. Estado de tesorería (por categoría) ════════════ */

export interface LineaCategoria {
  categoria: string;
  ingresos: number;
  egresos: number;
  neto: number;
}

export interface EstadoTesoreria {
  periodo: string; // "2026-06"
  movimientos: Movimiento[];
  lineas: LineaCategoria[];
  totalIngresos: number;
  totalEgresos: number;
  saldo: number;
  beneficenciaIngresos: number;
  beneficenciaEgresos: number;
}

/**
 * Calcula el estado de tesorería PURO. Si `periodo` es undefined usa el
 * mes con movimientos más reciente. Filtra por mes "YYYY-MM".
 */
export function buildEstadoTesoreria(
  todos: Movimiento[],
  periodo?: string
): EstadoTesoreria {
  const per = periodo ?? periodoPorDefecto(todos.map((m) => m.fecha));
  const movimientos = todos
    .filter((m) => periodoDe(m.fecha) === per)
    .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());

  const mapa = new Map<string, LineaCategoria>();
  let totalIngresos = 0;
  let totalEgresos = 0;
  let beneficenciaIngresos = 0;
  let beneficenciaEgresos = 0;

  for (const m of movimientos) {
    const linea =
      mapa.get(m.categoria) ??
      { categoria: m.categoria, ingresos: 0, egresos: 0, neto: 0 };
    if (m.tipo === "ingreso") {
      linea.ingresos += m.monto;
      totalIngresos += m.monto;
      if (m.es_beneficencia) beneficenciaIngresos += m.monto;
    } else {
      linea.egresos += m.monto;
      totalEgresos += m.monto;
      if (m.es_beneficencia) beneficenciaEgresos += m.monto;
    }
    linea.neto = linea.ingresos - linea.egresos;
    mapa.set(m.categoria, linea);
  }

  const lineas = Array.from(mapa.values()).sort((a, b) =>
    a.categoria.localeCompare(b.categoria, "es")
  );

  return {
    periodo: per,
    movimientos,
    lineas,
    totalIngresos,
    totalEgresos,
    saldo: totalIngresos - totalEgresos,
    beneficenciaIngresos,
    beneficenciaEgresos,
  };
}

export function tesoreriaCsv(e: EstadoTesoreria): string {
  const headers = ["Categoría", "Ingresos (Bs)", "Egresos (Bs)", "Neto (Bs)"];
  const rows: unknown[][] = e.lineas.map((l) => [
    l.categoria,
    l.ingresos.toFixed(2),
    l.egresos.toFixed(2),
    l.neto.toFixed(2),
  ]);
  rows.push([
    "TOTAL",
    e.totalIngresos.toFixed(2),
    e.totalEgresos.toFixed(2),
    e.saldo.toFixed(2),
  ]);
  return buildCsv(headers, rows);
}

/* ════════════ 3. Hermanos en mora ════════════ */

export interface LineaMora {
  miembro: Miembro;
  obolos: Obolo[];
  total: number;
}

export interface ReporteMorosos {
  lineas: LineaMora[];
  totalAdeudado: number;
  hermanosEnMora: number;
}

/** ¿Un óbolo representa deuda real (mora o pendiente vencido) a la fecha? */
export function oboloEnDeuda(o: Obolo, hoy: Date = new Date()): boolean {
  if (o.estado === "mora") return true;
  if (o.estado === "pendiente" && o.fecha_vencimiento) {
    return new Date(o.fecha_vencimiento).getTime() < hoy.getTime();
  }
  return false;
}

/** Construye el reporte de morosos PURO a partir de óbolos y miembros. */
export function buildMorosos(
  obolosAll: Obolo[],
  miembrosArr: Miembro[],
  hoy: Date = new Date()
): ReporteMorosos {
  const miembros = new Map(miembrosArr.map((m) => [m.id, m]));
  const enDeuda = obolosAll.filter((o) => oboloEnDeuda(o, hoy));

  const porMiembro = new Map<string, Obolo[]>();
  for (const o of enDeuda) {
    const arr = porMiembro.get(o.miembro_id) ?? [];
    arr.push(o);
    porMiembro.set(o.miembro_id, arr);
  }

  const lineas: LineaMora[] = [];
  let totalAdeudado = 0;
  for (const [mid, obolos] of porMiembro) {
    const miembro = miembros.get(mid);
    if (!miembro) continue;
    const total = obolos.reduce((s, o) => s + o.monto, 0);
    totalAdeudado += total;
    lineas.push({ miembro, obolos, total });
  }
  lineas.sort((a, b) => b.total - a.total || porApellido(a.miembro, b.miembro));

  return { lineas, totalAdeudado, hermanosEnMora: lineas.length };
}

export function morososCsv(r: ReporteMorosos): string {
  const headers = [
    "Hermano",
    "Grado",
    "Teléfono",
    "Periodo",
    "Concepto",
    "Monto (Bs)",
    "Vencimiento",
    "Estado",
  ];
  const rows: unknown[][] = [];
  for (const l of r.lineas) {
    for (const o of l.obolos) {
      rows.push([
        nombreCompleto(l.miembro),
        gradoLabel(l.miembro.grado),
        l.miembro.telefono ?? "",
        formatPeriodo(o.periodo),
        o.concepto,
        o.monto.toFixed(2),
        o.fecha_vencimiento ? formatFecha(o.fecha_vencimiento) : "",
        ESTADO_OBOLO_LABEL[o.estado],
      ]);
    }
  }
  return buildCsv(headers, rows);
}

/* ════════════ 4. Resumen de membresía ════════════ */

export const ORDEN_ESTADO: EstadoMiembro[] = [
  "activo",
  "sueno",
  "honorario",
  "plancha_quite",
  "irradiado",
  "fallecido",
];

export interface ResumenMembresia {
  total: number;
  activos: number;
  porGrado: { grado: number; label: string; total: number }[];
  porEstado: { estado: EstadoMiembro; label: string; total: number }[];
  /** Matriz grado × estado para el cuadro cruzado. */
  cruce: Map<number, Map<EstadoMiembro, number>>;
  grados: number[];
  estados: EstadoMiembro[];
}

/** Calcula el resumen de membresía PURO a partir de los miembros. */
export function buildResumenMembresia(miembros: Miembro[]): ResumenMembresia {
  const gradosSet = new Set<number>();
  const estadosSet = new Set<EstadoMiembro>();
  const cruce = new Map<number, Map<EstadoMiembro, number>>();
  const contGrado = new Map<number, number>();
  const contEstado = new Map<EstadoMiembro, number>();
  let activos = 0;

  for (const m of miembros) {
    gradosSet.add(m.grado);
    estadosSet.add(m.estado);
    if (m.estado === "activo") activos++;

    contGrado.set(m.grado, (contGrado.get(m.grado) ?? 0) + 1);
    contEstado.set(m.estado, (contEstado.get(m.estado) ?? 0) + 1);

    const fila = cruce.get(m.grado) ?? new Map<EstadoMiembro, number>();
    fila.set(m.estado, (fila.get(m.estado) ?? 0) + 1);
    cruce.set(m.grado, fila);
  }

  const grados = Array.from(gradosSet).sort((a, b) => a - b);
  const estados = ORDEN_ESTADO.filter((e) => estadosSet.has(e));

  const porGrado = grados.map((g) => ({
    grado: g,
    label: GRADO_LABEL[g] ?? `${g}°`,
    total: contGrado.get(g) ?? 0,
  }));
  const porEstado = estados.map((e) => ({
    estado: e,
    label: ESTADO_MIEMBRO_LABEL[e],
    total: contEstado.get(e) ?? 0,
  }));

  return {
    total: miembros.length,
    activos,
    porGrado,
    porEstado,
    cruce,
    grados,
    estados,
  };
}

export function resumenMembresiaCsv(r: ResumenMembresia): string {
  const headers = [
    "Grado",
    ...r.estados.map((e) => ESTADO_MIEMBRO_LABEL[e]),
    "Total",
  ];
  const rows: unknown[][] = r.grados.map((g) => {
    const fila = r.cruce.get(g);
    const valores = r.estados.map((e) => fila?.get(e) ?? 0);
    const total = valores.reduce((s, v) => s + v, 0);
    return [GRADO_LABEL[g] ?? `${g}°`, ...valores, total];
  });
  const totalesEstado = r.estados.map((e) => {
    let s = 0;
    for (const g of r.grados) s += r.cruce.get(g)?.get(e) ?? 0;
    return s;
  });
  rows.push(["TOTAL", ...totalesEstado, r.total]);
  return buildCsv(headers, rows);
}

/* ════════════ 5. Trabajos / Planchas ════════════ */

export interface LineaPlancha {
  plancha: Plancha;
  autor: string; // nombre del H∴ autor o "—"
}

export interface ResumenPlanchas {
  lineas: LineaPlancha[];
  total: number;
  porEstado: { estado: Plancha["estado"]; label: string; total: number }[];
  porGrado: { grado: number; label: string; total: number }[];
  rango?: RangoFechas;
}

const ORDEN_PLANCHA: Plancha["estado"][] = [
  "borrador",
  "presentada",
  "aprobada",
  "archivada",
];

/** Fecha efectiva de una plancha para filtrar/ordenar (fecha o created_at). */
export function fechaPlancha(p: Plancha): string {
  return p.fecha ?? p.created_at;
}

/**
 * Construye el reporte de planchas PURO. `autores` es un mapa id→nombre
 * (resuelto fuera, desde miembros). Opcionalmente acota por rango de fecha.
 */
export function buildResumenPlanchas(
  planchasAll: Plancha[],
  autores: Map<string, string>,
  rango?: RangoFechas
): ResumenPlanchas {
  const planchas = planchasAll
    .filter((p) => enRango(fechaPlancha(p), rango))
    .sort((a, b) => fechaPlancha(b).localeCompare(fechaPlancha(a)));

  const lineas: LineaPlancha[] = planchas.map((p) => ({
    plancha: p,
    autor: (p.autor_id && autores.get(p.autor_id)) || "—",
  }));

  const contEstado = new Map<Plancha["estado"], number>();
  const contGrado = new Map<number, number>();
  for (const p of planchas) {
    contEstado.set(p.estado, (contEstado.get(p.estado) ?? 0) + 1);
    contGrado.set(p.grado, (contGrado.get(p.grado) ?? 0) + 1);
  }

  const porEstado = ORDEN_PLANCHA.filter((e) => contEstado.has(e)).map((e) => ({
    estado: e,
    label: ESTADO_PLANCHA_LABEL[e],
    total: contEstado.get(e) ?? 0,
  }));
  const porGrado = Array.from(contGrado.keys())
    .sort((a, b) => a - b)
    .map((g) => ({
      grado: g,
      label: GRADO_LABEL[g] ?? `${g}°`,
      total: contGrado.get(g) ?? 0,
    }));

  return { lineas, total: planchas.length, porEstado, porGrado, rango };
}

export function planchasCsv(r: ResumenPlanchas): string {
  const headers = [
    "Título",
    "Autor",
    "Grado",
    "Tema",
    "Estado",
    "Fecha",
    "Resumen",
  ];
  const rows: unknown[][] = r.lineas.map((l) => [
    l.plancha.titulo,
    l.autor,
    gradoLabel(l.plancha.grado),
    l.plancha.tema ?? "",
    ESTADO_PLANCHA_LABEL[l.plancha.estado],
    l.plancha.fecha ? formatFecha(l.plancha.fecha) : "",
    l.plancha.resumen ?? "",
  ]);
  return buildCsv(headers, rows);
}

/* ════════════ 6. Cuadro de oficiales ════════════ */

export interface LineaOficial {
  oficio: Oficio;
  miembro: Miembro | null;
}

export interface CuadroOficiales {
  periodo: string | null; // periodo seleccionado, o null = todos
  periodos: string[]; // periodos disponibles (desc)
  lineas: LineaOficial[];
  totalCargos: number;
  totalHermanos: number; // HH∴ distintos con cargo
}

/** Orden canónico de los cargos del cuadro lógico (los no listados van al final). */
const ORDEN_CARGO = [
  "Venerable Maestro",
  "Primer Vigilante",
  "Segundo Vigilante",
  "Orador",
  "Secretario",
  "Tesorero",
  "Hospitalario",
  "Maestro de Ceremonias",
  "Experto",
  "Guarda Templo",
  "Primer Diácono",
  "Segundo Diácono",
];

function rankCargo(cargo: string): number {
  const i = ORDEN_CARGO.indexOf(cargo);
  return i === -1 ? ORDEN_CARGO.length : i;
}

/** Periodos presentes en los oficios, ordenados descendente. */
export function periodosOficios(oficios: Oficio[]): string[] {
  return Array.from(new Set(oficios.map((o) => o.periodo))).sort((a, b) =>
    b.localeCompare(a)
  );
}

/** Periodo por defecto del cuadro de oficiales: el más reciente disponible. */
export function periodoOficialPorDefecto(oficios: Oficio[]): string | null {
  return periodosOficios(oficios)[0] ?? null;
}

/**
 * Construye el cuadro de oficiales PURO. Si `periodo` es undefined se usa el
 * más reciente; si es null explícito, se incluyen todos los periodos.
 */
export function buildCuadroOficiales(
  oficiosAll: Oficio[],
  miembrosArr: Miembro[],
  periodo?: string | null
): CuadroOficiales {
  const miembros = new Map(miembrosArr.map((m) => [m.id, m]));
  const periodos = periodosOficios(oficiosAll);

  const per =
    periodo === undefined ? periodoOficialPorDefecto(oficiosAll) : periodo;

  const filtrados = oficiosAll
    .filter((o) => (per === null ? true : o.periodo === per))
    .sort(
      (a, b) =>
        b.periodo.localeCompare(a.periodo) ||
        rankCargo(a.cargo) - rankCargo(b.cargo)
    );

  const lineas: LineaOficial[] = filtrados.map((o) => ({
    oficio: o,
    miembro: miembros.get(o.miembro_id) ?? null,
  }));

  const hermanos = new Set(filtrados.map((o) => o.miembro_id));

  return {
    periodo: per,
    periodos,
    lineas,
    totalCargos: filtrados.length,
    totalHermanos: hermanos.size,
  };
}

export function oficialesCsv(c: CuadroOficiales): string {
  const headers = [
    "Cargo",
    "Hermano",
    "Grado",
    "Periodo",
    "Desde",
    "Hasta",
    "Activo",
  ];
  const rows: unknown[][] = c.lineas.map((l) => [
    l.oficio.cargo,
    l.miembro ? nombreCompleto(l.miembro) : "—",
    l.miembro ? gradoLabel(l.miembro.grado) : "",
    l.oficio.periodo,
    l.oficio.desde ? formatFecha(l.oficio.desde) : "",
    l.oficio.hasta ? formatFecha(l.oficio.hasta) : "",
    l.oficio.activo ? "Sí" : "No",
  ]);
  return buildCsv(headers, rows);
}
