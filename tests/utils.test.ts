import { describe, it, expect } from "vitest";
import { slugify, cn, shortId } from "@/lib/utils";

describe("slugify", () => {
  it("quita acentos y respeta letras base", () => {
    expect(slugify("Pasó al Oriente")).toBe("paso-al-oriente");
    expect(slugify("Cámara de Reflexión")).toBe("camara-de-reflexion");
  });

  it("pasa todo a minúsculas", () => {
    expect(slugify("LUZ DEL ORIENTE")).toBe("luz-del-oriente");
  });

  it("colapsa espacios múltiples en un solo guion", () => {
    expect(slugify("Tronco   de    Beneficencia")).toBe("tronco-de-beneficencia");
  });

  it("recorta espacios al inicio y al final", () => {
    expect(slugify("   Plancha de quite   ")).toBe("plancha-de-quite");
  });

  it("elimina símbolos no permitidos", () => {
    expect(slugify("¡Tenida #1 (magna)!")).toBe("tenida-1-magna");
    expect(slugify("Óbolo: 100% pagado")).toBe("obolo-100-pagado");
  });

  it("convierte la ñ en n (pierde el diacrítico de la tilde)", () => {
    // NFD descompone ñ en n + ◌̃ y la tilde se elimina como marca combinante.
    expect(slugify("Año Masónico")).toBe("ano-masonico");
    expect(slugify("Compañero")).toBe("companero");
  });

  it("no deja guiones duplicados aunque haya símbolos contiguos", () => {
    expect(slugify("Logia -- N° 7")).toBe("logia-n-7");
  });

  it("conserva números y guiones simples ya existentes", () => {
    expect(slugify("periodo 2025-2026")).toBe("periodo-2025-2026");
  });
});

describe("cn", () => {
  it("fusiona varias clases en una sola cadena", () => {
    expect(cn("p-2", "text-midnight")).toBe("p-2 text-midnight");
  });

  it("resuelve conflictos de Tailwind dejando la última clase", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-sm", "text-lg")).toBe("text-lg");
  });

  it("ignora valores falsy (condicionales)", () => {
    const activo = false;
    const grande = true;
    expect(cn("p-2", activo && "bg-gold", grande && "p-4")).toBe("p-4");
  });

  it("acepta arrays y objetos como clsx", () => {
    expect(cn(["rounded", "border"], { hidden: false, block: true })).toBe(
      "rounded border block",
    );
  });

  it("sin argumentos devuelve cadena vacía", () => {
    expect(cn()).toBe("");
  });
});

describe("shortId", () => {
  it("usa el prefijo por defecto 'id'", () => {
    expect(shortId()).toMatch(/^id_[0-9a-z]+$/);
  });

  it("respeta el prefijo proporcionado", () => {
    expect(shortId("miembro")).toMatch(/^miembro_[0-9a-z]+$/);
    expect(shortId("obolo").startsWith("obolo_")).toBe(true);
  });

  it("tiene forma '<prefijo>_<base36>' con sufijo no vacío", () => {
    const id = shortId("tenida");
    const partes = id.split("_");
    expect(partes[0]).toBe("tenida");
    expect(partes.length).toBe(2);
    expect(partes[1].length).toBeGreaterThan(0);
    // base36: solo dígitos y letras minúsculas
    expect(partes[1]).toMatch(/^[0-9a-z]+$/);
  });
});
