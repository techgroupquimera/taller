import { describe, it, expect } from "vitest";
import {
  formatBs,
  formatNumero,
  formatFecha,
  formatFechaHora,
  formatFechaCorta,
  gradoLabel,
  gradoAbrev,
  nombreCompleto,
  iniciales,
  formatPeriodo,
} from "@/lib/format";

/**
 * Tests de núcleo del módulo de formato (@/lib/format).
 *
 * Filosofía: deterministas y robustos ante variaciones de ICU. Para los helpers
 * de dominio puro (grados, nombre, iniciales, periodo) se afirma el valor exacto.
 * Para los basados en Intl (Bs, número, fechas) se afirma sobre propiedades
 * estructurales estables (símbolo "Bs", presencia de cifras, separadores,
 * sentinela "—") en lugar de la cadena localizada completa.
 */

describe("formatBs", () => {
  it("usa el símbolo Bs y nunca deja el código BOB/$b", () => {
    const s = formatBs(1500);
    expect(s).toContain("Bs");
    expect(s).not.toContain("BOB");
    expect(s).not.toContain("$b");
  });

  it("formatea un entero con separador de miles y dos decimales", () => {
    const s = formatBs(1500);
    // "Bs 1.500,00" — punto como separador de miles, coma decimal.
    expect(s).toContain("1.500");
    expect(s).toMatch(/,00\b/);
  });

  it("conserva decimales reales", () => {
    const s = formatBs(1234.5);
    expect(s).toContain("1.234");
    expect(s).toMatch(/,50\b/);
  });

  it("formatea el cero como Bs 0,00", () => {
    const s = formatBs(0);
    expect(s).toContain("Bs");
    expect(s).toContain("0");
    expect(s).toMatch(/,00\b/);
  });

  it("formatea montos grandes con múltiples grupos de miles", () => {
    const s = formatBs(1234567);
    expect(s).toContain("1.234.567");
  });

  it("conserva el signo en montos negativos", () => {
    const s = formatBs(-50);
    expect(s).toContain("-");
    expect(s).toContain("50");
    expect(s).toContain("Bs");
  });

  it("redondea a dos decimales", () => {
    const s = formatBs(10.005);
    // Redondeo de Intl a 2 decimales: termina en ,00 o ,01 según binario,
    // pero siempre con exactamente dos dígitos decimales.
    expect(s).toMatch(/,\d{2}\b/);
  });
});

describe("formatNumero", () => {
  it("formatea enteros pequeños sin separador", () => {
    expect(formatNumero(7)).toBe("7");
  });

  it("agrupa miles con punto (es-BO)", () => {
    expect(formatNumero(1234567)).toBe("1.234.567");
  });

  it("formatea el cero", () => {
    expect(formatNumero(0)).toBe("0");
  });

  it("preserva el signo negativo", () => {
    expect(formatNumero(-42)).toContain("42");
    expect(formatNumero(-42)).toContain("-");
  });
});

describe("formatFecha", () => {
  it("retorna — para null", () => {
    expect(formatFecha(null)).toBe("—");
  });

  it("retorna — para undefined", () => {
    expect(formatFecha(undefined)).toBe("—");
  });

  it("retorna — para cadena vacía (falsy)", () => {
    expect(formatFecha("")).toBe("—");
  });

  it("retorna — para fecha inválida", () => {
    expect(formatFecha("no-es-fecha")).toBe("—");
  });

  it("formatea un ISO válido con mes en palabra y año completo", () => {
    const s = formatFecha("2026-06-12T20:00:00");
    expect(s).toContain("2026");
    expect(s).toMatch(/junio/i);
    expect(s).toContain("12");
  });

  it("acepta un objeto Date", () => {
    const s = formatFecha(new Date("2026-01-01T12:00:00"));
    expect(s).toContain("2026");
    expect(s).toMatch(/enero/i);
  });
});

describe("formatFechaHora", () => {
  it("retorna — para null", () => {
    expect(formatFechaHora(null)).toBe("—");
  });

  it("retorna — para undefined", () => {
    expect(formatFechaHora(undefined)).toBe("—");
  });

  it("retorna — para fecha inválida", () => {
    expect(formatFechaHora("xxxx")).toBe("—");
  });

  it("formatea un ISO válido incluyendo año y mes abreviado", () => {
    const s = formatFechaHora("2026-06-12T20:00:00");
    expect(s).toContain("2026");
    expect(s).toMatch(/jun/i);
    expect(s).toContain("12");
  });

  it("incluye la hora (dos dígitos)", () => {
    const s = formatFechaHora("2026-06-12T08:05:00");
    expect(s).toMatch(/\d{2}:\d{2}/);
  });

  it("acepta un objeto Date", () => {
    const s = formatFechaHora(new Date("2026-12-31T23:59:00"));
    expect(s).toContain("2026");
    expect(s).toMatch(/dic/i);
  });
});

describe("formatFechaCorta", () => {
  it("retorna — para null", () => {
    expect(formatFechaCorta(null)).toBe("—");
  });

  it("retorna — para undefined", () => {
    expect(formatFechaCorta(undefined)).toBe("—");
  });

  it("retorna — para fecha inválida", () => {
    expect(formatFechaCorta("???")).toBe("—");
  });

  it("formatea un ISO válido como dd/mm/aaaa", () => {
    const s = formatFechaCorta("2026-06-12T20:00:00");
    expect(s).toContain("2026");
    expect(s).toContain("12");
    // Separadores con barra y el componente de mes (6) presente.
    expect(s).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
  });

  it("acepta un objeto Date", () => {
    const s = formatFechaCorta(new Date("2026-06-12T20:00:00"));
    expect(s).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    expect(s).toContain("2026");
  });
});

describe("gradoLabel", () => {
  it("etiqueta los tres grados simbólicos", () => {
    expect(gradoLabel(1)).toBe("Aprendiz");
    expect(gradoLabel(2)).toBe("Compañero");
    expect(gradoLabel(3)).toBe("Maestro");
  });

  it("etiqueta los grados del escocismo IV–XXXIII", () => {
    expect(gradoLabel(18)).toBe("Soberano Príncipe Rosacruz");
    expect(gradoLabel(33)).toBe("Soberano Gran Inspector General");
  });

  it("hace fallback a 'N°' fuera de rango conocido", () => {
    expect(gradoLabel(0)).toBe("0°");
    expect(gradoLabel(99)).toBe("99°");
  });
});

describe("gradoAbrev", () => {
  it("abrevia los tres grados simbólicos", () => {
    expect(gradoAbrev(1)).toBe("Apr∴");
    expect(gradoAbrev(2)).toBe("Comp∴");
    expect(gradoAbrev(3)).toBe("M∴M∴");
  });

  it("abrevia el escocismo con numeral romano", () => {
    expect(gradoAbrev(4)).toBe("IV°");
    expect(gradoAbrev(30)).toBe("XXX°");
  });

  it("hace fallback a 'N°' fuera de rango conocido", () => {
    expect(gradoAbrev(0)).toBe("0°");
    expect(gradoAbrev(99)).toBe("99°");
  });
});

describe("nombreCompleto", () => {
  it("une nombres y apellidos con un espacio", () => {
    expect(nombreCompleto({ nombres: "Carlos", apellidos: "Ramírez" })).toBe(
      "Carlos Ramírez",
    );
  });

  it("recorta espacios cuando falta el apellido", () => {
    expect(nombreCompleto({ nombres: "Carlos", apellidos: "" })).toBe("Carlos");
  });

  it("recorta espacios cuando falta el nombre", () => {
    expect(nombreCompleto({ nombres: "", apellidos: "Ramírez" })).toBe(
      "Ramírez",
    );
  });
});

describe("iniciales", () => {
  it("toma una inicial de un solo nombre", () => {
    expect(iniciales("Carlos")).toBe("C");
  });

  it("toma dos iniciales en mayúscula de dos palabras", () => {
    expect(iniciales("Carlos Ramírez")).toBe("CR");
  });

  it("usa solo las dos primeras palabras", () => {
    expect(iniciales("Juan Carlos Pérez Soto")).toBe("JC");
  });

  it("ignora espacios extra (cadena vacía → '')", () => {
    expect(iniciales("   ")).toBe("");
  });

  it("colapsa espacios múltiples entre palabras", () => {
    expect(iniciales("Ana   Beltrán")).toBe("AB");
  });
});

describe("formatPeriodo", () => {
  it("convierte AAAA-MM a 'Mes AAAA'", () => {
    expect(formatPeriodo("2026-06")).toBe("Junio 2026");
  });

  it("maneja enero (mes 01)", () => {
    expect(formatPeriodo("2026-01")).toBe("Enero 2026");
  });

  it("maneja diciembre (mes 12)", () => {
    expect(formatPeriodo("2025-12")).toBe("Diciembre 2025");
  });

  it("maneja un mes intermedio", () => {
    expect(formatPeriodo("2024-09")).toBe("Septiembre 2024");
  });
});
