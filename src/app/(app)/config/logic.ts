/**
 * Lógica PURA del módulo Configuración.
 *
 * Funciones sin dependencias de React, Next.js ni del repo. Reciben los datos
 * por parámetro y devuelven valores. Así pueden testearse de forma aislada y
 * reutilizarse desde la página (Server Component), los formularios cliente y
 * las Server Actions.
 *
 * NO importar: "@/lib/data/repo", "react", "next/*". Solo tipos del dominio.
 */
import {
  ROL_LABEL,
  type Logia,
  type Miembro,
  type Obolo,
  type Rol,
} from "@/lib/types";

// ───────────────────────────── Constantes ─────────────────────────────

/** Lista de roles del sistema (mismo orden que el enum del dominio). */
export const ROLES: readonly Rol[] = Object.keys(ROL_LABEL) as Rol[];

/** Periodicidades válidas de la capitación. */
export const PERIODICIDADES = ["mensual", "trimestral", "semestral", "anual"] as const;
export type Periodicidad = (typeof PERIODICIDADES)[number];

export const PERIODICIDAD_LABEL: Record<Periodicidad, string> = {
  mensual: "Mensual",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
};

/** Color institucional por defecto cuando la Logia no tiene uno fijado. */
export const COLOR_POR_DEFECTO = "#0b1437";

/** Óbolo por defecto cuando no hay capitación histórica de referencia. */
export const MONTO_CAPITACION_POR_DEFECTO = 150;

/** Factor de multiplicación de cada periodicidad respecto a la mensual. */
export const FACTOR_PERIODICIDAD: Record<Periodicidad, number> = {
  mensual: 1,
  trimestral: 3,
  semestral: 6,
  anual: 12,
};

/** Cargo del cuadro → rol del sistema (heurística para poblar la demo). */
export const CARGO_A_ROL: Record<string, Rol> = {
  "Venerable Maestro": "venerable",
  Secretario: "secretario",
  Tesorero: "tesorero",
  Orador: "orador",
  Hospitalario: "hospitalario",
};

// ───────────────────────────── Ordenamiento de hermanos ─────────────────────────────

/**
 * Ordena una COPIA de los hermanos por grado descendente y, a igual grado,
 * por apellido ascendente. No muta el arreglo original.
 */
export function ordenarMiembros(miembros: Miembro[]): Miembro[] {
  return [...miembros].sort(
    (a, b) => b.grado - a.grado || a.apellidos.localeCompare(b.apellidos, "es"),
  );
}

// ───────────────────────────── Roles por hermano ─────────────────────────────

/**
 * Construye el mapa miembro_id → rol del sistema.
 * El rol se deriva del oficio ACTIVO de cada hermano; si se pasa un perfil con
 * sesión y miembro asociado, su rol tiene prioridad sobre la heurística.
 */
export function rolesPorMiembro(
  oficios: { miembro_id: string; cargo: string; activo: boolean }[],
  perfil?: { miembro_id: string | null; rol: Rol } | null,
): Record<string, Rol> {
  const roles: Record<string, Rol> = {};
  for (const o of oficios) {
    if (o.activo && CARGO_A_ROL[o.cargo]) roles[o.miembro_id] = CARGO_A_ROL[o.cargo];
  }
  if (perfil?.miembro_id) roles[perfil.miembro_id] = perfil.rol;
  return roles;
}

/** Rol vigente de un hermano (cae a "hermano" si no se le asignó otro). */
export function rolDeMiembro(roles: Record<string, Rol>, miembroId: string): Rol {
  return roles[miembroId] ?? "hermano";
}

/** Conteo de hermanos por rol del sistema (incluye los "hermano" implícitos). */
export function conteoPorRol(
  miembros: Miembro[],
  roles: Record<string, Rol>,
): Record<Rol, number> {
  const base = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Rol, number>;
  for (const m of miembros) base[rolDeMiembro(roles, m.id)] += 1;
  return base;
}

// ───────────────────────────── Capitación / óbolo ─────────────────────────────

/** Valor más frecuente de una lista numérica (moda); ante empate, el primero. */
export function moda(nums: number[]): number | null {
  if (!nums.length) return null;
  const cuenta = new Map<number, number>();
  let mejor = nums[0];
  let max = 0;
  for (const n of nums) {
    const c = (cuenta.get(n) ?? 0) + 1;
    cuenta.set(n, c);
    if (c > max) {
      max = c;
      mejor = n;
    }
  }
  return mejor;
}

/**
 * Óbolo por defecto: la moda de los montos de capitación históricos.
 * Solo considera óbolos cuyo concepto sea capitación. Cae al valor por defecto
 * cuando no hay historial.
 */
export function montoCapitacionPorDefecto(
  obolos: Pick<Obolo, "monto" | "concepto">[],
  fallback: number = MONTO_CAPITACION_POR_DEFECTO,
): number {
  const montos = obolos
    .filter((o) => /capit/i.test(o.concepto ?? ""))
    .map((o) => o.monto);
  const base = montos.length ? montos : obolos.map((o) => o.monto);
  return moda(base) ?? fallback;
}

/** Proyecta el óbolo mensual a la periodicidad indicada (mensual×factor). */
export function montoSegunPeriodicidad(
  montoMensual: number,
  periodicidad: Periodicidad,
): number {
  return Math.round(montoMensual * FACTOR_PERIODICIDAD[periodicidad] * 100) / 100;
}

/** Recaudación anual estimada: óbolo × 12 × cantidad de hermanos activos. */
export function recaudacionAnualEstimada(
  montoMensual: number,
  miembros: Pick<Miembro, "estado">[],
): number {
  const activos = miembros.filter((m) => m.estado === "activo").length;
  return Math.round(montoMensual * 12 * activos * 100) / 100;
}

// ───────────────────────────── Branding ─────────────────────────────

/** ¿El string es un color hexadecimal #RRGGBB válido? */
export function esColorHexValido(color: string | null | undefined): boolean {
  return /^#([0-9a-fA-F]{6})$/.test((color ?? "").trim());
}

/** Color institucional efectivo: el de la Logia si es válido, si no el defecto. */
export function colorEfectivo(color: string | null | undefined): string {
  return esColorHexValido(color) ? (color as string).trim() : COLOR_POR_DEFECTO;
}

/**
 * Luminancia relativa aproximada (0..1) de un color hex, para decidir si el
 * texto encima debe ser claro u oscuro. Devuelve 0 si el color es inválido.
 */
export function luminancia(color: string | null | undefined): number {
  if (!esColorHexValido(color)) return 0;
  const hex = (color as string).trim().slice(1);
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  // Coeficientes de percepción estándar (Rec. 601).
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Color de texto legible (#ffffff u oscuro) sobre el color de fondo dado. */
export function textoSobre(color: string | null | undefined): string {
  return luminancia(color) > 0.55 ? COLOR_POR_DEFECTO : "#ffffff";
}

/** Nombre legible completo de la Logia: "Luz del Oriente N° 7". */
export function nombreLogiaCompleto(
  logia: Pick<Logia, "nombre" | "numero">,
): string {
  const num = logia.numero != null ? ` N° ${logia.numero}` : "";
  return `${logia.nombre}${num}`.trim();
}

/** Iniciales de la Logia para el monograma de la vista previa. */
export function inicialesLogia(nombre: string): string {
  const limpio = nombre
    .replace(/resp[.∴']*\s*log[.∴']*/i, "")
    .replace(/[“”"']/g, "")
    .trim();
  const palabras = limpio.split(/\s+/).filter((w) => !/^(de|del|la|el|los|las|y)$/i.test(w));
  return palabras
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

// ───────────────────────────── Validación de formularios ─────────────────────────────

export interface Validacion {
  ok: boolean;
  error?: string;
}

/** Valida los datos de la Logia (pura: recibe el objeto ya leído del form). */
export function validarLogia(d: {
  nombre?: string | null;
  numero?: string | number | null;
  oriente?: string | null;
  rito?: string | null;
  color_primario?: string | null;
  fundacion?: string | null;
}): Validacion {
  if (!d.nombre || d.nombre.trim().length < 2) {
    return { ok: false, error: "El nombre de la Logia es obligatorio." };
  }
  if (!d.oriente || d.oriente.trim().length < 2) {
    return { ok: false, error: "El Oriente es obligatorio." };
  }
  if (!d.rito || d.rito.trim().length < 2) {
    return { ok: false, error: "El Rito es obligatorio." };
  }
  if (d.numero != null && d.numero !== "") {
    const n = Number(d.numero);
    if (!Number.isInteger(n) || n < 0) {
      return { ok: false, error: "El número de la Logia debe ser un entero válido." };
    }
  }
  if (d.color_primario && d.color_primario.trim() && !esColorHexValido(d.color_primario)) {
    return { ok: false, error: "El color debe ser un valor hexadecimal (#RRGGBB)." };
  }
  if (d.fundacion && d.fundacion.trim()) {
    const f = new Date(d.fundacion);
    if (Number.isNaN(f.getTime())) {
      return { ok: false, error: "La fecha de fundación no es válida." };
    }
    if (f.getTime() > Date.now()) {
      return { ok: false, error: "La fecha de fundación no puede ser futura." };
    }
  }
  return { ok: true };
}

/** Valida el monto y periodicidad de la capitación. */
export function validarCapitacion(d: {
  monto?: string | number | null;
  periodicidad?: string | null;
}): Validacion {
  const monto = Number(d.monto);
  if (d.monto == null || d.monto === "" || Number.isNaN(monto)) {
    return { ok: false, error: "El monto de la capitación es obligatorio." };
  }
  if (monto < 0) {
    return { ok: false, error: "El monto no puede ser negativo." };
  }
  if (monto > 100000) {
    return { ok: false, error: "El monto parece demasiado alto; revíselo." };
  }
  if (d.periodicidad && !PERIODICIDADES.includes(d.periodicidad as Periodicidad)) {
    return { ok: false, error: "Periodicidad inválida." };
  }
  return { ok: true };
}

/** Valida la asignación de un rol a un hermano. */
export function validarAsignacionRol(d: {
  miembro_id?: string | null;
  rol?: string | null;
}): Validacion {
  if (!d.miembro_id || !d.miembro_id.trim()) {
    return { ok: false, error: "Hermano inválido." };
  }
  if (!d.rol || !ROLES.includes(d.rol as Rol)) {
    return { ok: false, error: "Rol inválido." };
  }
  return { ok: true };
}

/** Patrón de correo razonable para validación de invitaciones. */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valida la invitación de un hermano (correo + rol). */
export function validarInvitacion(d: {
  email?: string | null;
  rol?: string | null;
}): Validacion {
  const email = (d.email ?? "").trim();
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Correo electrónico inválido." };
  }
  if (!d.rol || !ROLES.includes(d.rol as Rol)) {
    return { ok: false, error: "Rol inválido." };
  }
  return { ok: true };
}
