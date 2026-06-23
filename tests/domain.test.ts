import { describe, it, expect } from "vitest";
import {
  ROL_LABEL,
  GRADO_LABEL,
  GRADO_ABREV,
  ESTADO_MIEMBRO_LABEL,
  TIPO_TENIDA_LABEL,
  ESTADO_OBOLO_LABEL,
  ESTADO_PLANCHA_LABEL,
  ESTADO_ACTA_LABEL,
  CARGOS,
} from "@/lib/types";
import type {
  Rol,
  EstadoMiembro,
  TipoTenida,
  EstadoObolo,
  EstadoPlancha,
  EstadoActa,
} from "@/lib/types";

/**
 * TEST DE NÚCLEO — contrato del dominio (@/lib/types).
 *
 * Garantiza que cada valor de cada enumeración del modelo masónico tenga su
 * etiqueta de UI correspondiente, que los grados simbólicos 1–3 estén cubiertos
 * y que el cuadro lógico incluya las dignidades esenciales del Taller.
 */

// Valores canónicos de cada unión declarada en el contrato.
const ROLES: Rol[] = [
  "admin",
  "venerable",
  "secretario",
  "tesorero",
  "orador",
  "hospitalario",
  "hermano",
];

const ESTADOS_MIEMBRO: EstadoMiembro[] = [
  "activo",
  "sueno",
  "plancha_quite",
  "irradiado",
  "honorario",
  "fallecido",
];

const TIPOS_TENIDA: TipoTenida[] = [
  "ordinaria",
  "extraordinaria",
  "blanca",
  "magna",
  "funebre",
  "aniversario",
];

const ESTADOS_OBOLO: EstadoObolo[] = ["pendiente", "pagado", "mora", "exento"];

const ESTADOS_PLANCHA: EstadoPlancha[] = [
  "borrador",
  "presentada",
  "aprobada",
  "archivada",
];

const ESTADOS_ACTA: EstadoActa[] = ["borrador", "revision", "aprobada"];

/** Verifica que cada clave del mapa tenga una etiqueta legible y no vacía. */
function etiquetaValida(label: string | undefined): boolean {
  return typeof label === "string" && label.trim().length > 0;
}

describe("dominio — etiquetas de enumeraciones (@/lib/types)", () => {
  describe("ROL_LABEL", () => {
    it.each(ROLES)("cubre el rol %s", (rol) => {
      expect(ROL_LABEL[rol]).toBeDefined();
      expect(etiquetaValida(ROL_LABEL[rol])).toBe(true);
    });

    it("no tiene claves de más respecto a los roles declarados", () => {
      expect(Object.keys(ROL_LABEL).sort()).toEqual([...ROLES].sort());
    });
  });

  describe("ESTADO_MIEMBRO_LABEL", () => {
    it.each(ESTADOS_MIEMBRO)("cubre el estado de miembro %s", (estado) => {
      expect(ESTADO_MIEMBRO_LABEL[estado]).toBeDefined();
      expect(etiquetaValida(ESTADO_MIEMBRO_LABEL[estado])).toBe(true);
    });

    it("no tiene claves de más", () => {
      expect(Object.keys(ESTADO_MIEMBRO_LABEL).sort()).toEqual(
        [...ESTADOS_MIEMBRO].sort(),
      );
    });
  });

  describe("TIPO_TENIDA_LABEL", () => {
    it.each(TIPOS_TENIDA)("cubre el tipo de tenida %s", (tipo) => {
      expect(TIPO_TENIDA_LABEL[tipo]).toBeDefined();
      expect(etiquetaValida(TIPO_TENIDA_LABEL[tipo])).toBe(true);
    });

    it("no tiene claves de más", () => {
      expect(Object.keys(TIPO_TENIDA_LABEL).sort()).toEqual(
        [...TIPOS_TENIDA].sort(),
      );
    });
  });

  describe("ESTADO_OBOLO_LABEL", () => {
    it.each(ESTADOS_OBOLO)("cubre el estado de óbolo %s", (estado) => {
      expect(ESTADO_OBOLO_LABEL[estado]).toBeDefined();
      expect(etiquetaValida(ESTADO_OBOLO_LABEL[estado])).toBe(true);
    });

    it("no tiene claves de más", () => {
      expect(Object.keys(ESTADO_OBOLO_LABEL).sort()).toEqual(
        [...ESTADOS_OBOLO].sort(),
      );
    });
  });

  describe("ESTADO_PLANCHA_LABEL", () => {
    it.each(ESTADOS_PLANCHA)("cubre el estado de plancha %s", (estado) => {
      expect(ESTADO_PLANCHA_LABEL[estado]).toBeDefined();
      expect(etiquetaValida(ESTADO_PLANCHA_LABEL[estado])).toBe(true);
    });

    it("no tiene claves de más", () => {
      expect(Object.keys(ESTADO_PLANCHA_LABEL).sort()).toEqual(
        [...ESTADOS_PLANCHA].sort(),
      );
    });
  });

  describe("ESTADO_ACTA_LABEL", () => {
    it.each(ESTADOS_ACTA)("cubre el estado de acta %s", (estado) => {
      expect(ESTADO_ACTA_LABEL[estado]).toBeDefined();
      expect(etiquetaValida(ESTADO_ACTA_LABEL[estado])).toBe(true);
    });

    it("no tiene claves de más", () => {
      expect(Object.keys(ESTADO_ACTA_LABEL).sort()).toEqual(
        [...ESTADOS_ACTA].sort(),
      );
    });
  });
});

describe("dominio — grados simbólicos 1–3", () => {
  it.each([1, 2, 3])("GRADO_LABEL cubre el grado %i", (grado) => {
    expect(GRADO_LABEL[grado]).toBeDefined();
    expect(etiquetaValida(GRADO_LABEL[grado])).toBe(true);
  });

  it.each([1, 2, 3])("GRADO_ABREV cubre el grado %i", (grado) => {
    expect(GRADO_ABREV[grado]).toBeDefined();
    expect(etiquetaValida(GRADO_ABREV[grado])).toBe(true);
  });

  it("nombra los tres grados simbólicos esperados", () => {
    expect(GRADO_LABEL[1]).toBe("Aprendiz");
    expect(GRADO_LABEL[2]).toBe("Compañero");
    expect(GRADO_LABEL[3]).toBe("Maestro");
  });
});

describe("dominio — cuadro lógico (CARGOS)", () => {
  it.each([
    "Venerable Maestro",
    "Tesorero",
    "Secretario",
    "Primer Vigilante",
  ])("incluye la dignidad %s", (cargo) => {
    expect(CARGOS).toContain(cargo);
  });

  it("es una lista no vacía y sin duplicados", () => {
    expect(CARGOS.length).toBeGreaterThan(0);
    expect(new Set(CARGOS).size).toBe(CARGOS.length);
  });
});
