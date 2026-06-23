import { describe, it, expect } from "vitest";
import {
  FILTROS_BLOG,
  FILTRO_BLOG_LABEL,
  parseFiltro,
  ordenarPosts,
  filtrarPosts,
  contarPosts,
  conteoPorFiltro,
  slugEfectivo,
  slugDisponible,
  slugUnico,
  contarPalabras,
  tiempoLecturaMin,
  resumenVistaPrevia,
  urlPublica,
} from "@/app/(app)/blog/logic";
import type { Post } from "@/lib/types";

// ───────────────────────── Fábrica determinista ─────────────────────────

function post(p: Partial<Post> & { id: string }): Post {
  return {
    logia_id: "L1",
    titulo: "Entrada",
    slug: "entrada",
    extracto: null,
    contenido: null,
    portada_url: null,
    publicado: false,
    publico: false,
    autor_id: null,
    fecha: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Post;
}

// ───────────────────────── Constantes / etiquetas ─────────────────────────

describe("FILTROS_BLOG / FILTRO_BLOG_LABEL", () => {
  it("contiene los tres filtros en orden de presentación", () => {
    expect(FILTROS_BLOG).toEqual(["todas", "publicadas", "borradores"]);
  });
  it("cada filtro tiene etiqueta legible en es-BO", () => {
    expect(FILTRO_BLOG_LABEL.todas).toBe("Todas");
    expect(FILTRO_BLOG_LABEL.publicadas).toBe("Publicadas");
    expect(FILTRO_BLOG_LABEL.borradores).toBe("Borradores");
  });
});

// ───────────────────────── parseFiltro ─────────────────────────

describe("parseFiltro", () => {
  it("reconoce valores válidos", () => {
    expect(parseFiltro("publicadas")).toBe("publicadas");
    expect(parseFiltro("borradores")).toBe("borradores");
    expect(parseFiltro("todas")).toBe("todas");
  });
  it("valores desconocidos/nulos caen en 'todas'", () => {
    expect(parseFiltro(undefined)).toBe("todas");
    expect(parseFiltro(null)).toBe("todas");
    expect(parseFiltro("")).toBe("todas");
    expect(parseFiltro("cualquiera")).toBe("todas");
    expect(parseFiltro("Publicadas")).toBe("todas"); // sensible a mayúsculas
  });
});

// ───────────────────────── ordenarPosts ─────────────────────────

describe("ordenarPosts", () => {
  it("ordena por fecha descendente (más reciente primero)", () => {
    const arr = [
      post({ id: "a", fecha: "2026-01-01T00:00:00Z" }),
      post({ id: "b", fecha: "2026-05-01T00:00:00Z" }),
      post({ id: "c", fecha: "2026-03-01T00:00:00Z" }),
    ];
    expect(ordenarPosts(arr).map((p) => p.id)).toEqual(["b", "c", "a"]);
  });
  it("no muta el arreglo de entrada", () => {
    const arr = [
      post({ id: "a", fecha: "2026-01-01T00:00:00Z" }),
      post({ id: "b", fecha: "2026-05-01T00:00:00Z" }),
    ];
    const copia = arr.map((p) => p.id);
    ordenarPosts(arr);
    expect(arr.map((p) => p.id)).toEqual(copia);
  });
  it("lista vacía devuelve []", () => {
    expect(ordenarPosts([])).toEqual([]);
  });
});

// ───────────────────────── filtrarPosts ─────────────────────────

describe("filtrarPosts", () => {
  const arr = [
    post({ id: "p1", publicado: true }),
    post({ id: "p2", publicado: false }),
    post({ id: "p3", publicado: true }),
  ];
  it("'todas' devuelve todas las entradas", () => {
    expect(filtrarPosts(arr, "todas").map((p) => p.id)).toEqual(["p1", "p2", "p3"]);
  });
  it("'publicadas' devuelve solo publicado=true", () => {
    expect(filtrarPosts(arr, "publicadas").map((p) => p.id)).toEqual(["p1", "p3"]);
  });
  it("'borradores' devuelve solo publicado=false", () => {
    expect(filtrarPosts(arr, "borradores").map((p) => p.id)).toEqual(["p2"]);
  });
  it("no muta la entrada", () => {
    const copia = arr.map((p) => p.id);
    filtrarPosts(arr, "publicadas");
    expect(arr.map((p) => p.id)).toEqual(copia);
  });
  it("lista vacía devuelve [] para cualquier filtro", () => {
    expect(filtrarPosts([], "publicadas")).toEqual([]);
    expect(filtrarPosts([], "borradores")).toEqual([]);
    expect(filtrarPosts([], "todas")).toEqual([]);
  });
});

// ───────────────────────── contarPosts ─────────────────────────

describe("contarPosts", () => {
  it("camino feliz: cuenta total, publicadas, borradores y en portal", () => {
    const arr = [
      post({ id: "p1", publicado: true, publico: true }),
      post({ id: "p2", publicado: true, publico: false }),
      post({ id: "p3", publicado: false, publico: true }), // borrador, no cuenta en portal
      post({ id: "p4", publicado: false, publico: false }),
    ];
    expect(contarPosts(arr)).toEqual({
      total: 4,
      publicadas: 2,
      borradores: 2,
      enPortal: 1, // solo publicado && publico
    });
  });
  it("en portal exige publicado Y publico", () => {
    const arr = [
      post({ id: "p1", publicado: true, publico: true }),
      post({ id: "p2", publicado: true, publico: true }),
      post({ id: "p3", publicado: false, publico: true }),
    ];
    expect(contarPosts(arr).enPortal).toBe(2);
  });
  it("lista vacía: todo en cero", () => {
    expect(contarPosts([])).toEqual({ total: 0, publicadas: 0, borradores: 0, enPortal: 0 });
  });
});

// ───────────────────────── conteoPorFiltro ─────────────────────────

describe("conteoPorFiltro", () => {
  it("mapea conteos a las claves de filtro", () => {
    const arr = [
      post({ id: "p1", publicado: true }),
      post({ id: "p2", publicado: true }),
      post({ id: "p3", publicado: false }),
    ];
    expect(conteoPorFiltro(arr)).toEqual({ todas: 3, publicadas: 2, borradores: 1 });
  });
  it("lista vacía: todos los filtros en 0", () => {
    expect(conteoPorFiltro([])).toEqual({ todas: 0, publicadas: 0, borradores: 0 });
  });
});

// ───────────────────────── slugEfectivo ─────────────────────────

describe("slugEfectivo", () => {
  it("normaliza el slug propuesto cuando existe", () => {
    expect(slugEfectivo("Mi Plancha Genial", "otro titulo")).toBe("mi-plancha-genial");
  });
  it("genera el slug del título si no hay slug propuesto", () => {
    expect(slugEfectivo("", "La Cámara de Reflexión")).toBe("la-camara-de-reflexion");
  });
  it("quita acentos y caracteres especiales", () => {
    expect(slugEfectivo("", "La Cámara del Medio")).toBe("la-camara-del-medio");
    expect(slugEfectivo("Plancha N° 7 — Arquitectura", "")).toBe("plancha-n-7-arquitectura");
  });
  it("si todo queda vacío usa 'entrada'", () => {
    expect(slugEfectivo("", "")).toBe("entrada");
    expect(slugEfectivo("∴∴", "···")).toBe("entrada");
  });
});

// ───────────────────────── slugDisponible ─────────────────────────

describe("slugDisponible", () => {
  const arr = [
    post({ id: "p1", slug: "apertura-de-trabajos" }),
    post({ id: "p2", slug: "tronco-de-beneficencia" }),
  ];
  it("disponible si ningún post lo usa", () => {
    expect(slugDisponible("nueva-plancha", arr)).toBe(true);
  });
  it("no disponible si ya está tomado", () => {
    expect(slugDisponible("apertura-de-trabajos", arr)).toBe(false);
  });
  it("compara tras slugify (insensible a mayúsculas/acentos)", () => {
    expect(slugDisponible("Apertura De Trabajos", arr)).toBe(false);
  });
  it("excluir el propio id lo libera (edición sin colisión)", () => {
    expect(slugDisponible("apertura-de-trabajos", arr, "p1")).toBe(true);
    expect(slugDisponible("apertura-de-trabajos", arr, "p2")).toBe(false);
  });
  it("lista vacía: siempre disponible", () => {
    expect(slugDisponible("lo-que-sea", [])).toBe(true);
  });
});

// ───────────────────────── slugUnico ─────────────────────────

describe("slugUnico", () => {
  it("devuelve la raíz si está libre", () => {
    const arr = [post({ id: "p1", slug: "otra" })];
    expect(slugUnico("Mi Entrada", "", arr)).toBe("mi-entrada");
  });
  it("añade sufijo numérico si la raíz está tomada", () => {
    const arr = [post({ id: "p1", slug: "mi-entrada" })];
    expect(slugUnico("Mi Entrada", "", arr)).toBe("mi-entrada-2");
  });
  it("incrementa el sufijo hasta encontrar uno libre", () => {
    const arr = [
      post({ id: "p1", slug: "mi-entrada" }),
      post({ id: "p2", slug: "mi-entrada-2" }),
      post({ id: "p3", slug: "mi-entrada-3" }),
    ];
    expect(slugUnico("Mi Entrada", "", arr)).toBe("mi-entrada-4");
  });
  it("excluir el propio id permite conservar el slug en edición", () => {
    const arr = [post({ id: "p1", slug: "mi-entrada" })];
    expect(slugUnico("Mi Entrada", "", arr, "p1")).toBe("mi-entrada");
  });
  it("cae en 'entrada' cuando no hay raíz derivable", () => {
    expect(slugUnico("", "", [])).toBe("entrada");
  });
  it("usa el título si no hay slug propuesto", () => {
    expect(slugUnico("", "Plancha de Arquitectura", [])).toBe("plancha-de-arquitectura");
  });
});

// ───────────────────────── contarPalabras ─────────────────────────

describe("contarPalabras", () => {
  it("cuenta palabras separadas por espacios", () => {
    expect(contarPalabras("la luz del oriente")).toBe(4);
  });
  it("colapsa espacios múltiples y saltos de línea", () => {
    expect(contarPalabras("  la   luz\n\ndel\toriente  ")).toBe(4);
  });
  it("vacío/null/undefined/espacios devuelven 0", () => {
    expect(contarPalabras("")).toBe(0);
    expect(contarPalabras(null)).toBe(0);
    expect(contarPalabras(undefined)).toBe(0);
    expect(contarPalabras("   ")).toBe(0);
  });
  it("una sola palabra", () => {
    expect(contarPalabras("Acacia")).toBe(1);
  });
});

// ───────────────────────── tiempoLecturaMin ─────────────────────────

describe("tiempoLecturaMin", () => {
  it("0 palabras → 0 minutos", () => {
    expect(tiempoLecturaMin("")).toBe(0);
    expect(tiempoLecturaMin(null)).toBe(0);
  });
  it("al menos 1 minuto si hay alguna palabra (texto corto)", () => {
    expect(tiempoLecturaMin("una sola frase breve")).toBe(1);
  });
  it("~200 palabras/min redondeando", () => {
    expect(tiempoLecturaMin(Array.from({ length: 200 }, () => "x").join(" "))).toBe(1);
    expect(tiempoLecturaMin(Array.from({ length: 400 }, () => "x").join(" "))).toBe(2);
    expect(tiempoLecturaMin(Array.from({ length: 500 }, () => "x").join(" "))).toBe(3); // 2.5 → 3
  });
  it("frontera: 100 palabras redondean a 1 (no a 0) por el Math.max", () => {
    // 100/200 = 0.5 → round = 1 (banker's? JS Math.round 0.5 → 1)
    expect(tiempoLecturaMin(Array.from({ length: 100 }, () => "x").join(" "))).toBe(1);
  });
});

// ───────────────────────── resumenVistaPrevia ─────────────────────────

describe("resumenVistaPrevia", () => {
  it("usa el extracto si existe", () => {
    expect(
      resumenVistaPrevia({ extracto: "Resumen breve.", contenido: "Contenido largo ignorado." })
    ).toBe("Resumen breve.");
  });
  it("usa el contenido si no hay extracto", () => {
    expect(resumenVistaPrevia({ extracto: null, contenido: "El cuerpo de la plancha." })).toBe(
      "El cuerpo de la plancha."
    );
  });
  it("extracto en blanco cae al contenido", () => {
    expect(resumenVistaPrevia({ extracto: "   ", contenido: "Cuerpo real." })).toBe("Cuerpo real.");
  });
  it("recorta a maxCaracteres añadiendo «…»", () => {
    const largo = "a".repeat(300);
    const out = resumenVistaPrevia({ extracto: null, contenido: largo }, 280);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBe(281); // 280 chars + el símbolo …
  });
  it("respeta maxCaracteres personalizado", () => {
    const out = resumenVistaPrevia({ extracto: "hola mundo entero", contenido: null }, 4);
    expect(out).toBe("hola…");
  });
  it("no recorta si la fuente cabe en el límite", () => {
    expect(resumenVistaPrevia({ extracto: "corto", contenido: null }, 280)).toBe("corto");
  });
  it("sin extracto ni contenido devuelve cadena vacía", () => {
    expect(resumenVistaPrevia({ extracto: null, contenido: null })).toBe("");
  });
});

// ───────────────────────── urlPublica ─────────────────────────

describe("urlPublica", () => {
  it("arma la ruta del portal a partir del slug", () => {
    expect(urlPublica("apertura-de-trabajos")).toBe("/noticias/apertura-de-trabajos");
  });
});
