import { describe, it, expect } from "vitest";
import { formatBs, gradoLabel, nombreCompleto, iniciales, formatPeriodo } from "@/lib/format";

describe("format (smoke de fundación)", () => {
  it("formatea bolivianos con símbolo Bs", () => {
    expect(formatBs(150)).toContain("Bs");
    expect(formatBs(150)).toContain("150");
  });
  it("etiqueta grados simbólicos", () => {
    expect(gradoLabel(1)).toBe("Aprendiz");
    expect(gradoLabel(3)).toBe("Maestro");
  });
  it("arma nombre completo e iniciales", () => {
    expect(nombreCompleto({ nombres: "Carlos", apellidos: "Ramírez" })).toBe("Carlos Ramírez");
    expect(iniciales("Carlos Ramírez")).toBe("CR");
  });
  it("formatea periodo AAAA-MM", () => {
    expect(formatPeriodo("2026-06")).toBe("Junio 2026");
  });
});
