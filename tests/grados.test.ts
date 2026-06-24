import { describe, it, expect } from "vitest";
import {
  GRADOS_ESCOCISMO,
  puedeVerGrado,
  visiblePorGrado,
  ocultosPorGrado,
  gradoRomano,
  gradoCompleto,
} from "@/lib/grados";
import { GRADO_LABEL, GRADO_ABREV } from "@/lib/types";

describe("acceso por grado", () => {
  it("un grado ve documentos de grado igual o menor", () => {
    expect(puedeVerGrado(14, 4)).toBe(true);
    expect(puedeVerGrado(14, 14)).toBe(true);
    expect(puedeVerGrado(14, 18)).toBe(false);
    expect(puedeVerGrado(33, 33)).toBe(true);
  });

  it("el grado XXXIII ve todo el escocismo", () => {
    for (const g of GRADOS_ESCOCISMO) expect(puedeVerGrado(33, g)).toBe(true);
  });

  it("visiblePorGrado filtra correctamente", () => {
    const items = [{ grado: 4 }, { grado: 9 }, { grado: 18 }, { grado: 33 }];
    expect(visiblePorGrado(items, 9).map((x) => x.grado)).toEqual([4, 9]);
    expect(visiblePorGrado(items, 33)).toHaveLength(4);
    expect(visiblePorGrado(items, 3)).toHaveLength(0);
  });

  it("ocultosPorGrado cuenta lo no visible", () => {
    const items = [{ grado: 4 }, { grado: 18 }, { grado: 30 }];
    expect(ocultosPorGrado(items, 18)).toBe(1);
    expect(ocultosPorGrado(items, 33)).toBe(0);
  });

  it("items sin grado se tratan como grado 0 (visibles para todos)", () => {
    expect(visiblePorGrado([{ grado: null }], 4)).toHaveLength(1);
  });
});

describe("numerales romanos", () => {
  it("convierte enteros a romano", () => {
    expect(gradoRomano(4)).toBe("IV");
    expect(gradoRomano(9)).toBe("IX");
    expect(gradoRomano(14)).toBe("XIV");
    expect(gradoRomano(18)).toBe("XVIII");
    expect(gradoRomano(30)).toBe("XXX");
    expect(gradoRomano(33)).toBe("XXXIII");
  });

  it("gradoCompleto combina romano y nombre", () => {
    expect(gradoCompleto(4)).toBe("IV° — Maestro Secreto");
    expect(gradoCompleto(33)).toBe("XXXIII° — Soberano Gran Inspector General");
    expect(gradoCompleto(1)).toBe("Aprendiz");
  });
});

describe("etiquetas de grado IV–XXXIII", () => {
  it("todos los grados 1..33 tienen label y abreviatura", () => {
    for (let g = 1; g <= 33; g++) {
      expect(GRADO_LABEL[g], `label grado ${g}`).toBeTruthy();
      expect(GRADO_ABREV[g], `abrev grado ${g}`).toBeTruthy();
    }
  });

  it("mantiene los grados simbólicos 1–3 intactos", () => {
    expect(GRADO_LABEL[1]).toBe("Aprendiz");
    expect(GRADO_LABEL[2]).toBe("Compañero");
    expect(GRADO_LABEL[3]).toBe("Maestro");
  });

  it("nombres clave del escocismo coinciden con el doc del cliente", () => {
    expect(GRADO_LABEL[4]).toBe("Maestro Secreto");
    expect(GRADO_LABEL[18]).toBe("Soberano Príncipe Rosacruz");
    expect(GRADO_LABEL[30]).toBe("Caballero Kadosch");
    expect(GRADO_LABEL[33]).toBe("Soberano Gran Inspector General");
  });
});
