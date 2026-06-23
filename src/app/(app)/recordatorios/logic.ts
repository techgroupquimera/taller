/**
 * Lógica PURA del módulo Recordatorios.
 *
 * Sin repo, sin React, sin next/*. Todo recibe datos por parámetro y devuelve
 * valores. Así la etapa de tests puede ejercitar el cálculo sin tocar la UI ni
 * la base de datos.
 *
 * Incluye:
 *  - render de plantillas con variables {{nombre}} {{monto}} {{fecha}} (+ auxiliares),
 *  - construcción de mensajes de óbolo y de citación,
 *  - agrupación de mora por hermano, totales, filtros, ordenamientos,
 *  - historial de enviados y exportación a CSV.
 */
import type {
  Recordatorio,
  Miembro,
  Obolo,
  Tenida,
  EstadoRecordatorio,
} from "@/lib/types";
import { ORDEN_ESTADO, PLANTILLAS } from "./constants";
import type { PlantillaRecordatorio } from "./constants";

/* ───────────────────────── Plantillas ───────────────────────── */

/** Tratamiento fraternal según el grado del hermano. */
export function tratamiento(grado: number): string {
  return grado >= 3 ? "Q∴H∴ M∴M∴" : "Q∴H∴";
}

/**
 * Renderiza una plantilla sustituyendo TODAS las apariciones de {{clave}} por
 * el valor correspondiente. Acepta espacios internos: {{ nombre }} también vale.
 * Las claves no provistas se reemplazan por cadena vacía (no dejan {{...}}).
 *
 * @param plantilla cuerpo con marcadores {{clave}}
 * @param valores   mapa clave → valor (string | number)
 * @returns texto renderizado y con espacios sobrantes recortados
 */
export function renderPlantilla(
  plantilla: string,
  valores: Record<string, string | number | null | undefined>
): string {
  return plantilla
    .replace(/\{\{\s*([\w]+)\s*\}\}/g, (_m, clave: string) => {
      const v = valores[clave];
      return v === null || v === undefined ? "" : String(v);
    })
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

/** Devuelve las variables {{...}} usadas en una plantilla (sin duplicados). */
export function variablesUsadas(plantilla: string): string[] {
  const out = new Set<string>();
  const re = /\{\{\s*([\w]+)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(plantilla)) !== null) out.add(m[1]);
  return [...out];
}

/** Busca una plantilla por id; null si no existe. */
export function plantillaPorId(id: string): PlantillaRecordatorio | null {
  return PLANTILLAS.find((p) => p.id === id) ?? null;
}

/** Plantillas disponibles para un tipo dado. */
export function plantillasPorTipo(
  tipo: "obolo" | "citacion"
): PlantillaRecordatorio[] {
  return PLANTILLAS.filter((p) => p.tipo === tipo);
}

/* ───────────────────────── Óbolos en mora ───────────────────────── */

export interface MoraHermano {
  miembroId: string;
  total: number;
  periodos: string[];
}

/**
 * Agrupa óbolos en mora por hermano: suma montos y recolecta periodos.
 * Puro: no filtra por estado del miembro (eso lo decide quien llama).
 *
 * @param obolos lista de óbolos (se asume estado "mora")
 * @param excluirMiembros ids de HH∴ a omitir (p.ej. ya tienen recordatorio)
 */
export function agruparMoraPorHermano(
  obolos: Pick<Obolo, "miembro_id" | "monto" | "periodo">[],
  excluirMiembros: Iterable<string> = []
): MoraHermano[] {
  const excl = new Set(excluirMiembros);
  const map = new Map<string, MoraHermano>();
  for (const o of obolos) {
    if (excl.has(o.miembro_id)) continue;
    const acc =
      map.get(o.miembro_id) ?? { miembroId: o.miembro_id, total: 0, periodos: [] };
    acc.total += o.monto;
    acc.periodos.push(o.periodo);
    map.set(o.miembro_id, acc);
  }
  return [...map.values()];
}

/* ───────────────────────── Construcción de mensajes ───────────────────────── */

/**
 * Construye el mensaje de un recordatorio de óbolo a partir de una plantilla.
 *
 * @param cuerpo       plantilla con variables
 * @param miembro      datos del HH∴ (nombres, grado)
 * @param montoFmt     monto ya formateado en Bs (p.ej. "Bs 300,00")
 * @param periodosFmt  periodos ya formateados (p.ej. "Mayo 2026, Junio 2026")
 */
export function construirMensajeObolo(
  cuerpo: string,
  miembro: Pick<Miembro, "nombres" | "grado">,
  montoFmt: string,
  periodosFmt: string
): string {
  return renderPlantilla(cuerpo, {
    tratamiento: tratamiento(miembro.grado),
    nombre: miembro.nombres,
    monto: montoFmt,
    periodos: periodosFmt,
    fecha: "",
  });
}

/**
 * Construye el mensaje de citación a una tenida a partir de una plantilla.
 * Inserta una marca [tenida_id] al final para detectar duplicados después.
 *
 * @param cuerpo    plantilla con variables
 * @param miembro   datos del HH∴
 * @param tipoLabel etiqueta del tipo de tenida (p.ej. "Magna")
 * @param fechaFmt  fecha/hora ya formateada
 * @param lugar     lugar (o null)
 * @param orden     orden del día (o null)
 * @param marca     marca a anexar (p.ej. "[tn_1]")
 */
export function construirMensajeCitacion(
  cuerpo: string,
  miembro: Pick<Miembro, "nombres" | "grado">,
  tipoLabel: string,
  fechaFmt: string,
  lugar: string | null,
  orden: string | null,
  marca: string
): string {
  const texto = renderPlantilla(cuerpo, {
    tratamiento: tratamiento(miembro.grado),
    nombre: miembro.nombres,
    tipo: tipoLabel,
    fecha: fechaFmt,
    lugar: lugar ? ` en ${lugar}` : "",
    orden: orden ? `Orden del día: ${orden}.\n\n` : "",
    monto: "",
  });
  return marca ? `${texto} ${marca}` : texto;
}

/** Marca embebida para rastrear citaciones de una tenida. */
export function marcaTenida(tenidaId: string): string {
  return `[${tenidaId}]`;
}

/**
 * Conjunto de miembros que ya tienen una citación pendiente para una tenida,
 * detectado por la marca embebida en el mensaje.
 */
export function miembrosYaCitados(
  recordatorios: Pick<Recordatorio, "miembro_id" | "mensaje">[],
  tenidaId: string
): Set<string | null> {
  const marca = marcaTenida(tenidaId);
  return new Set(
    recordatorios
      .filter((r) => (r.mensaje ?? "").includes(marca))
      .map((r) => r.miembro_id)
  );
}

/* ───────────────────────── Filtros / orden / totales ───────────────────────── */

/**
 * Ordena recordatorios: accionables primero (error, pendiente), luego enviados
 * y cancelados; dentro de cada grupo, por fecha programada ascendente.
 * Devuelve un nuevo arreglo (no muta el original).
 */
export function ordenarRecordatorios<
  T extends Pick<Recordatorio, "estado" | "programado_para">
>(recordatorios: T[]): T[] {
  return [...recordatorios].sort((a, b) => {
    const ea = ORDEN_ESTADO[a.estado] ?? 99;
    const eb = ORDEN_ESTADO[b.estado] ?? 99;
    if (ea !== eb) return ea - eb;
    const ta = a.programado_para ? new Date(a.programado_para).getTime() : 0;
    const tb = b.programado_para ? new Date(b.programado_para).getTime() : 0;
    return ta - tb;
  });
}

/** Cuenta recordatorios por estado. */
export function contarPorEstado(
  recordatorios: Pick<Recordatorio, "estado">[]
): Record<EstadoRecordatorio, number> {
  const base: Record<EstadoRecordatorio, number> = {
    pendiente: 0,
    enviado: 0,
    error: 0,
    cancelado: 0,
  };
  for (const r of recordatorios) base[r.estado] = (base[r.estado] ?? 0) + 1;
  return base;
}

/** Filtra solo los enviados (historial), ordenados por enviado_at descendente. */
export function historialEnviados<
  T extends Pick<Recordatorio, "estado" | "enviado_at">
>(recordatorios: T[]): T[] {
  return recordatorios
    .filter((r) => r.estado === "enviado")
    .sort((a, b) => {
      const ta = a.enviado_at ? new Date(a.enviado_at).getTime() : 0;
      const tb = b.enviado_at ? new Date(b.enviado_at).getTime() : 0;
      return tb - ta;
    });
}

/** Filtra por tipo ("obolo" | "citacion" | …). */
export function filtrarPorTipo<T extends Pick<Recordatorio, "tipo">>(
  recordatorios: T[],
  tipo: string
): T[] {
  return recordatorios.filter((r) => r.tipo === tipo);
}

/**
 * Porcentaje de entrega: enviados sobre el total de recordatorios no cancelados.
 * Devuelve 0..100 redondeado a entero. Si no hay base, devuelve 0.
 */
export function porcentajeEntrega(
  recordatorios: Pick<Recordatorio, "estado">[]
): number {
  const base = recordatorios.filter((r) => r.estado !== "cancelado").length;
  if (base === 0) return 0;
  const enviados = recordatorios.filter((r) => r.estado === "enviado").length;
  return Math.round((enviados / base) * 100);
}

/* ───────────────────────── Exportación CSV ───────────────────────── */

/** Escapa un valor para CSV (comillas dobles, comas, saltos de línea). */
export function escaparCsv(valor: string | number | null | undefined): string {
  const s = valor === null || valor === undefined ? "" : String(valor);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export interface FilaHistorialCsv {
  destinatario: string;
  tipo: string;
  estado: string;
  programado: string;
  enviado: string;
  mensaje: string;
}

/**
 * Construye un CSV (con encabezado) del historial de recordatorios.
 * Recibe filas ya resueltas (nombre del destinatario, fechas formateadas…),
 * para mantenerse puro y libre de dependencias de formato/repo.
 */
export function historialCsv(filas: FilaHistorialCsv[]): string {
  const enc = ["Destinatario", "Tipo", "Estado", "Programado", "Enviado", "Mensaje"];
  const lineas = [enc.join(",")];
  for (const f of filas) {
    lineas.push(
      [
        escaparCsv(f.destinatario),
        escaparCsv(f.tipo),
        escaparCsv(f.estado),
        escaparCsv(f.programado),
        escaparCsv(f.enviado),
        escaparCsv((f.mensaje ?? "").replace(/\n/g, " ")),
      ].join(",")
    );
  }
  return lineas.join("\r\n");
}

/**
 * Calcula el instante de aviso de una citación: por defecto 24 h antes de la
 * tenida. Si la fecha es inválida, devuelve null (quien llama decide el fallback).
 *
 * @param fechaTenida ISO datetime de la tenida
 * @param horasAntes  horas de anticipación (por defecto 24)
 * @returns ISO string del aviso, o null si la fecha es inválida
 */
export function instanteAviso(
  fechaTenida: string,
  horasAntes = 24
): string | null {
  const t = new Date(fechaTenida).getTime();
  if (Number.isNaN(t)) return null;
  return new Date(t - horasAntes * 60 * 60 * 1000).toISOString();
}
