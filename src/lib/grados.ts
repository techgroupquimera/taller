/**
 * Acceso por grado en el escocismo (REAA IV–XXXIII).
 *
 * Regla del Supremo Consejo: un miembro de grado G puede ASISTIR y VER
 * cualquier tenida / acta / plancha de grado ≤ G. Ej.: un grado XIV ve IV, IX
 * y XIV; un grado XXXIII ve todo.
 *
 * Funciones PURAS (sin server-only ni repo) para que `logic.ts` y los tests las
 * usen libremente. El helper que lee el grado del usuario logueado vive en
 * `grados-server.ts` (server-only).
 */
import { GRADO_LABEL } from "@/lib/types";

/** Grados del escocismo que celebran tenidas/actas formales. */
export const GRADOS_ESCOCISMO = [4, 9, 14, 18, 24, 28, 30, 31, 32, 33] as const;

/** ¿Un miembro de grado `gMiembro` puede ver/asistir un documento de grado `gDoc`? */
export function puedeVerGrado(gMiembro: number, gDoc: number): boolean {
  return gDoc <= gMiembro;
}

/** Filtra una colección con campo `grado` dejando sólo lo visible para `gradoMax`. */
export function visiblePorGrado<T extends { grado?: number | null }>(
  items: T[],
  gradoMax: number,
): T[] {
  return items.filter((x) => puedeVerGrado(gradoMax, x.grado ?? 0));
}

/** Cuántos items quedaron ocultos por el filtro de grado (para avisos de UI). */
export function ocultosPorGrado<T extends { grado?: number | null }>(
  items: T[],
  gradoMax: number,
): number {
  return items.length - visiblePorGrado(items, gradoMax).length;
}

const ROMANOS: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

/** Convierte un entero a numeral romano. `gradoRomano(33)` → "XXXIII". */
export function gradoRomano(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return String(n);
  let resto = Math.floor(n);
  let out = "";
  for (const [valor, simbolo] of ROMANOS) {
    while (resto >= valor) {
      out += simbolo;
      resto -= valor;
    }
  }
  return out;
}

/** Etiqueta "IV° — Maestro Secreto" para un grado escocés. */
export function gradoCompleto(grado: number): string {
  const nombre = GRADO_LABEL[grado];
  const rom = grado >= 4 ? `${gradoRomano(grado)}°` : "";
  if (nombre && rom) return `${rom} — ${nombre}`;
  return nombre ?? (rom || `${grado}°`);
}
