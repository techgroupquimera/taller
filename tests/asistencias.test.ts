import { describe, it, expect } from "vitest";
import {
  QUORUM_MINIMO,
  tonoTipoTenida,
  tonoEstadoTenida,
  tonoPorcentaje,
  tonoEstadoAsistencia,
  ordenarTenidas,
  tenidaPorDefecto,
  resolverTenidaSeleccionada,
  miembrosActivos,
  inicialesPorMiembro,
  visitantesDeTenida,
  contarQuorum,
  mensajeQuorum,
  esCampoRanking,
  esDireccionOrden,
  tenidasRealizadas,
  calcularRanking,
  ordenarRanking,
  rankingOrdenado,
  promedioAsistencia,
} from "@/app/(app)/asistencias/logic";
import type { Tenida, Asistencia, Miembro, EstadoAsistencia } from "@/lib/types";

// ───────────────────────── Helpers de fábrica (deterministas) ─────────────────────────

function tenida(p: Partial<Tenida> & { id: string; fecha: string }): Tenida {
  return {
    logia_id: "L1",
    tipo: "ordinaria",
    grado: 1,
    lugar: null,
    orden_del_dia: null,
    estado: "realizada",
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Tenida;
}

function miembro(p: Partial<Miembro> & { id: string; apellidos: string }): Miembro {
  return {
    logia_id: "L1",
    nombres: "Hermano",
    ci: null,
    fecha_nacimiento: null,
    email: null,
    telefono: null,
    direccion: null,
    profesion: null,
    foto_url: null,
    grado: 1,
    estado: "activo",
    fecha_iniciacion: null,
    fecha_companero: null,
    fecha_maestro: null,
    matricula: null,
    notas: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Miembro;
}

function asistencia(p: Partial<Asistencia> & { id: string; tenida_id: string }): Asistencia {
  return {
    miembro_id: null,
    visitante_nombre: null,
    visitante_logia: null,
    estado: "presente",
    es_visitante: false,
    ...p,
  } as Asistencia;
}

// ───────────────────────── Constante de quórum ─────────────────────────

describe("QUORUM_MINIMO", () => {
  it("es 7 HH∴ simbólicos", () => {
    expect(QUORUM_MINIMO).toBe(7);
  });
});

// ───────────────────────── Tonos (puro) ─────────────────────────

describe("tonoTipoTenida", () => {
  it("magna y aniversario son gold", () => {
    expect(tonoTipoTenida("magna")).toBe("gold");
    expect(tonoTipoTenida("aniversario")).toBe("gold");
  });
  it("fúnebre es neutral", () => {
    expect(tonoTipoTenida("funebre")).toBe("neutral");
  });
  it("ordinaria/extraordinaria/blanca caen en info", () => {
    expect(tonoTipoTenida("ordinaria")).toBe("info");
    expect(tonoTipoTenida("extraordinaria")).toBe("info");
    expect(tonoTipoTenida("blanca")).toBe("info");
  });
});

describe("tonoEstadoTenida", () => {
  it("realizada=success, suspendida=danger, programada=neutral", () => {
    expect(tonoEstadoTenida("realizada")).toBe("success");
    expect(tonoEstadoTenida("suspendida")).toBe("danger");
    expect(tonoEstadoTenida("programada")).toBe("neutral");
  });
});

describe("tonoPorcentaje", () => {
  it("umbrales 75 y 50 inclusivos", () => {
    expect(tonoPorcentaje(100)).toBe("success");
    expect(tonoPorcentaje(75)).toBe("success");
    expect(tonoPorcentaje(74)).toBe("warning");
    expect(tonoPorcentaje(50)).toBe("warning");
    expect(tonoPorcentaje(49)).toBe("danger");
    expect(tonoPorcentaje(0)).toBe("danger");
  });
});

describe("tonoEstadoAsistencia", () => {
  it("presente=success, justificado=warning, ausente=danger", () => {
    expect(tonoEstadoAsistencia("presente")).toBe("success");
    expect(tonoEstadoAsistencia("justificado")).toBe("warning");
    expect(tonoEstadoAsistencia("ausente")).toBe("danger");
  });
});

// ───────────────────────── Orden y selección de tenidas ─────────────────────────

describe("ordenarTenidas", () => {
  it("ordena por fecha descendente sin mutar la entrada", () => {
    const entrada = [
      tenida({ id: "a", fecha: "2026-01-10T00:00:00Z" }),
      tenida({ id: "b", fecha: "2026-03-10T00:00:00Z" }),
      tenida({ id: "c", fecha: "2026-02-10T00:00:00Z" }),
    ];
    const out = ordenarTenidas(entrada);
    expect(out.map((t) => t.id)).toEqual(["b", "c", "a"]);
    // no muta
    expect(entrada.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });
  it("lista vacía devuelve vacío", () => {
    expect(ordenarTenidas([])).toEqual([]);
  });
});

describe("tenidaPorDefecto", () => {
  it("prefiere la última realizada", () => {
    const tenidas = [
      tenida({ id: "vieja", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "reciente", fecha: "2026-05-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "prog", fecha: "2026-06-01T00:00:00Z", estado: "programada" }),
    ];
    expect(tenidaPorDefecto(tenidas)?.id).toBe("reciente");
  });
  it("sin realizadas elige la próxima programada (más cercana)", () => {
    const tenidas = [
      tenida({ id: "p2", fecha: "2026-08-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "p1", fecha: "2026-07-01T00:00:00Z", estado: "programada" }),
    ];
    expect(tenidaPorDefecto(tenidas)?.id).toBe("p1");
  });
  it("solo suspendidas: cae en la más reciente por fecha", () => {
    const tenidas = [
      tenida({ id: "s1", fecha: "2026-02-01T00:00:00Z", estado: "suspendida" }),
      tenida({ id: "s2", fecha: "2026-04-01T00:00:00Z", estado: "suspendida" }),
    ];
    expect(tenidaPorDefecto(tenidas)?.id).toBe("s2");
  });
  it("vacío devuelve undefined", () => {
    expect(tenidaPorDefecto([])).toBeUndefined();
  });
});

describe("resolverTenidaSeleccionada", () => {
  const tenidas = [
    tenida({ id: "x", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "y", fecha: "2026-05-01T00:00:00Z", estado: "realizada" }),
  ];
  it("respeta el id explícito existente", () => {
    expect(resolverTenidaSeleccionada(tenidas, "x")?.id).toBe("x");
  });
  it("id inexistente cae en la por defecto", () => {
    expect(resolverTenidaSeleccionada(tenidas, "zzz")?.id).toBe("y");
  });
  it("sin id usa la por defecto", () => {
    expect(resolverTenidaSeleccionada(tenidas, null)?.id).toBe("y");
    expect(resolverTenidaSeleccionada(tenidas)?.id).toBe("y");
  });
});

// ───────────────────────── Miembros activos ─────────────────────────

describe("miembrosActivos", () => {
  it("filtra inactivos y ordena por grado desc, luego apellido asc", () => {
    const ms = [
      miembro({ id: "1", apellidos: "Zelaya", grado: 1, estado: "activo" }),
      miembro({ id: "2", apellidos: "Arce", grado: 3, estado: "activo" }),
      miembro({ id: "3", apellidos: "Banzer", grado: 3, estado: "activo" }),
      miembro({ id: "4", apellidos: "Suarez", grado: 2, estado: "sueno" }),
    ];
    const out = miembrosActivos(ms);
    expect(out.map((m) => m.id)).toEqual(["2", "3", "1"]);
  });
  it("vacío y todos inactivos devuelven vacío", () => {
    expect(miembrosActivos([])).toEqual([]);
    expect(
      miembrosActivos([miembro({ id: "1", apellidos: "X", estado: "fallecido" })])
    ).toEqual([]);
  });
  it("no muta la entrada", () => {
    const ms = [
      miembro({ id: "1", apellidos: "Zelaya", grado: 1 }),
      miembro({ id: "2", apellidos: "Arce", grado: 3 }),
    ];
    miembrosActivos(ms);
    expect(ms.map((m) => m.id)).toEqual(["1", "2"]);
  });
});

// ───────────────────────── Estado inicial del pase de lista ─────────────────────────

describe("inicialesPorMiembro", () => {
  const asis = [
    asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
    asistencia({ id: "a2", tenida_id: "T1", miembro_id: "m2", estado: "justificado" }),
    asistencia({ id: "a3", tenida_id: "T2", miembro_id: "m1", estado: "ausente" }),
    asistencia({
      id: "a4",
      tenida_id: "T1",
      es_visitante: true,
      visitante_nombre: "Visita",
      estado: "presente",
    }),
  ];
  it("mapea miembro_id → estado solo para la tenida y solo HH∴", () => {
    expect(inicialesPorMiembro(asis, "T1")).toEqual({ m1: "presente", m2: "justificado" });
  });
  it("otra tenida devuelve su propio mapa", () => {
    expect(inicialesPorMiembro(asis, "T2")).toEqual({ m1: "ausente" });
  });
  it("tenida sin registros devuelve mapa vacío", () => {
    expect(inicialesPorMiembro(asis, "T9")).toEqual({});
  });
});

describe("visitantesDeTenida", () => {
  const asis = [
    asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
    asistencia({
      id: "a2",
      tenida_id: "T1",
      es_visitante: true,
      visitante_nombre: "Juan Pérez",
      visitante_logia: "Logia 5",
      estado: "presente",
    }),
    asistencia({
      id: "a3",
      tenida_id: "T1",
      es_visitante: true,
      visitante_nombre: null,
      visitante_logia: null,
      estado: "justificado",
    }),
  ];
  it("devuelve solo visitantes, con nombre vacío si era null", () => {
    const out = visitantesDeTenida(asis, "T1");
    expect(out).toEqual([
      { visitante_nombre: "Juan Pérez", visitante_logia: "Logia 5", estado: "presente" },
      { visitante_nombre: "", visitante_logia: null, estado: "justificado" },
    ]);
  });
  it("tenida sin visitantes devuelve vacío", () => {
    expect(visitantesDeTenida(asis, "T2")).toEqual([]);
  });
});

// ───────────────────────── Quórum en vivo ─────────────────────────

describe("contarQuorum", () => {
  it("camino feliz: cubre quórum contando HH∴ y visitantes presentes", () => {
    const hh: EstadoAsistencia[] = [
      "presente",
      "presente",
      "presente",
      "presente",
      "presente",
      "justificado",
      "ausente",
    ];
    const vis: EstadoAsistencia[] = ["presente", "presente"];
    const c = contarQuorum(hh, vis);
    expect(c.presentesHH).toBe(5);
    expect(c.justificados).toBe(1);
    expect(c.ausentes).toBe(1);
    expect(c.presentesVisitantes).toBe(2);
    expect(c.totalPresentes).toBe(7);
    expect(c.cubreQuorum).toBe(true);
    expect(c.faltanParaQuorum).toBe(0);
  });
  it("no cubre quórum: reporta cuántos faltan", () => {
    const hh: EstadoAsistencia[] = ["presente", "presente", "justificado"];
    const c = contarQuorum(hh, []);
    expect(c.totalPresentes).toBe(2);
    expect(c.cubreQuorum).toBe(false);
    expect(c.faltanParaQuorum).toBe(5);
  });
  it("listas vacías: cero presentes, faltan 7", () => {
    const c = contarQuorum([], []);
    expect(c.totalPresentes).toBe(0);
    expect(c.cubreQuorum).toBe(false);
    expect(c.faltanParaQuorum).toBe(QUORUM_MINIMO);
  });
  it("respeta un quórum personalizado", () => {
    const hh: EstadoAsistencia[] = ["presente", "presente", "presente"];
    const c = contarQuorum(hh, [], 3);
    expect(c.cubreQuorum).toBe(true);
    expect(c.faltanParaQuorum).toBe(0);
  });
});

describe("mensajeQuorum", () => {
  it("mensaje de quórum cubierto", () => {
    const msg = mensajeQuorum(8);
    expect(msg).toContain("Quórum cubierto");
    expect(msg).toContain("8");
  });
  it("mensaje de atención cuando falta quórum", () => {
    const msg = mensajeQuorum(4);
    expect(msg).toContain("Atención");
    expect(msg).toContain("4");
    expect(msg).toContain("7");
  });
  it("frontera exacta en el mínimo cuenta como cubierto", () => {
    expect(mensajeQuorum(7)).toContain("Quórum cubierto");
  });
});

// ───────────────────────── Guards de campos de orden ─────────────────────────

describe("esCampoRanking / esDireccionOrden", () => {
  it("acepta campos válidos", () => {
    for (const c of ["nombre", "presentes", "justificadas", "pct"]) {
      expect(esCampoRanking(c)).toBe(true);
    }
  });
  it("rechaza campos inválidos y no-strings", () => {
    expect(esCampoRanking("ausencias")).toBe(false);
    expect(esCampoRanking("")).toBe(false);
    expect(esCampoRanking(undefined)).toBe(false);
    expect(esCampoRanking(42)).toBe(false);
  });
  it("dirección solo asc/desc", () => {
    expect(esDireccionOrden("asc")).toBe(true);
    expect(esDireccionOrden("desc")).toBe(true);
    expect(esDireccionOrden("ASC")).toBe(false);
    expect(esDireccionOrden(null)).toBe(false);
  });
});

// ───────────────────────── Ranking de asistencia ─────────────────────────

describe("tenidasRealizadas", () => {
  it("filtra solo realizadas", () => {
    const ts = [
      tenida({ id: "r", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "p", fecha: "2026-02-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "s", fecha: "2026-03-01T00:00:00Z", estado: "suspendida" }),
    ];
    expect(tenidasRealizadas(ts).map((t) => t.id)).toEqual(["r"]);
  });
});

describe("calcularRanking", () => {
  const activos = [
    miembro({ id: "m1", apellidos: "Arce", nombres: "Juan", grado: 3 }),
    miembro({ id: "m2", apellidos: "Banzer", nombres: "Luis", grado: 2 }),
  ];
  const realizadas = [
    tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "T3", fecha: "2026-03-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "T4", fecha: "2026-04-01T00:00:00Z", estado: "realizada" }),
  ];
  const asis = [
    asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
    asistencia({ id: "a2", tenida_id: "T2", miembro_id: "m1", estado: "presente" }),
    asistencia({ id: "a3", tenida_id: "T3", miembro_id: "m1", estado: "justificado" }),
    // m1 sin registro en T4 → cuenta como ausencia para el %
    asistencia({ id: "a4", tenida_id: "T1", miembro_id: "m2", estado: "presente" }),
    // registro de m2 en una tenida NO realizada se ignora
    asistencia({ id: "a5", tenida_id: "TX", miembro_id: "m2", estado: "presente" }),
  ];

  it("cuenta presentes/justificadas/ausencias y % sobre realizadas", () => {
    const filas = calcularRanking(activos, asis, realizadas);
    const m1 = filas.find((f) => f.miembro.id === "m1")!;
    expect(m1.presentes).toBe(2);
    expect(m1.justificadas).toBe(1);
    expect(m1.ausencias).toBe(1); // 4 realizadas - 2 - 1
    expect(m1.registradas).toBe(3);
    expect(m1.totalRealizadas).toBe(4);
    expect(m1.pct).toBe(50); // 2/4

    const m2 = filas.find((f) => f.miembro.id === "m2")!;
    expect(m2.presentes).toBe(1);
    expect(m2.justificadas).toBe(0);
    expect(m2.ausencias).toBe(3);
    expect(m2.registradas).toBe(1); // la de TX no cuenta
    expect(m2.pct).toBe(25); // 1/4
  });

  it("sin tenidas realizadas: pct 0 y ausencias 0", () => {
    const filas = calcularRanking(activos, asis, []);
    for (const f of filas) {
      expect(f.pct).toBe(0);
      expect(f.totalRealizadas).toBe(0);
      expect(f.ausencias).toBe(0);
    }
  });
});

describe("ordenarRanking", () => {
  const activos = [
    miembro({ id: "m1", apellidos: "Arce", nombres: "Juan", grado: 3 }),
    miembro({ id: "m2", apellidos: "Banzer", nombres: "Luis", grado: 2 }),
    miembro({ id: "m3", apellidos: "Cossio", nombres: "Ana", grado: 1 }),
  ];
  const realizadas = [
    tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
  ];
  const asis = [
    asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
    asistencia({ id: "a2", tenida_id: "T2", miembro_id: "m1", estado: "presente" }), // m1 100%
    asistencia({ id: "a3", tenida_id: "T1", miembro_id: "m2", estado: "presente" }), // m2 50%
    // m3 sin registros → 0%
  ];
  const filas = calcularRanking(activos, asis, realizadas);

  it("pct desc por defecto", () => {
    const out = ordenarRanking(filas);
    expect(out.map((f) => f.miembro.id)).toEqual(["m1", "m2", "m3"]);
  });
  it("pct asc invierte el orden", () => {
    const out = ordenarRanking(filas, "pct", "asc");
    expect(out.map((f) => f.miembro.id)).toEqual(["m3", "m2", "m1"]);
  });
  it("por nombre asc usa apellido", () => {
    const out = ordenarRanking(filas, "nombre", "asc");
    expect(out.map((f) => f.miembro.apellidos)).toEqual(["Arce", "Banzer", "Cossio"]);
  });
  it("desempate estable por % desc cuando el campo empata", () => {
    // presentes: m1=2, m2=1, m3=0 → orden por presentes desc = m1,m2,m3
    const out = ordenarRanking(filas, "presentes", "desc");
    expect(out.map((f) => f.miembro.id)).toEqual(["m1", "m2", "m3"]);
  });
  it("no muta la entrada", () => {
    const copia = [...filas];
    ordenarRanking(filas, "pct", "asc");
    expect(filas).toEqual(copia);
  });
});

describe("rankingOrdenado", () => {
  it("calcula y ordena en una sola llamada", () => {
    const activos = [
      miembro({ id: "m1", apellidos: "Arce", grado: 3 }),
      miembro({ id: "m2", apellidos: "Banzer", grado: 2 }),
    ];
    const realizadas = [tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" })];
    const asis = [
      asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
    ];
    const out = rankingOrdenado(activos, asis, realizadas, "pct", "desc");
    expect(out[0].miembro.id).toBe("m1");
    expect(out[0].pct).toBe(100);
    expect(out[1].pct).toBe(0);
  });
});

describe("promedioAsistencia", () => {
  it("promedia los % de las filas (redondeado)", () => {
    const activos = [
      miembro({ id: "m1", apellidos: "A", grado: 1 }),
      miembro({ id: "m2", apellidos: "B", grado: 1 }),
    ];
    const realizadas = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
    ];
    const asis = [
      asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
      asistencia({ id: "a2", tenida_id: "T2", miembro_id: "m1", estado: "presente" }), // m1 100%
      // m2 0%
    ];
    const filas = calcularRanking(activos, asis, realizadas);
    expect(promedioAsistencia(filas)).toBe(50); // (100 + 0) / 2
  });
  it("sin filas devuelve 0", () => {
    expect(promedioAsistencia([])).toBe(0);
  });
});
