/**
 * Lógica PURA del módulo Cuadro lógico.
 *
 * Funciones sin dependencias de React, Next.js ni del repo. Reciben los datos
 * por parámetro y devuelven valores. Así pueden testearse de forma aislada y
 * reutilizarse desde la página (Server Component) y el route handler de CSV.
 *
 * NO importar: "@/lib/data/repo", "react", "next/*". Solo tipos del dominio.
 */
import {
  ESTADO_MIEMBRO_LABEL,
  GRADO_LABEL,
  type Miembro,
  type EstadoMiembro,
  type Cuerpo,
} from "@/lib/types";

// ───────────────────────────── Tipos auxiliares ─────────────────────────────

/** Columnas por las que se puede ordenar el cuadro. */
export type ColumnaOrden = "nombre" | "grado" | "estado" | "antiguedad" | "oficio";

/** Dirección del ordenamiento. */
export type DireccionOrden = "asc" | "desc";

/** Criterios de filtrado/ordenamiento del cuadro, derivados de searchParams. */
export interface CriteriosCuadro {
  q?: string | null;
  grado?: number | null;
  estado?: EstadoMiembro | null;
  /** Cuerpo del escocismo (id) por el que filtrar. null = todos. */
  cuerpoId?: string | null;
  orden?: ColumnaOrden;
  dir?: DireccionOrden;
}

/**
 * Grado mínimo y máximo válidos del escocismo (IV–XXXIII en numeración real,
 * pero el campo `grado` del miembro guarda 1..33: simbolismo 1-3, escocismo 4-33).
 * El filtro de grado del cuadro acepta cualquier grado de 1 a 33.
 */
export const GRADO_MIN = 1;
export const GRADO_MAX = 33;

/** ¿El texto es un grado válido (entero de 1 a 33) para el filtro del cuadro? */
export function esGradoValido(valor: string | null | undefined): boolean {
  if (valor == null) return false;
  if (!/^\d{1,2}$/.test(valor)) return false;
  const n = Number(valor);
  return Number.isInteger(n) && n >= GRADO_MIN && n <= GRADO_MAX;
}

/** Parsea un grado del filtro; devuelve null si no es válido. */
export function parseGradoFiltro(valor: string | null | undefined): number | null {
  return esGradoValido(valor) ? Number(valor) : null;
}

/** Estados válidos de un hermano (mismo orden que el enum del dominio). */
export const ESTADOS_MIEMBRO: readonly EstadoMiembro[] = [
  "activo",
  "sueno",
  "plancha_quite",
  "irradiado",
  "honorario",
  "fallecido",
] as const;

// ───────────────────────────── Normalización ─────────────────────────────

/** Quita tildes y pasa a minúsculas para comparaciones de búsqueda tolerantes. */
export function normalizarTexto(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Antigüedad en años enteros desde la iniciación.
 * Devuelve null si no hay fecha válida. `ahora` inyectable para tests.
 */
export function antiguedadAnios(
  fechaIniciacion: string | null | undefined,
  ahora: Date = new Date(),
): number | null {
  if (!fechaIniciacion) return null;
  const ini = new Date(fechaIniciacion);
  if (Number.isNaN(ini.getTime())) return null;
  const anios = Math.floor(
    (ahora.getTime() - ini.getTime()) / (365.25 * 24 * 3600 * 1000),
  );
  return anios < 0 ? 0 : anios;
}

/** Etiqueta legible de antigüedad: null → "—", 0 → "menos de 1 año", N → "N años". */
export function antiguedadLabel(
  fechaIniciacion: string | null | undefined,
  ahora: Date = new Date(),
): string {
  const anios = antiguedadAnios(fechaIniciacion, ahora);
  if (anios === null) return "—";
  if (anios <= 0) return "menos de 1 año";
  return `${anios} ${anios === 1 ? "año" : "años"}`;
}

// ───────────────────────────── Búsqueda y filtros ─────────────────────────────

/**
 * ¿El hermano coincide con el texto de búsqueda? Busca en nombres, apellidos,
 * nombre completo, profesión y matrícula, tolerante a tildes y mayúsculas.
 */
export function coincideBusqueda(m: Miembro, q: string | null | undefined): boolean {
  const term = normalizarTexto((q ?? "").toString());
  if (!term) return true;
  const campos = [
    m.nombres,
    m.apellidos,
    `${m.nombres} ${m.apellidos}`,
    m.profesion ?? "",
    m.matricula ?? "",
  ];
  return campos.some((c) => normalizarTexto(c).includes(term));
}

/**
 * Aplica filtros combinados (búsqueda + grado + estado). No ordena ni muta el
 * arreglo original.
 */
export function filtrarMiembros(
  miembros: Miembro[],
  criterios: Pick<CriteriosCuadro, "q" | "grado" | "estado" | "cuerpoId">,
): Miembro[] {
  const { q, grado, estado, cuerpoId } = criterios;
  return miembros.filter(
    (m) =>
      coincideBusqueda(m, q) &&
      (grado != null ? m.grado === grado : true) &&
      (estado ? m.estado === estado : true) &&
      (cuerpoId ? m.cuerpo_id === cuerpoId : true),
  );
}

// ───────────────────────────── Ordenamiento ─────────────────────────────

/**
 * Ordena una COPIA de los miembros por la columna indicada.
 * `oficioPorMiembro` (id → cargo) es opcional, necesario solo para orden por oficio.
 * El ordenamiento por antigüedad usa fecha_iniciacion (más antiguo = más años).
 */
export function ordenarMiembros(
  miembros: Miembro[],
  orden: ColumnaOrden = "grado",
  dir: DireccionOrden = "desc",
  oficioPorMiembro?: Map<string, string>,
): Miembro[] {
  const factor = dir === "asc" ? 1 : -1;
  const apellidoCmp = (a: Miembro, b: Miembro) =>
    normalizarTexto(`${a.apellidos} ${a.nombres}`).localeCompare(
      normalizarTexto(`${b.apellidos} ${b.nombres}`),
      "es",
    );

  const copia = [...miembros];
  copia.sort((a, b) => {
    let base: number;
    switch (orden) {
      case "nombre":
        base = apellidoCmp(a, b);
        break;
      case "grado":
        base = a.grado - b.grado || apellidoCmp(a, b) * factor;
        // Empate de grado: desempata por apellido ascendente estable.
        return (a.grado - b.grado) * factor || apellidoCmp(a, b);
      case "estado":
        base =
          ESTADOS_MIEMBRO.indexOf(a.estado as EstadoMiembro) -
          ESTADOS_MIEMBRO.indexOf(b.estado as EstadoMiembro);
        break;
      case "antiguedad": {
        const aa = antiguedadAnios(a.fecha_iniciacion) ?? -1;
        const bb = antiguedadAnios(b.fecha_iniciacion) ?? -1;
        base = aa - bb;
        break;
      }
      case "oficio": {
        const ca = oficioPorMiembro?.get(a.id) ?? "";
        const cb = oficioPorMiembro?.get(b.id) ?? "";
        // Con oficio antes que sin oficio; luego alfabético.
        base = (ca ? 0 : 1) - (cb ? 0 : 1) || normalizarTexto(ca).localeCompare(normalizarTexto(cb), "es");
        break;
      }
      default:
        base = 0;
    }
    return base * factor || apellidoCmp(a, b);
  });
  return copia;
}

/**
 * Combina filtrado + ordenamiento en un solo paso (lo que la página necesita).
 */
export function procesarCuadro(
  miembros: Miembro[],
  criterios: CriteriosCuadro,
  oficioPorMiembro?: Map<string, string>,
): Miembro[] {
  const filtrados = filtrarMiembros(miembros, criterios);
  return ordenarMiembros(
    filtrados,
    criterios.orden ?? "grado",
    criterios.dir ?? "desc",
    oficioPorMiembro,
  );
}

// ───────────────────────────── Métricas / totales ─────────────────────────────

export interface ResumenCuadro {
  total: number;
  activos: number;
  maestros: number;
  companeros: number;
  aprendices: number;
}

/** Conteos globales del cuadro (sobre la lista completa, sin filtrar). */
export function resumenCuadro(miembros: Miembro[]): ResumenCuadro {
  return {
    total: miembros.length,
    activos: miembros.filter((m) => m.estado === "activo").length,
    maestros: miembros.filter((m) => m.grado === 3).length,
    companeros: miembros.filter((m) => m.grado === 2).length,
    aprendices: miembros.filter((m) => m.grado === 1).length,
  };
}

/** Porcentaje entero seguro (evita división por cero). */
export function porcentaje(parte: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((parte / total) * 100);
}

// ───────────────────────────── Toggle de dirección ─────────────────────────────

/**
 * Dada la columna actualmente ordenada y su dirección, calcula la dirección
 * que debería aplicar un encabezado al hacerle clic.
 */
export function siguienteDireccion(
  columnaActual: ColumnaOrden | undefined,
  dirActual: DireccionOrden | undefined,
  columnaClick: ColumnaOrden,
): DireccionOrden {
  if (columnaActual !== columnaClick) {
    // Primer clic en una columna nueva: por defecto asc, salvo grado/antigüedad (desc útil).
    return columnaClick === "grado" || columnaClick === "antiguedad" ? "desc" : "asc";
  }
  return dirActual === "asc" ? "desc" : "asc";
}

// ───────────────────────────── Generación de CSV ─────────────────────────────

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

/** Cabeceras del CSV del cuadro (en español). */
export const CSV_HEADERS = [
  "Apellidos",
  "Nombres",
  "Grado",
  "Estado",
  "Oficio",
  "Antigüedad (años)",
  "Fecha de iniciación",
  "C.I.",
  "Matrícula",
  "Teléfono",
  "Correo",
  "Profesión",
  "Código Masónico",
  "Cuerpo",
] as const;

/**
 * Genera el contenido CSV del cuadro a partir de los miembros (ya filtrados/
 * ordenados como se desee). `oficioPorMiembro` mapea id → cargo activo.
 * Antepone BOM UTF-8 para que Excel respete las tildes.
 */
export function generarCSV(
  miembros: Miembro[],
  oficioPorMiembro?: Map<string, string>,
  ahora: Date = new Date(),
  cuerpoPorId?: Map<string, string>,
): string {
  const lineas: string[] = [csvRow([...CSV_HEADERS])];
  for (const m of miembros) {
    const anios = antiguedadAnios(m.fecha_iniciacion, ahora);
    lineas.push(
      csvRow([
        m.apellidos,
        m.nombres,
        GRADO_LABEL[m.grado] ?? `${m.grado}°`,
        ESTADO_MIEMBRO_LABEL[m.estado as EstadoMiembro] ?? m.estado,
        oficioPorMiembro?.get(m.id) ?? "",
        anios === null ? "" : anios,
        m.fecha_iniciacion ?? "",
        m.ci ?? "",
        m.matricula ?? "",
        m.telefono ?? "",
        m.email ?? "",
        m.profesion ?? "",
        m.codigo_masonico ?? "",
        (m.cuerpo_id ? cuerpoPorId?.get(m.cuerpo_id) : "") ?? "",
      ]),
    );
  }
  return "﻿" + lineas.join("\r\n");
}

/** Nombre de archivo sugerido para la descarga, con fecha. */
export function nombreArchivoCSV(ahora: Date = new Date()): string {
  const iso = ahora.toISOString().slice(0, 10);
  return `cuadro-logico-${iso}.csv`;
}

// ───────────────────────────── Validación de formulario ─────────────────────────────

/** Resultado de validar coherencia de fechas de grado de un hermano. */
export interface ValidacionFechas {
  ok: boolean;
  error?: string;
}

/**
 * Valida coherencia entre grado y fechas de aumentos, y orden cronológico:
 * iniciación ≤ compañero ≤ maestro. Pura: recibe el dato ya parseado.
 */
export function validarCoherenciaGrados(d: {
  grado: number;
  fecha_iniciacion?: string | null;
  fecha_companero?: string | null;
  fecha_maestro?: string | null;
}): ValidacionFechas {
  const ini = d.fecha_iniciacion ? new Date(d.fecha_iniciacion) : null;
  const comp = d.fecha_companero ? new Date(d.fecha_companero) : null;
  const maes = d.fecha_maestro ? new Date(d.fecha_maestro) : null;

  const invalida = (x: Date | null) => x !== null && Number.isNaN(x.getTime());
  if (invalida(ini) || invalida(comp) || invalida(maes)) {
    return { ok: false, error: "Hay una fecha con formato inválido." };
  }

  if (ini && comp && comp.getTime() < ini.getTime()) {
    return { ok: false, error: "El aumento a Compañero no puede ser anterior a la iniciación." };
  }
  if (comp && maes && maes.getTime() < comp.getTime()) {
    return { ok: false, error: "La exaltación a Maestro no puede ser anterior al aumento a Compañero." };
  }
  if (ini && maes && maes.getTime() < ini.getTime()) {
    return { ok: false, error: "La exaltación a Maestro no puede ser anterior a la iniciación." };
  }
  if (d.grado >= 3 && comp && maes && maes.getTime() < comp.getTime()) {
    return { ok: false, error: "Fechas de grados incoherentes." };
  }
  return { ok: true };
}

/** Normaliza un teléfono boliviano: deja solo dígitos y '+' inicial. Devuelve null si vacío. */
export function normalizarTelefono(tel: string | null | undefined): string | null {
  if (!tel) return null;
  const limpio = tel.trim();
  if (!limpio) return null;
  const masMas = limpio.startsWith("+");
  const digitos = limpio.replace(/[^\d]/g, "");
  if (!digitos) return null;
  return masMas ? `+${digitos}` : digitos;
}

/** Construye el mapa id→cargo del oficio ACTIVO de cada miembro. */
export function mapaOficiosActivos(
  oficios: { miembro_id: string; cargo: string; activo: boolean }[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const o of oficios) {
    if (o.activo) map.set(o.miembro_id, o.cargo);
  }
  return map;
}

/** Etiqueta corta de un cuerpo: abreviatura si existe, si no el nombre. */
export function nombreCuerpo(c: Pick<Cuerpo, "nombre" | "abreviatura">): string {
  return (c.abreviatura?.trim() || c.nombre || "").trim();
}

/** Construye el mapa id→etiqueta corta de cada cuerpo del escocismo. */
export function mapaCuerpos(
  cuerpos: Pick<Cuerpo, "id" | "nombre" | "abreviatura">[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const c of cuerpos) map.set(c.id, nombreCuerpo(c));
  return map;
}
