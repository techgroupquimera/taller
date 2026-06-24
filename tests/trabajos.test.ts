import { describe, it, expect } from "vitest";
import {
  ESTADOS_PLANCHA,
  GRADOS_PLANCHA,
  normalizar,
  coincideBusqueda,
  filtrarPlanchas,
  hayFiltroActivo,
  ordenarPorFechaDesc,
  ordenarPorFechaAsc,
  agendaPresentaciones,
  contarPorEstado,
  contarPorGrado,
  calcularMetricas,
  porcentajeAprobadas,
  temasDisponibles,
  transicionesPermitidas,
  esTransicionValida,
  siguienteEstado,
  escaparCampoCsv,
  generarCsvPlanchas,
} from "@/app/(app)/trabajos/logic";
import type { Plancha, EstadoPlancha } from "@/lib/types";

// ───────────────────────── Fábrica determinista ─────────────────────────

function plancha(
  p: Partial<Plancha> & { id: string }
): Plancha {
  return {
    logia_id: "L1",
    titulo: "Sobre la piedra bruta",
    autor_id: "M1",
    grado: 1,
    tema: "Simbolismo",
    resumen: null,
    archivo_url: null,
    tenida_id: null,
    estado: "borrador",
    fecha: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Plancha;
}

// ───────────────────────── Constantes ─────────────────────────

describe("ESTADOS_PLANCHA / GRADOS_PLANCHA", () => {
  it("estados en orden del flujo", () => {
    expect(ESTADOS_PLANCHA).toEqual([
      "borrador",
      "presentada",
      "aprobada",
      "archivada",
    ]);
  });
  it("incluye simbolismo 1..3 y los grados del escocismo con acta", () => {
    expect(GRADOS_PLANCHA.slice(0, 3)).toEqual([1, 2, 3]);
    expect(GRADOS_PLANCHA).toContain(18);
    expect(GRADOS_PLANCHA).toContain(33);
  });
});

// ───────────────────────── normalizar ─────────────────────────

describe("normalizar", () => {
  it("minúsculas, sin acentos, sin diéresis ni ñ con tilde", () => {
    expect(normalizar("Álvarez")).toBe("alvarez");
    expect(normalizar("ÉÍÓÚ")).toBe("eiou");
    expect(normalizar("Pingüino")).toBe("pinguino");
  });
  it("recorta espacios", () => {
    expect(normalizar("   Hola  ")).toBe("hola");
  });
  it("cadena vacía devuelve vacía", () => {
    expect(normalizar("")).toBe("");
  });
});

// ───────────────────────── coincideBusqueda ─────────────────────────

describe("coincideBusqueda", () => {
  const p = plancha({
    id: "p1",
    titulo: "La Cámara de Reflexión",
    tema: "Iniciación",
  });

  it("sin query (null/undefined/vacío) siempre coincide", () => {
    expect(coincideBusqueda(p, null)).toBe(true);
    expect(coincideBusqueda(p, undefined)).toBe(true);
    expect(coincideBusqueda(p, "")).toBe(true);
    expect(coincideBusqueda(p, "   ")).toBe(true);
  });
  it("coincide en título ignorando acentos y mayúsculas", () => {
    expect(coincideBusqueda(p, "reflexion")).toBe(true);
    expect(coincideBusqueda(p, "CÁMARA")).toBe(true);
  });
  it("coincide en tema", () => {
    expect(coincideBusqueda(p, "inici")).toBe(true);
  });
  it("no coincide cuando el texto no está", () => {
    expect(coincideBusqueda(p, "tesoreria")).toBe(false);
  });
  it("título/tema nulos no rompen", () => {
    const vacia = plancha({ id: "p2", titulo: "", tema: null });
    expect(coincideBusqueda(vacia, "algo")).toBe(false);
    expect(coincideBusqueda(vacia, "")).toBe(true);
  });
});

// ───────────────────────── filtrarPlanchas ─────────────────────────

describe("filtrarPlanchas", () => {
  const ps = [
    plancha({ id: "a", titulo: "Apertura", autor_id: "M1", grado: 1, estado: "borrador", tema: "Ritual" }),
    plancha({ id: "b", titulo: "El Pavimento", autor_id: "M2", grado: 2, estado: "aprobada", tema: "Simbolismo" }),
    plancha({ id: "c", titulo: "La Acacia", autor_id: "M1", grado: 3, estado: "aprobada", tema: "Simbolismo" }),
  ];

  it("sin filtros devuelve todo", () => {
    expect(filtrarPlanchas(ps, {}).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
  it("filtra por autor", () => {
    expect(filtrarPlanchas(ps, { autor: "M1" }).map((p) => p.id)).toEqual(["a", "c"]);
  });
  it("filtra por grado", () => {
    expect(filtrarPlanchas(ps, { grado: 2 }).map((p) => p.id)).toEqual(["b"]);
  });
  it("filtra por estado", () => {
    expect(filtrarPlanchas(ps, { estado: "aprobada" }).map((p) => p.id)).toEqual(["b", "c"]);
  });
  it("filtra por tema exacto", () => {
    expect(filtrarPlanchas(ps, { tema: "Simbolismo" }).map((p) => p.id)).toEqual(["b", "c"]);
  });
  it("filtra por texto en título", () => {
    expect(filtrarPlanchas(ps, { q: "acacia" }).map((p) => p.id)).toEqual(["c"]);
  });
  it("combina criterios (AND)", () => {
    expect(
      filtrarPlanchas(ps, { autor: "M1", estado: "aprobada" }).map((p) => p.id)
    ).toEqual(["c"]);
  });
  it("valores nulos/cero no restringen", () => {
    expect(
      filtrarPlanchas(ps, { q: null, autor: null, grado: null, estado: null, tema: null }).map(
        (p) => p.id
      )
    ).toEqual(["a", "b", "c"]);
  });
  it("no muta la entrada", () => {
    const copia = ps.map((p) => p.id);
    filtrarPlanchas(ps, { autor: "M1" });
    expect(ps.map((p) => p.id)).toEqual(copia);
  });
  it("lista vacía devuelve vacío", () => {
    expect(filtrarPlanchas([], { autor: "M1" })).toEqual([]);
  });
});

// ───────────────────────── hayFiltroActivo ─────────────────────────

describe("hayFiltroActivo", () => {
  it("falso con filtro vacío o solo espacios en q", () => {
    expect(hayFiltroActivo({})).toBe(false);
    expect(hayFiltroActivo({ q: "", autor: null, grado: null, estado: null, tema: null })).toBe(false);
    expect(hayFiltroActivo({ q: "   " })).toBe(false);
  });
  it("verdadero con cualquier criterio activo", () => {
    expect(hayFiltroActivo({ q: "x" })).toBe(true);
    expect(hayFiltroActivo({ autor: "M1" })).toBe(true);
    expect(hayFiltroActivo({ grado: 2 })).toBe(true);
    expect(hayFiltroActivo({ estado: "aprobada" })).toBe(true);
    expect(hayFiltroActivo({ tema: "Ritual" })).toBe(true);
  });
});

// ───────────────────────── Ordenamientos ─────────────────────────

describe("ordenarPorFecha*", () => {
  const ps = [
    plancha({ id: "med", fecha: "2026-03-01T00:00:00Z" }),
    plancha({ id: "old", fecha: "2026-01-01T00:00:00Z" }),
    plancha({ id: "new", fecha: "2026-05-01T00:00:00Z" }),
  ];
  it("desc: más reciente primero", () => {
    expect(ordenarPorFechaDesc(ps).map((p) => p.id)).toEqual(["new", "med", "old"]);
  });
  it("asc: más antigua primero", () => {
    expect(ordenarPorFechaAsc(ps).map((p) => p.id)).toEqual(["old", "med", "new"]);
  });
  it("fecha nula trata como tiempo 0 (al final en desc, al inicio en asc)", () => {
    const conNula = [
      plancha({ id: "x", fecha: "2026-02-01T00:00:00Z" }),
      plancha({ id: "nula", fecha: null }),
    ];
    expect(ordenarPorFechaDesc(conNula).map((p) => p.id)).toEqual(["x", "nula"]);
    expect(ordenarPorFechaAsc(conNula).map((p) => p.id)).toEqual(["nula", "x"]);
  });
  it("no muta la entrada", () => {
    const copia = ps.map((p) => p.id);
    ordenarPorFechaDesc(ps);
    ordenarPorFechaAsc(ps);
    expect(ps.map((p) => p.id)).toEqual(copia);
  });
});

// ───────────────────────── agendaPresentaciones ─────────────────────────

describe("agendaPresentaciones", () => {
  it("solo borrador y presentada, ordenadas asc por fecha", () => {
    const ps = [
      plancha({ id: "apr", estado: "aprobada", fecha: "2026-01-01T00:00:00Z" }),
      plancha({ id: "bor", estado: "borrador", fecha: "2026-04-01T00:00:00Z" }),
      plancha({ id: "pre", estado: "presentada", fecha: "2026-02-01T00:00:00Z" }),
      plancha({ id: "arc", estado: "archivada", fecha: "2026-03-01T00:00:00Z" }),
    ];
    expect(agendaPresentaciones(ps).map((p) => p.id)).toEqual(["pre", "bor"]);
  });
  it("vacío devuelve vacío", () => {
    expect(agendaPresentaciones([])).toEqual([]);
  });
});

// ───────────────────────── contarPorEstado ─────────────────────────

describe("contarPorEstado", () => {
  it("cuenta cada estado garantizando las cuatro claves", () => {
    const ps = [
      plancha({ id: "a", estado: "borrador" }),
      plancha({ id: "b", estado: "borrador" }),
      plancha({ id: "c", estado: "aprobada" }),
    ];
    expect(contarPorEstado(ps)).toEqual({
      borrador: 2,
      presentada: 0,
      aprobada: 1,
      archivada: 0,
    });
  });
  it("vacío devuelve todo en cero", () => {
    expect(contarPorEstado([])).toEqual({
      borrador: 0,
      presentada: 0,
      aprobada: 0,
      archivada: 0,
    });
  });
});

// ───────────────────────── contarPorGrado ─────────────────────────

describe("contarPorGrado", () => {
  it("cuenta por grado garantizando 1..3", () => {
    const ps = [
      plancha({ id: "a", grado: 1 }),
      plancha({ id: "b", grado: 3 }),
      plancha({ id: "c", grado: 3 }),
    ];
    expect(contarPorGrado(ps)).toEqual({ 1: 1, 2: 0, 3: 2 });
  });
  it("vacío devuelve 1..3 en cero", () => {
    expect(contarPorGrado([])).toEqual({ 1: 0, 2: 0, 3: 0 });
  });
});

// ───────────────────────── calcularMetricas ─────────────────────────

describe("calcularMetricas", () => {
  it("camino feliz", () => {
    const ps = [
      plancha({ id: "a", estado: "borrador" }),
      plancha({ id: "b", estado: "presentada" }),
      plancha({ id: "c", estado: "aprobada" }),
      plancha({ id: "d", estado: "archivada" }),
    ];
    expect(calcularMetricas(ps)).toEqual({
      total: 4,
      presentadas: 1,
      aprobadas: 1,
      enAgenda: 2, // borrador + presentada
    });
  });
  it("vacío: todo en cero", () => {
    expect(calcularMetricas([])).toEqual({
      total: 0,
      presentadas: 0,
      aprobadas: 0,
      enAgenda: 0,
    });
  });
});

// ───────────────────────── porcentajeAprobadas ─────────────────────────

describe("porcentajeAprobadas", () => {
  it("redondea el porcentaje de aprobadas", () => {
    const ps = [
      plancha({ id: "a", estado: "aprobada" }),
      plancha({ id: "b", estado: "aprobada" }),
      plancha({ id: "c", estado: "borrador" }),
    ];
    expect(porcentajeAprobadas(ps)).toBe(67); // 2/3 → 66.66 → 67
  });
  it("100% cuando todas aprobadas", () => {
    expect(porcentajeAprobadas([plancha({ id: "a", estado: "aprobada" })])).toBe(100);
  });
  it("lista vacía devuelve 0 (sin dividir por cero)", () => {
    expect(porcentajeAprobadas([])).toBe(0);
  });
});

// ───────────────────────── temasDisponibles ─────────────────────────

describe("temasDisponibles", () => {
  it("únicos y ordenados alfabéticamente (es)", () => {
    const ps = [
      plancha({ id: "a", tema: "Simbolismo" }),
      plancha({ id: "b", tema: "Ética" }),
      plancha({ id: "c", tema: "Simbolismo" }),
      plancha({ id: "d", tema: "Arte real" }),
    ];
    expect(temasDisponibles(ps)).toEqual(["Arte real", "Ética", "Simbolismo"]);
  });
  it("ignora temas nulos o en blanco", () => {
    const ps = [
      plancha({ id: "a", tema: null }),
      plancha({ id: "b", tema: "   " }),
      plancha({ id: "c", tema: "Ritual" }),
    ];
    expect(temasDisponibles(ps)).toEqual(["Ritual"]);
  });
  it("vacío devuelve vacío", () => {
    expect(temasDisponibles([])).toEqual([]);
  });
});

// ───────────────────────── Flujo de estado ─────────────────────────

describe("transicionesPermitidas", () => {
  it("flujo con reversiones razonables", () => {
    expect(transicionesPermitidas("borrador")).toEqual(["presentada"]);
    expect(transicionesPermitidas("presentada")).toEqual(["aprobada", "borrador"]);
    expect(transicionesPermitidas("aprobada")).toEqual(["archivada", "presentada"]);
    expect(transicionesPermitidas("archivada")).toEqual(["aprobada"]);
  });
});

describe("esTransicionValida", () => {
  it("avances válidos", () => {
    expect(esTransicionValida("borrador", "presentada")).toBe(true);
    expect(esTransicionValida("presentada", "aprobada")).toBe(true);
    expect(esTransicionValida("aprobada", "archivada")).toBe(true);
  });
  it("reversiones válidas", () => {
    expect(esTransicionValida("presentada", "borrador")).toBe(true);
    expect(esTransicionValida("archivada", "aprobada")).toBe(true);
  });
  it("saltos inválidos", () => {
    expect(esTransicionValida("borrador", "aprobada")).toBe(false);
    expect(esTransicionValida("borrador", "archivada")).toBe(false);
    expect(esTransicionValida("archivada", "borrador")).toBe(false);
    expect(esTransicionValida("aprobada", "borrador")).toBe(false);
  });
});

describe("siguienteEstado", () => {
  it("avanza un paso en el flujo", () => {
    expect(siguienteEstado("borrador")).toBe("presentada");
    expect(siguienteEstado("presentada")).toBe("aprobada");
    expect(siguienteEstado("aprobada")).toBe("archivada");
  });
  it("estado terminal (archivada) no tiene siguiente", () => {
    expect(siguienteEstado("archivada")).toBeNull();
  });
  it("estado desconocido devuelve null", () => {
    expect(siguienteEstado("inexistente" as EstadoPlancha)).toBeNull();
  });
});

// ───────────────────────── escaparCampoCsv ─────────────────────────

describe("escaparCampoCsv", () => {
  it("deja intacto texto simple", () => {
    expect(escaparCampoCsv("Acacia")).toBe("Acacia");
  });
  it("entrecomilla y duplica comillas cuando hay coma/comilla/salto/;", () => {
    expect(escaparCampoCsv("Hola, mundo")).toBe('"Hola, mundo"');
    expect(escaparCampoCsv('dijo "sí"')).toBe('"dijo ""sí"""');
    expect(escaparCampoCsv("linea1\nlinea2")).toBe('"linea1\nlinea2"');
    expect(escaparCampoCsv("a;b")).toBe('"a;b"');
  });
});

// ───────────────────────── generarCsvPlanchas ─────────────────────────

describe("generarCsvPlanchas", () => {
  it("encabezado + filas con etiqueta de estado y autor resuelto", () => {
    const ps = [
      plancha({
        id: "a",
        titulo: "La Acacia",
        autor_id: "M1",
        grado: 3,
        tema: "Simbolismo",
        estado: "aprobada",
        fecha: "2026-01-01T00:00:00Z",
      }),
    ];
    const csv = generarCsvPlanchas(ps, {
      nombreAutor: (id) => (id === "M1" ? "Q∴H∴ Pérez" : "—"),
    });
    const lineas = csv.split("\n");
    expect(lineas[0]).toBe("Titulo,Autor,Grado,Tema,Estado,Fecha");
    expect(lineas[1]).toBe("La Acacia,Q∴H∴ Pérez,3,Simbolismo,Aprobada,2026-01-01T00:00:00Z");
  });
  it("sin resolver autor usa el id (o vacío si null) y campos nulos quedan vacíos", () => {
    const ps = [
      plancha({ id: "a", titulo: "X", autor_id: null, grado: 1, tema: null, estado: "borrador", fecha: null }),
    ];
    const csv = generarCsvPlanchas(ps);
    const lineas = csv.split("\n");
    expect(lineas[1]).toBe("X,,1,,Borrador,");
  });
  it("escapa títulos/temas con comas", () => {
    const ps = [
      plancha({ id: "a", titulo: "Luz, Verdad", autor_id: "M1", grado: 1, tema: "Ética, moral", estado: "borrador", fecha: null }),
    ];
    const csv = generarCsvPlanchas(ps, { nombreAutor: () => "Autor" });
    expect(csv.split("\n")[1]).toBe('"Luz, Verdad",Autor,1,"Ética, moral",Borrador,');
  });
  it("lista vacía: solo encabezado", () => {
    expect(generarCsvPlanchas([])).toBe("Titulo,Autor,Grado,Tema,Estado,Fecha");
  });
});
