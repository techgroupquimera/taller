import {
  GRADO_LABEL,
  GRADO_ABREV,
  type Miembro,
} from "@/lib/types";

/** Formatea un monto en bolivianos: 1500 → "Bs 1.500,00" */
export function formatBs(monto: number): string {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    currencyDisplay: "narrowSymbol",
  })
    .format(monto)
    .replace("BOB", "Bs")
    .replace("$b", "Bs");
}

/** Número simple con separadores es-BO. */
export function formatNumero(n: number): string {
  return new Intl.NumberFormat("es-BO").format(n);
}

/** Fecha legible: "12 de junio de 2026". Acepta ISO string o Date. */
export function formatFecha(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Fecha + hora: "12 jun 2026, 20:00". */
export function formatFechaHora(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Fecha corta: "12/06/2026". */
export function formatFechaCorta(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-BO");
}

export function gradoLabel(grado: number): string {
  return GRADO_LABEL[grado] ?? `${grado}°`;
}

export function gradoAbrev(grado: number): string {
  return GRADO_ABREV[grado] ?? `${grado}°`;
}

/** Nombre completo del hermano. */
export function nombreCompleto(m: Pick<Miembro, "nombres" | "apellidos">): string {
  return `${m.nombres} ${m.apellidos}`.trim();
}

/** Iniciales para avatares. */
export function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Periodo "2026-06" → "Junio 2026". */
export function formatPeriodo(periodo: string): string {
  const [y, m] = periodo.split("-");
  const meses = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
  ];
  const idx = parseInt(m ?? "1", 10) - 1;
  return `${meses[idx] ?? m} ${y}`;
}
