import { describe, it, expect } from "vitest";
import {
  REQUISITOS,
  SECUENCIA_ESCOCISMO,
  gradoSiguiente,
  evaluarElegibilidad,
  type HistorialMiembro,
} from "@/lib/promocion";

const base: HistorialMiembro = {
  grado: 4,
  mesesEnGradoActual: 0,
  asistenciasContadas: 0,
  balaustradasContadas: 0,
  tieneOficialidad: false,
};

describe("secuencia de grados", () => {
  it("gradoSiguiente avanza por la secuencia del escocismo", () => {
    expect(gradoSiguiente(3)).toBe(4);
    expect(gradoSiguiente(4)).toBe(9);
    expect(gradoSiguiente(14)).toBe(18);
    expect(gradoSiguiente(32)).toBe(33);
    expect(gradoSiguiente(33)).toBeNull();
  });

  it("un grado intermedio salta al siguiente de la secuencia", () => {
    expect(gradoSiguiente(5)).toBe(9);
    expect(gradoSiguiente(20)).toBe(24);
  });

  it("hay una regla por cada salto de la secuencia (salvo el 3→4 inicial cubierto)", () => {
    const destinos = REQUISITOS.map((r) => r.gradoDestino);
    for (const g of SECUENCIA_ESCOCISMO) {
      if (g === 3) continue;
      expect(destinos, `falta regla para grado ${g}`).toContain(g);
    }
  });
});

describe("evaluarElegibilidad", () => {
  it("4° requiere 12 meses de Maestro: no cumple con 11, cumple con 12", () => {
    const r11 = evaluarElegibilidad({ ...base, grado: 3, mesesEnGradoActual: 11 });
    expect(r11.gradoSiguiente).toBe(4);
    expect(r11.elegible).toBe(false);

    const r12 = evaluarElegibilidad({ ...base, grado: 3, mesesEnGradoActual: 12 });
    expect(r12.elegible).toBe(true);
  });

  it("9° requiere 12 asistencias y oficialidad", () => {
    const insuf = evaluarElegibilidad({ ...base, grado: 4, asistenciasContadas: 11, tieneOficialidad: true });
    expect(insuf.gradoSiguiente).toBe(9);
    expect(insuf.elegible).toBe(false);
    expect(insuf.faltantes.some((f) => f.includes("asistencia"))).toBe(true);

    const ok = evaluarElegibilidad({ ...base, grado: 4, asistenciasContadas: 12, tieneOficialidad: true });
    expect(ok.elegible).toBe(true);
  });

  it("14° requiere 6 balaustradas además de asistencias y oficialidad", () => {
    const sinBalaustradas = evaluarElegibilidad({
      grado: 9, mesesEnGradoActual: 60, asistenciasContadas: 20, balaustradasContadas: 5, tieneOficialidad: true,
    });
    expect(sinBalaustradas.gradoSiguiente).toBe(14);
    expect(sinBalaustradas.elegible).toBe(false);
    expect(sinBalaustradas.faltantes.some((f) => f.includes("balaustrada"))).toBe(true);

    const ok = evaluarElegibilidad({
      grado: 9, mesesEnGradoActual: 60, asistenciasContadas: 20, balaustradasContadas: 6, tieneOficialidad: true,
    });
    expect(ok.elegible).toBe(true);
  });

  it("el grado 33 no tiene grado siguiente", () => {
    const r = evaluarElegibilidad({ ...base, grado: 33 });
    expect(r.gradoSiguiente).toBeNull();
    expect(r.elegible).toBe(false);
  });

  it("siempre devuelve la descripción textual de la regla", () => {
    const r = evaluarElegibilidad({ ...base, grado: 14, asistenciasContadas: 100, tieneOficialidad: true, mesesEnGradoActual: 200 });
    expect(r.descripcion.length).toBeGreaterThan(0);
    expect(r.chequeos.length).toBeGreaterThan(0);
  });
});
