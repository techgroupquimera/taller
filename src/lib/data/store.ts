/**
 * Store en memoria para MODO DEMO. Mantiene colecciones mutables seedadas.
 * NOTA: en serverless el estado se reinicia entre requests fríos; suficiente
 * para demostración. La persistencia real es Supabase (ver repo.ts).
 */
import * as seed from "@/lib/data/seed";

export type TableName =
  | "logia"
  | "miembro"
  | "oficio"
  | "tenida"
  | "asistencia"
  | "obolo"
  | "movimiento"
  | "plancha"
  | "acta"
  | "certificado"
  | "post"
  | "recordatorio";

type Store = Record<TableName, Record<string, unknown>[]>;

// Clonado para que las mutaciones demo no alteren el seed original.
function clone<T>(arr: T[]): T[] {
  return JSON.parse(JSON.stringify(arr));
}

// Singleton entre módulos durante el ciclo de vida del proceso.
const g = globalThis as unknown as { __tallerStore?: Store };

export function store(): Store {
  if (!g.__tallerStore) {
    g.__tallerStore = {
      logia: clone([seed.logia]),
      miembro: clone(seed.miembros),
      oficio: clone(seed.oficios),
      tenida: clone(seed.tenidas),
      asistencia: clone(seed.asistencias),
      obolo: clone(seed.obolos),
      movimiento: clone(seed.movimientos),
      plancha: clone(seed.planchas),
      acta: clone(seed.actas),
      certificado: clone(seed.certificados),
      post: clone(seed.posts),
      recordatorio: clone(seed.recordatorios),
    } as unknown as Store;
  }
  return g.__tallerStore;
}

export const DEMO_LOGIA_ID = seed.LOGIA_ID;
