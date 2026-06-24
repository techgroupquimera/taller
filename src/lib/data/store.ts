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
  | "recordatorio"
  // ── escocismo (Supremo Consejo IV–XXXIII) ──
  | "cuerpo"
  | "taller"
  | "miembro_taller"
  | "miembro_ficha"
  | "miembro_hijo"
  | "miembro_estudio"
  | "registro_simbolismo"
  | "cargo_simbolismo"
  | "registro_york"
  | "cargo_york"
  | "registro_escocismo"
  | "cargo_escocismo"
  | "balaustrada"
  | "cargo_cuerpo"
  | "cuestionario_liturgico";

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
      cuerpo: clone(seed.cuerpos),
      taller: clone(seed.talleres),
      miembro_taller: clone(seed.miembroTalleres),
      miembro_ficha: clone(seed.fichas),
      miembro_hijo: clone(seed.hijos),
      miembro_estudio: clone(seed.estudios),
      registro_simbolismo: clone(seed.registrosSimbolismo),
      cargo_simbolismo: clone(seed.cargosSimbolismo),
      registro_york: clone(seed.registrosYork),
      cargo_york: clone(seed.cargosYork),
      registro_escocismo: clone(seed.registrosEscocismo),
      cargo_escocismo: clone(seed.cargosEscocismo),
      balaustrada: clone(seed.balaustradas),
      cargo_cuerpo: clone(seed.cargosCuerpo),
      cuestionario_liturgico: clone(seed.cuestionarios),
    } as unknown as Store;
  }
  return g.__tallerStore;
}

export const DEMO_LOGIA_ID = seed.LOGIA_ID;
