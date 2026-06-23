/**
 * Helpers de carga de opciones para los formularios del módulo Trabajos.
 * Construyen las listas de autores (miembros) y tenidas a partir del repo.
 */
import "server-only";
import { repo } from "@/lib/data/repo";
import { formatFechaHora, gradoAbrev, nombreCompleto } from "@/lib/format";
import { TIPO_TENIDA_LABEL, type Miembro, type Tenida } from "@/lib/types";
import type { OpcionMiembro, OpcionTenida } from "./plancha-form";

const ORDEN_ESTADO: Record<string, number> = {
  activo: 0,
  honorario: 1,
  sueno: 2,
};

/** Miembros como opciones de autor, ordenados por grado desc y nombre. */
export async function opcionesMiembros(): Promise<OpcionMiembro[]> {
  const miembros = await repo.list<Miembro>("miembro");
  return miembros
    .filter((m) => m.estado !== "irradiado" && m.estado !== "fallecido")
    .sort((a, b) => {
      const oa = ORDEN_ESTADO[a.estado] ?? 9;
      const ob = ORDEN_ESTADO[b.estado] ?? 9;
      if (oa !== ob) return oa - ob;
      if (a.grado !== b.grado) return b.grado - a.grado;
      return nombreCompleto(a).localeCompare(nombreCompleto(b), "es");
    })
    .map((m) => ({
      id: m.id,
      nombre: nombreCompleto(m),
      gradoAbrev: gradoAbrev(m.grado),
    }));
}

/** Tenidas como opciones, más recientes/próximas primero. */
export async function opcionesTenidas(): Promise<OpcionTenida[]> {
  const tenidas = await repo.list<Tenida>("tenida");
  return tenidas
    .slice()
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .map((t) => ({
      id: t.id,
      etiqueta: `${formatFechaHora(t.fecha)} · ${TIPO_TENIDA_LABEL[t.tipo]} (${gradoAbrev(t.grado)})`,
    }));
}
