/**
 * Lógica PURA del módulo Cuerpos (estructura del Supremo Consejo).
 *
 * Funciones sin dependencias de React, Next.js ni del repo. Reciben los datos
 * por parámetro y devuelven valores, para poder testearse de forma aislada.
 *
 * NO importar: "@/lib/data/repo", "react", "next/*". Solo tipos del dominio y
 * helpers PUROS de grados.
 */
import { gradoRomano } from "@/lib/grados";
import type { Cuerpo, Taller, Miembro, MiembroTaller } from "@/lib/types";

// ───────────────────────────── Ordenamiento ─────────────────────────────

/**
 * Ordena una COPIA de los cuerpos por su campo `.orden` ascendente (jerarquía
 * IV-XIV → XXXIII). No muta el arreglo recibido.
 *
 * Test mental: dado [{orden:8},{orden:1},{orden:3}] → [1,3,8].
 */
export function ordenarCuerpos(cuerpos: Cuerpo[]): Cuerpo[] {
  return [...cuerpos].sort((a, b) => a.orden - b.orden);
}

// ───────────────────────────── Agrupar talleres ─────────────────────────────

/**
 * Talleres de un cuerpo concreto, ordenados por número (los sin número al final)
 * y luego por nombre. No muta.
 *
 * Test mental: cuerpo "cu_x" con talleres [{cuerpo_id:"cu_x",numero:2},
 * {cuerpo_id:"cu_y"},{cuerpo_id:"cu_x",numero:1}] → solo los dos de cu_x,
 * en orden numero 1, 2.
 */
export function talleresDeCuerpo(cuerpoId: string, talleres: Taller[]): Taller[] {
  return talleres
    .filter((t) => t.cuerpo_id === cuerpoId)
    .sort((a, b) => {
      const na = a.numero ?? Number.POSITIVE_INFINITY;
      const nb = b.numero ?? Number.POSITIVE_INFINITY;
      return na - nb || a.nombre.localeCompare(b.nombre, "es");
    });
}

/**
 * Mapa cuerpo_id → talleres (ya ordenados), para todos los cuerpos.
 *
 * Test mental: 2 cuerpos, 3 talleres → Map con 2 claves cuyo total de talleres
 * suma 3.
 */
export function agruparTalleresPorCuerpo(
  cuerpos: Cuerpo[],
  talleres: Taller[],
): Map<string, Taller[]> {
  const map = new Map<string, Taller[]>();
  for (const c of cuerpos) {
    map.set(c.id, talleresDeCuerpo(c.id, talleres));
  }
  return map;
}

// ───────────────────────────── Conteo de miembros ─────────────────────────────

/** IDs de los talleres que pertenecen a un cuerpo. */
function idsTalleresDeCuerpo(cuerpoId: string, talleres: Taller[]): Set<string> {
  const set = new Set<string>();
  for (const t of talleres) {
    if (t.cuerpo_id === cuerpoId) set.add(t.id);
  }
  return set;
}

/**
 * IDs únicos de miembros que pertenecen (vía miembro_taller activo) a algún
 * taller del cuerpo dado.
 *
 * Test mental: cuerpo con talleres {t1,t2}; pertenencias activas m1→t1, m1→t2,
 * m2→t1, m3→t3(otro cuerpo) → {m1, m2} (m1 cuenta una sola vez).
 */
export function miembrosDeCuerpo(
  cuerpoId: string,
  talleres: Taller[],
  miembroTalleres: MiembroTaller[],
): Set<string> {
  const tallerIds = idsTalleresDeCuerpo(cuerpoId, talleres);
  const set = new Set<string>();
  for (const mt of miembroTalleres) {
    if (mt.activo && tallerIds.has(mt.taller_id)) set.add(mt.miembro_id);
  }
  return set;
}

/**
 * Cantidad de miembros distintos del cuerpo.
 *
 * Test mental: el caso anterior → 2.
 */
export function contarMiembrosDeCuerpo(
  cuerpoId: string,
  talleres: Taller[],
  miembroTalleres: MiembroTaller[],
): number {
  return miembrosDeCuerpo(cuerpoId, talleres, miembroTalleres).size;
}

/**
 * IDs únicos de miembros que pertenecen (vía miembro_taller activo) a un taller
 * concreto.
 */
export function miembrosDeTaller(
  tallerId: string,
  miembroTalleres: MiembroTaller[],
): Set<string> {
  const set = new Set<string>();
  for (const mt of miembroTalleres) {
    if (mt.activo && mt.taller_id === tallerId) set.add(mt.miembro_id);
  }
  return set;
}

/** Cantidad de miembros distintos en un taller. */
export function contarMiembrosDeTaller(
  tallerId: string,
  miembroTalleres: MiembroTaller[],
): number {
  return miembrosDeTaller(tallerId, miembroTalleres).size;
}

/**
 * Lista de miembros (objetos completos) que pertenecen a algún taller del
 * cuerpo, ordenados por grado descendente y luego por apellidos.
 */
export function miembrosObjetoDeCuerpo(
  cuerpoId: string,
  talleres: Taller[],
  miembroTalleres: MiembroTaller[],
  miembros: Miembro[],
): Miembro[] {
  const ids = miembrosDeCuerpo(cuerpoId, talleres, miembroTalleres);
  return miembros
    .filter((m) => ids.has(m.id))
    .sort(
      (a, b) =>
        b.grado - a.grado ||
        `${a.apellidos} ${a.nombres}`.localeCompare(
          `${b.apellidos} ${b.nombres}`,
          "es",
        ),
    );
}

// ───────────────────────────── Rango de grados ─────────────────────────────

/**
 * Rango de grados que trabaja un cuerpo, en numerales romanos (ej. "IV–XIV").
 * Usa `grados_que_trabaja` si tiene contenido; si no, cae a `grado_tope`.
 * Cuando hay un solo grado devuelve sólo ese (ej. "XVIII").
 *
 * Test mental:
 *  - {grados_que_trabaja:[4,9,14]} → "IV–XIV"
 *  - {grados_que_trabaja:[18]}     → "XVIII"
 *  - {grados_que_trabaja:[], grado_tope:33} → "XXXIII"
 */
export function rangoGradosCuerpo(
  cuerpo: Pick<Cuerpo, "grados_que_trabaja" | "grado_tope">,
): string {
  const grados =
    cuerpo.grados_que_trabaja && cuerpo.grados_que_trabaja.length > 0
      ? [...cuerpo.grados_que_trabaja].sort((a, b) => a - b)
      : [cuerpo.grado_tope];
  const min = grados[0];
  const max = grados[grados.length - 1];
  if (min === max) return `${gradoRomano(max)}°`;
  return `${gradoRomano(min)}–${gradoRomano(max)}°`;
}

// ───────────────────────────── Totales globales ─────────────────────────────

export interface ResumenCuerpos {
  totalCuerpos: number;
  totalTalleres: number;
  totalMiembros: number;
}

/**
 * Totales para las StatCards. `totalMiembros` cuenta miembros distintos que
 * pertenecen a algún taller (vía pertenencia activa), no la suma por cuerpo
 * (un miembro puede estar en varios cuerpos y se cuenta una sola vez).
 *
 * Test mental: 8 cuerpos, 13 talleres; m1 en t1 y t7 (de cuerpos distintos),
 * m2 en t1 → totalMiembros = 2.
 */
export function resumenCuerpos(
  cuerpos: Cuerpo[],
  talleres: Taller[],
  miembroTalleres: MiembroTaller[],
): ResumenCuerpos {
  const miembrosUnicos = new Set<string>();
  const tallerIds = new Set(talleres.map((t) => t.id));
  for (const mt of miembroTalleres) {
    if (mt.activo && tallerIds.has(mt.taller_id)) miembrosUnicos.add(mt.miembro_id);
  }
  return {
    totalCuerpos: cuerpos.length,
    totalTalleres: talleres.length,
    totalMiembros: miembrosUnicos.size,
  };
}

// ───────────────────────────── Etiqueta de taller ─────────────────────────────

/** Nombre del taller con su número romano-arábigo natural: "Lealtad N° 1". */
export function tallerEtiqueta(t: Pick<Taller, "nombre" | "numero">): string {
  return t.numero != null ? `${t.nombre} N° ${t.numero}` : t.nombre;
}
