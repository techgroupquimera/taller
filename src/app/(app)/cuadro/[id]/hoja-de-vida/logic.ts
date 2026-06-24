/**
 * Lógica PURA de la Hoja de Vida (ficha extensa del hermano).
 *
 * Sin acceso a `repo`, `server-only` ni a React: sólo transformaciones de datos
 * para armar el orden de las secciones, calcular la edad y medir la completitud
 * de cada sección. Todo testeable de forma aislada.
 */
import type {
  Miembro,
  MiembroFicha,
  MiembroHijo,
  MiembroEstudio,
  RegistroSimbolismo,
  CargoSimbolismo,
  RegistroYork,
  CargoYork,
  RegistroEscocismo,
  CargoEscocismo,
  Balaustrada,
} from "@/lib/types";
import { GRADOS_ESCOCISMO } from "@/lib/grados";

/** Identificadores estables de cada pestaña de la Hoja de Vida. */
export type SeccionHV =
  | "personales"
  | "familia"
  | "contacto"
  | "formacion"
  | "simbolismo"
  | "york"
  | "escocismo";

/** Orden canónico de las pestañas y su etiqueta en español. */
export const SECCIONES_HV: { value: SeccionHV; label: string }[] = [
  { value: "personales", label: "Personales" },
  { value: "familia", label: "Familia" },
  { value: "contacto", label: "Contacto y trabajo" },
  { value: "formacion", label: "Formación" },
  { value: "simbolismo", label: "Simbolismo" },
  { value: "york", label: "Rito York" },
  { value: "escocismo", label: "Escocismo" },
];

/**
 * Edad en años cumplidos a partir de la fecha de nacimiento. `null` si la fecha
 * es nula o inválida.
 */
export function edadDesde(
  fechaNacimiento: string | null | undefined,
  hoy: Date = new Date(),
): number | null {
  if (!fechaNacimiento) return null;
  const nac = new Date(fechaNacimiento);
  if (Number.isNaN(nac.getTime())) return null;
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad -= 1;
  return edad >= 0 ? edad : null;
}

/** ¿El valor cuenta como "lleno" para medir completitud? */
function lleno(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "boolean") return true;
  return true;
}

/** Razón completados/total de una lista de valores (0..1). */
function razon(valores: unknown[]): number {
  if (valores.length === 0) return 0;
  const ok = valores.filter(lleno).length;
  return ok / valores.length;
}

/** Datos que alimentan el cálculo de completitud por sección. */
export interface DatosHV {
  miembro: Miembro;
  ficha: MiembroFicha | null;
  hijos: MiembroHijo[];
  estudios: MiembroEstudio[];
  regSimbolismo: RegistroSimbolismo | null;
  cargosSimbolismo: CargoSimbolismo[];
  regYork: RegistroYork[];
  cargosYork: CargoYork[];
  regEscocismo: RegistroEscocismo[];
  cargosEscocismo: CargoEscocismo[];
  balaustradas: Balaustrada[];
}

/** Porcentaje 0..100 de completitud de una sección concreta. */
export function completitudSeccion(seccion: SeccionHV, d: DatosHV): number {
  const { miembro: m, ficha: f } = d;
  let r = 0;
  switch (seccion) {
    case "personales":
      r = razon([
        m.codigo_masonico,
        m.tratamiento,
        m.ci,
        m.fecha_nacimiento,
        f?.grupo_sanguineo,
        f?.nacionalidad,
        f?.estado_civil,
        f?.lugar_nacimiento,
      ]);
      break;
    case "familia":
      r = razon([f?.padre_nombre, f?.madre_nombre, f?.pareja_nombre]);
      // Si hay hijos cargados, cuenta como mitad del peso.
      r = (r + (d.hijos.length > 0 ? 1 : 0)) / 2;
      break;
    case "contacto":
      r = razon([
        m.telefono,
        m.email,
        m.direccion,
        f?.ciudad,
        f?.situacion_laboral,
        f?.trabajo_lugar,
        f?.trabajo_cargo,
      ]);
      break;
    case "formacion":
      r = d.estudios.length > 0 ? 1 : 0;
      break;
    case "simbolismo": {
      const reg = razon([
        d.regSimbolismo?.logia_iniciacion,
        d.regSimbolismo?.fecha_iniciacion,
        d.regSimbolismo?.fecha_exaltacion,
      ]);
      r = (reg + (d.cargosSimbolismo.length > 0 ? 1 : 0)) / 2;
      break;
    }
    case "york":
      r = d.regYork.length > 0 || d.cargosYork.length > 0 ? 1 : 0;
      break;
    case "escocismo": {
      const grados = d.regEscocismo.length > 0 ? 1 : 0;
      const cargos = d.cargosEscocismo.length > 0 ? 1 : 0;
      const bal = d.balaustradas.length > 0 ? 1 : 0;
      r = (grados + cargos + bal) / 3;
      break;
    }
  }
  return Math.round(r * 100);
}

/** Completitud de todas las secciones (para badges/avisos). */
export function completitudPorSeccion(d: DatosHV): Record<SeccionHV, number> {
  return SECCIONES_HV.reduce(
    (acc, s) => {
      acc[s.value] = completitudSeccion(s.value, d);
      return acc;
    },
    {} as Record<SeccionHV, number>,
  );
}

/**
 * Línea de tiempo del escocismo IV→XXXIII: para cada grado formal devuelve si
 * fue alcanzado y, si lo fue, su registro. Ordenada ascendente por grado.
 */
export interface HitoEscocismo {
  grado: number;
  alcanzado: boolean;
  registro: RegistroEscocismo | null;
}

export function lineaTiempoEscocismo(
  registros: RegistroEscocismo[],
): HitoEscocismo[] {
  const porGrado = new Map<number, RegistroEscocismo>();
  for (const r of registros) {
    const prev = porGrado.get(r.grado);
    // Si hay varios registros del mismo grado, conserva el de promoción más antigua.
    if (!prev) {
      porGrado.set(r.grado, r);
    } else {
      const a = prev.fecha_promocion ?? "";
      const b = r.fecha_promocion ?? "";
      if (b && (!a || b < a)) porGrado.set(r.grado, r);
    }
  }
  return GRADOS_ESCOCISMO.map((g) => ({
    grado: g,
    alcanzado: porGrado.has(g),
    registro: porGrado.get(g) ?? null,
  }));
}

/** Clave de ordenamiento para gestiones tipo "2008-2009", "2021", "2021-2023". */
function claveGestion(gestion: string | null | undefined): string {
  if (!gestion) return "";
  const m = gestion.match(/\d{4}/);
  return m ? m[0] : gestion;
}

/** Ordena cargos por gestión ascendente (luego por grado). */
export function ordenarCargos<T extends { gestion: string; grado?: number | null }>(
  cargos: T[],
): T[] {
  return [...cargos].sort((a, b) => {
    const ga = claveGestion(a.gestion);
    const gb = claveGestion(b.gestion);
    if (ga !== gb) return ga.localeCompare(gb);
    return (a.grado ?? 0) - (b.grado ?? 0);
  });
}

/** Ordena balaustradas por fecha/gestión ascendente. */
export function ordenarBalaustradas(items: Balaustrada[]): Balaustrada[] {
  return [...items].sort((a, b) => {
    const fa = claveGestion(a.fecha);
    const fb = claveGestion(b.fecha);
    if (fa !== fb) return fa.localeCompare(fb);
    return (a.grado ?? 0) - (b.grado ?? 0);
  });
}

/** Ordena estudios por nivel canónico y luego por año. */
const ORDEN_NIVEL: Record<string, number> = {
  primaria: 0,
  secundaria: 1,
  universitario: 2,
  diplomado: 3,
  maestria: 4,
  doctorado: 5,
  otro: 6,
};

export function ordenarEstudios(items: MiembroEstudio[]): MiembroEstudio[] {
  return [...items].sort((a, b) => {
    const na = ORDEN_NIVEL[a.nivel] ?? 99;
    const nb = ORDEN_NIVEL[b.nivel] ?? 99;
    if (na !== nb) return na - nb;
    return (a.anio ?? 0) - (b.anio ?? 0);
  });
}
