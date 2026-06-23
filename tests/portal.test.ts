import { describe, it, expect } from "vitest";
import {
  fechaMs,
  ordenarPorFechaDesc,
  ultimasNoticias,
  destacarMasReciente,
  otrasPublicaciones,
  indicePorId,
  etiquetaAutor,
  parrafosDeContenido,
  nombreLargoLogia,
  descripcionPortada,
  recortar,
  descripcionNoticia,
} from "@/app/(public)/logic";
import type { Post } from "@/lib/types";

// ───────────────────────── Fábrica determinista de Post ─────────────────────────

function post(p: Partial<Post> & { id: string; fecha: string }): Post {
  return {
    logia_id: "L1",
    titulo: "Tenida ordinaria",
    slug: "tenida-ordinaria",
    extracto: null,
    contenido: null,
    portada_url: null,
    publicado: true,
    publico: true,
    autor_id: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Post;
}

// ───────────────────────── fechaMs ─────────────────────────

describe("fechaMs", () => {
  it("convierte una fecha ISO a milisegundos epoch", () => {
    expect(fechaMs("2026-06-07T00:00:00Z")).toBe(Date.parse("2026-06-07T00:00:00Z"));
  });
  it("null/undefined/vacío devuelven 0", () => {
    expect(fechaMs(null)).toBe(0);
    expect(fechaMs(undefined)).toBe(0);
    expect(fechaMs("")).toBe(0);
  });
  it("fecha inválida devuelve 0", () => {
    expect(fechaMs("no-es-fecha")).toBe(0);
  });
});

// ───────────────────────── ordenarPorFechaDesc ─────────────────────────

describe("ordenarPorFechaDesc", () => {
  const items = [
    { fecha: "2026-01-01", id: "a" },
    { fecha: "2026-06-01", id: "b" },
    { fecha: "2026-03-01", id: "c" },
  ];
  it("ordena de la más reciente a la más antigua", () => {
    expect(ordenarPorFechaDesc(items).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });
  it("no muta el arreglo original", () => {
    const copia = items.map((i) => i.id);
    ordenarPorFechaDesc(items);
    expect(items.map((i) => i.id)).toEqual(copia);
  });
  it("fechas inválidas/nulas van al final (cuentan como 0)", () => {
    const conNula = [
      { fecha: "no-fecha", id: "x" },
      { fecha: "2026-02-01", id: "y" },
    ];
    expect(ordenarPorFechaDesc(conNula).map((i) => i.id)).toEqual(["y", "x"]);
  });
  it("lista vacía devuelve vacío", () => {
    expect(ordenarPorFechaDesc([])).toEqual([]);
  });
});

// ───────────────────────── ultimasNoticias ─────────────────────────

describe("ultimasNoticias", () => {
  const items = [
    { fecha: "2026-01-01", id: "a" },
    { fecha: "2026-06-01", id: "b" },
    { fecha: "2026-03-01", id: "c" },
    { fecha: "2026-05-01", id: "d" },
  ];
  it("devuelve las n más recientes ordenadas", () => {
    expect(ultimasNoticias(items, 2).map((i) => i.id)).toEqual(["b", "d"]);
  });
  it("n mayor que el largo devuelve toda la lista ordenada", () => {
    expect(ultimasNoticias(items, 99).map((i) => i.id)).toEqual(["b", "d", "c", "a"]);
  });
  it("n = 0 devuelve vacío", () => {
    expect(ultimasNoticias(items, 0)).toEqual([]);
  });
  it("n negativo devuelve vacío", () => {
    expect(ultimasNoticias(items, -3)).toEqual([]);
  });
  it("lista vacía devuelve vacío", () => {
    expect(ultimasNoticias([], 3)).toEqual([]);
  });
});

// ───────────────────────── destacarMasReciente ─────────────────────────

describe("destacarMasReciente", () => {
  it("destaca la más reciente y el resto ordenado", () => {
    const items = [
      { fecha: "2026-01-01", id: "a" },
      { fecha: "2026-06-01", id: "b" },
      { fecha: "2026-03-01", id: "c" },
    ];
    const { destacado, resto } = destacarMasReciente(items);
    expect(destacado?.id).toBe("b");
    expect(resto.map((i) => i.id)).toEqual(["c", "a"]);
  });
  it("un solo elemento: destacado sin resto", () => {
    const { destacado, resto } = destacarMasReciente([{ fecha: "2026-01-01", id: "solo" }]);
    expect(destacado?.id).toBe("solo");
    expect(resto).toEqual([]);
  });
  it("lista vacía: destacado null y resto vacío", () => {
    const { destacado, resto } = destacarMasReciente([]);
    expect(destacado).toBeNull();
    expect(resto).toEqual([]);
  });
});

// ───────────────────────── otrasPublicaciones ─────────────────────────

describe("otrasPublicaciones", () => {
  const posts = [
    post({ id: "a", fecha: "2026-01-01" }),
    post({ id: "b", fecha: "2026-06-01" }),
    post({ id: "c", fecha: "2026-03-01" }),
    post({ id: "d", fecha: "2026-05-01" }),
  ];
  it("excluye el id indicado y limita a n, ordenado por fecha desc", () => {
    expect(otrasPublicaciones(posts, "b", 2).map((p) => p.id)).toEqual(["d", "c"]);
  });
  it("excluir un id inexistente no quita nada", () => {
    expect(otrasPublicaciones(posts, "zzz", 99).map((p) => p.id)).toEqual([
      "b",
      "d",
      "c",
      "a",
    ]);
  });
  it("n = 0 devuelve vacío", () => {
    expect(otrasPublicaciones(posts, "b", 0)).toEqual([]);
  });
});

// ───────────────────────── indicePorId ─────────────────────────

describe("indicePorId", () => {
  it("construye un Map id → item", () => {
    const map = indicePorId([
      { id: "m1", nombres: "Juan" },
      { id: "m2", nombres: "Ana" },
    ]);
    expect(map.get("m1")?.nombres).toBe("Juan");
    expect(map.get("m2")?.nombres).toBe("Ana");
    expect(map.size).toBe(2);
  });
  it("lista vacía devuelve mapa vacío", () => {
    expect(indicePorId([]).size).toBe(0);
  });
});

// ───────────────────────── etiquetaAutor ─────────────────────────

describe("etiquetaAutor", () => {
  const indice = indicePorId([
    { id: "m1", nombres: "José", apellidos: "Gutiérrez" },
    { id: "m2", nombres: "", apellidos: "" },
  ]);
  it("compone el tratamiento masónico Q∴H∴ con nombre y apellido", () => {
    expect(etiquetaAutor({ autor_id: "m1" }, indice)).toBe("Q∴H∴ José Gutiérrez");
  });
  it("post sin autor devuelve null", () => {
    expect(etiquetaAutor({ autor_id: null }, indice)).toBeNull();
  });
  it("autor no encontrado en el índice devuelve null", () => {
    expect(etiquetaAutor({ autor_id: "fantasma" }, indice)).toBeNull();
  });
  it("miembro con nombre vacío devuelve null", () => {
    expect(etiquetaAutor({ autor_id: "m2" }, indice)).toBeNull();
  });
});

// ───────────────────────── parrafosDeContenido ─────────────────────────

describe("parrafosDeContenido", () => {
  it("separa por líneas en blanco y recorta", () => {
    const txt = "Primer párrafo.\n\nSegundo párrafo.\n\nTercero.";
    expect(parrafosDeContenido(txt)).toEqual([
      "Primer párrafo.",
      "Segundo párrafo.",
      "Tercero.",
    ]);
  });
  it("también separa por saltos simples", () => {
    expect(parrafosDeContenido("Uno\nDos")).toEqual(["Uno", "Dos"]);
  });
  it("descarta líneas vacías y espacios sobrantes", () => {
    expect(parrafosDeContenido("  Hola  \n\n\n  \n Mundo ")).toEqual(["Hola", "Mundo"]);
  });
  it("null/undefined/vacío devuelven arreglo vacío", () => {
    expect(parrafosDeContenido(null)).toEqual([]);
    expect(parrafosDeContenido(undefined)).toEqual([]);
    expect(parrafosDeContenido("")).toEqual([]);
  });
});

// ───────────────────────── nombreLargoLogia ─────────────────────────

describe("nombreLargoLogia", () => {
  it("compone con nombre y número", () => {
    expect(nombreLargoLogia({ nombre: "Luz del Oriente", numero: 7 })).toBe(
      "Resp∴ Log∴ Luz del Oriente N° 7",
    );
  });
  it("sin número omite el sufijo N°", () => {
    expect(nombreLargoLogia({ nombre: "Estrella", numero: null })).toBe(
      "Resp∴ Log∴ Estrella",
    );
  });
  it("logia null usa el fallback por defecto", () => {
    expect(nombreLargoLogia(null)).toBe("Resp∴ Log∴ Luz del Oriente");
  });
  it("respeta el fallback personalizado", () => {
    expect(nombreLargoLogia(null, "Acacia")).toBe("Resp∴ Log∴ Acacia");
  });
});

// ───────────────────────── descripcionPortada ─────────────────────────

describe("descripcionPortada", () => {
  it("usa los datos de la logia provista", () => {
    const d = descripcionPortada({
      nombre: "Acacia",
      numero: 3,
      oriente: "La Paz",
      lema: "Sabiduría, Fuerza, Belleza",
    });
    expect(d).toContain("Resp∴ Log∴ Acacia");
    expect(d).toContain("Oriente de La Paz");
    expect(d).toContain("Sabiduría, Fuerza, Belleza.");
  });
  it("logia null cae a valores por defecto de la Luz del Oriente", () => {
    const d = descripcionPortada(null);
    expect(d).toContain("Luz del Oriente");
    expect(d).toContain("Santa Cruz de la Sierra");
    expect(d).toContain("Ciencia, Justicia, Trabajo.");
  });
});

// ───────────────────────── recortar ─────────────────────────

describe("recortar", () => {
  it("texto más corto que el máximo se devuelve intacto (recortado de espacios)", () => {
    expect(recortar("  hola  ", 10)).toBe("hola");
  });
  it("texto igual al máximo no se trunca", () => {
    expect(recortar("12345", 5)).toBe("12345");
  });
  it("texto más largo se trunca y agrega elipsis", () => {
    const out = recortar("abcdefghij", 5);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(5);
  });
});

// ───────────────────────── descripcionNoticia ─────────────────────────

describe("descripcionNoticia", () => {
  it("usa el extracto cuando existe", () => {
    expect(
      descripcionNoticia({ extracto: "Resumen breve.", contenido: "Cuerpo largo." }),
    ).toBe("Resumen breve.");
  });
  it("deriva del primer párrafo del contenido si no hay extracto", () => {
    expect(
      descripcionNoticia({ extracto: null, contenido: "Primer párrafo.\n\nSegundo." }),
    ).toBe("Primer párrafo.");
  });
  it("extracto en blanco se ignora y usa el contenido", () => {
    expect(
      descripcionNoticia({ extracto: "   ", contenido: "Cuerpo." }),
    ).toBe("Cuerpo.");
  });
  it("sin extracto ni contenido devuelve el texto por defecto", () => {
    expect(descripcionNoticia({ extracto: null, contenido: null })).toBe(
      "Publicación de la Logia.",
    );
  });
  it("respeta el máximo y trunca con elipsis", () => {
    const largo = "x".repeat(300);
    const out = descripcionNoticia({ extracto: largo, contenido: null }, 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out.endsWith("…")).toBe(true);
  });
});
