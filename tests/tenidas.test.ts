import { describe, it, expect } from "vitest";
import {
  QUORUM_MIN,
  ordenarAsc,
  ordenarDesc,
  conteoPresentesPorTenida,
  resumenAsistencia,
  porcentaje,
  filtrarTenidas,
  agruparTenidas,
  contarPorEstado,
  parsearOrdenDelDia,
  construirDuplicado,
  proximaFechaSemana,
} from "@/app/(app)/tenidas/logic";
import type { Tenida, Asistencia } from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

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

describe("QUORUM_MIN", () => {
  it("es 7 HH∴ simbólicos", () => {
    expect(QUORUM_MIN).toBe(7);
  });
});

// ───────────────────────── Ordenamientos ─────────────────────────

describe("ordenarAsc / ordenarDesc", () => {
  const a = tenida({ id: "a", fecha: "2026-01-10T00:00:00Z" });
  const b = tenida({ id: "b", fecha: "2026-03-10T00:00:00Z" });

  it("asc: más antigua primero (negativo cuando a<b)", () => {
    expect(ordenarAsc(a, b)).toBeLessThan(0);
    expect(ordenarAsc(b, a)).toBeGreaterThan(0);
  });
  it("desc: más reciente primero (negativo cuando b>a)", () => {
    expect(ordenarDesc(a, b)).toBeGreaterThan(0);
    expect(ordenarDesc(b, a)).toBeLessThan(0);
  });
  it("misma fecha devuelve 0 en ambos", () => {
    const c = tenida({ id: "c", fecha: "2026-01-10T00:00:00Z" });
    expect(ordenarAsc(a, c)).toBe(0);
    expect(ordenarDesc(a, c)).toBe(0);
  });
  it("sirve como comparador de Array.sort (asc)", () => {
    const arr = [
      tenida({ id: "x", fecha: "2026-05-01T00:00:00Z" }),
      tenida({ id: "y", fecha: "2026-01-01T00:00:00Z" }),
      tenida({ id: "z", fecha: "2026-03-01T00:00:00Z" }),
    ];
    expect([...arr].sort(ordenarAsc).map((t) => t.id)).toEqual(["y", "z", "x"]);
    expect([...arr].sort(ordenarDesc).map((t) => t.id)).toEqual(["x", "z", "y"]);
  });
});

// ───────────────────────── Conteo de presentes por tenida ─────────────────────────

describe("conteoPresentesPorTenida", () => {
  it("cuenta solo presentes (HH∴ + visitantes) agrupando por tenida", () => {
    const asis = [
      asistencia({ id: "a1", tenida_id: "T1", estado: "presente" }),
      asistencia({ id: "a2", tenida_id: "T1", estado: "presente", es_visitante: true }),
      asistencia({ id: "a3", tenida_id: "T1", estado: "justificado" }),
      asistencia({ id: "a4", tenida_id: "T1", estado: "ausente" }),
      asistencia({ id: "a5", tenida_id: "T2", estado: "presente" }),
    ];
    const m = conteoPresentesPorTenida(asis);
    expect(m.get("T1")).toBe(2);
    expect(m.get("T2")).toBe(1);
    expect(m.has("T3")).toBe(false);
  });
  it("lista vacía devuelve mapa vacío", () => {
    expect(conteoPresentesPorTenida([]).size).toBe(0);
  });
  it("tenida sin presentes no aparece en el mapa", () => {
    const asis = [
      asistencia({ id: "a1", tenida_id: "T1", estado: "ausente" }),
      asistencia({ id: "a2", tenida_id: "T1", estado: "justificado" }),
    ];
    expect(conteoPresentesPorTenida(asis).has("T1")).toBe(false);
  });
});

// ───────────────────────── porcentaje ─────────────────────────

describe("porcentaje", () => {
  it("calcula y redondea", () => {
    expect(porcentaje(1, 2)).toBe(50);
    expect(porcentaje(2, 3)).toBe(67); // 66.66 → 67
    expect(porcentaje(1, 3)).toBe(33); // 33.33 → 33
    expect(porcentaje(10, 10)).toBe(100);
    expect(porcentaje(0, 10)).toBe(0);
  });
  it("total 0 o negativo devuelve 0 (sin dividir por cero)", () => {
    expect(porcentaje(5, 0)).toBe(0);
    expect(porcentaje(5, -3)).toBe(0);
  });
});

// ───────────────────────── resumenAsistencia ─────────────────────────

describe("resumenAsistencia", () => {
  it("camino feliz: cubre quórum con 7 HH∴ presentes + visitante", () => {
    const asis = [
      ...Array.from({ length: 7 }, (_, i) =>
        asistencia({ id: `h${i}`, tenida_id: "T1", estado: "presente" })
      ),
      asistencia({ id: "j1", tenida_id: "T1", estado: "justificado" }),
      asistencia({ id: "au1", tenida_id: "T1", estado: "ausente" }),
      asistencia({
        id: "v1",
        tenida_id: "T1",
        estado: "presente",
        es_visitante: true,
      }),
    ];
    const r = resumenAsistencia(asis);
    expect(r.presentes).toBe(8); // 7 HH∴ + 1 visitante
    expect(r.presentesHermanos).toBe(7);
    expect(r.visitantes).toBe(1);
    expect(r.justificados).toBe(1);
    expect(r.ausentes).toBe(1);
    expect(r.total).toBe(10);
    expect(r.hayQuorum).toBe(true);
    expect(r.porcentajePresentes).toBe(80); // 8/10
  });

  it("no hay quórum si los HH∴ presentes son menos de 7 (visitantes no cuentan)", () => {
    const asis = [
      ...Array.from({ length: 6 }, (_, i) =>
        asistencia({ id: `h${i}`, tenida_id: "T1", estado: "presente" })
      ),
      // dos visitantes presentes no completan quórum
      asistencia({ id: "v1", tenida_id: "T1", estado: "presente", es_visitante: true }),
      asistencia({ id: "v2", tenida_id: "T1", estado: "presente", es_visitante: true }),
    ];
    const r = resumenAsistencia(asis);
    expect(r.presentesHermanos).toBe(6);
    expect(r.visitantes).toBe(2);
    expect(r.hayQuorum).toBe(false);
  });

  it("frontera exacta: 7 HH∴ presentes cubren quórum", () => {
    const asis = Array.from({ length: 7 }, (_, i) =>
      asistencia({ id: `h${i}`, tenida_id: "T1", estado: "presente" })
    );
    expect(resumenAsistencia(asis).hayQuorum).toBe(true);
  });

  it("vacío: todo en cero, sin quórum, 0%", () => {
    const r = resumenAsistencia([]);
    expect(r).toEqual({
      presentes: 0,
      justificados: 0,
      ausentes: 0,
      total: 0,
      presentesHermanos: 0,
      visitantes: 0,
      hayQuorum: false,
      porcentajePresentes: 0,
    });
  });

  it("un visitante justificado cuenta como visitante pero no como presente", () => {
    const asis = [
      asistencia({ id: "v1", tenida_id: "T1", estado: "justificado", es_visitante: true }),
    ];
    const r = resumenAsistencia(asis);
    expect(r.visitantes).toBe(1);
    expect(r.presentes).toBe(0);
    expect(r.presentesHermanos).toBe(0);
  });
});

// ───────────────────────── filtrarTenidas ─────────────────────────

describe("filtrarTenidas", () => {
  const ts = [
    tenida({ id: "t1", fecha: "2026-01-01T00:00:00Z", tipo: "ordinaria", grado: 1, estado: "programada" }),
    tenida({ id: "t2", fecha: "2026-02-01T00:00:00Z", tipo: "magna", grado: 3, estado: "realizada" }),
    tenida({ id: "t3", fecha: "2026-03-01T00:00:00Z", tipo: "ordinaria", grado: 3, estado: "realizada" }),
  ];

  it("sin filtros devuelve todo", () => {
    expect(filtrarTenidas(ts, {}).map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
  });
  it("filtra por tipo", () => {
    expect(filtrarTenidas(ts, { tipo: "ordinaria" }).map((t) => t.id)).toEqual(["t1", "t3"]);
  });
  it("filtra por grado (acepta string del searchParam)", () => {
    expect(filtrarTenidas(ts, { grado: "3" }).map((t) => t.id)).toEqual(["t2", "t3"]);
    expect(filtrarTenidas(ts, { grado: 1 }).map((t) => t.id)).toEqual(["t1"]);
  });
  it("filtra por estado", () => {
    expect(filtrarTenidas(ts, { estado: "realizada" }).map((t) => t.id)).toEqual(["t2", "t3"]);
  });
  it("combina filtros (AND)", () => {
    expect(filtrarTenidas(ts, { tipo: "ordinaria", grado: "3" }).map((t) => t.id)).toEqual(["t3"]);
  });
  it("valores vacíos/null se ignoran", () => {
    expect(filtrarTenidas(ts, { tipo: "", grado: "", estado: null }).map((t) => t.id)).toEqual([
      "t1",
      "t2",
      "t3",
    ]);
  });
  it("grado no numérico se ignora (no rompe)", () => {
    expect(filtrarTenidas(ts, { grado: "abc" }).map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
  });
  it("no muta la entrada", () => {
    const copia = ts.map((t) => t.id);
    filtrarTenidas(ts, { tipo: "ordinaria" });
    expect(ts.map((t) => t.id)).toEqual(copia);
  });
});

// ───────────────────────── agruparTenidas ─────────────────────────

describe("agruparTenidas", () => {
  it("separa próximas (programadas asc) y realizadas+suspendidas (desc) con conteos", () => {
    const ts = [
      tenida({ id: "p2", fecha: "2026-08-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "p1", fecha: "2026-07-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "r1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "s1", fecha: "2026-03-01T00:00:00Z", estado: "suspendida" }),
    ];
    const g = agruparTenidas(ts);
    expect(g.proximas.map((t) => t.id)).toEqual(["p1", "p2"]); // asc
    expect(g.realizadas.map((t) => t.id)).toEqual(["s1", "r1"]); // desc
    expect(g.conteoProximas).toBe(2);
    expect(g.conteoRealizadas).toBe(2);
  });
  it("vacío: grupos vacíos y conteos en 0", () => {
    const g = agruparTenidas([]);
    expect(g.proximas).toEqual([]);
    expect(g.realizadas).toEqual([]);
    expect(g.conteoProximas).toBe(0);
    expect(g.conteoRealizadas).toBe(0);
  });
});

// ───────────────────────── contarPorEstado ─────────────────────────

describe("contarPorEstado", () => {
  const ts = [
    tenida({ id: "a", fecha: "2026-01-01T00:00:00Z", estado: "programada" }),
    tenida({ id: "b", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
    tenida({ id: "c", fecha: "2026-03-01T00:00:00Z", estado: "realizada" }),
  ];
  it("cuenta por estado concreto", () => {
    expect(contarPorEstado(ts, "realizada")).toBe(2);
    expect(contarPorEstado(ts, "programada")).toBe(1);
    expect(contarPorEstado(ts, "suspendida")).toBe(0);
  });
  it("lista vacía devuelve 0", () => {
    expect(contarPorEstado([], "realizada")).toBe(0);
  });
});

// ───────────────────────── parsearOrdenDelDia ─────────────────────────

describe("parsearOrdenDelDia", () => {
  it("separa por · y por saltos de línea, recorta y descarta vacíos", () => {
    expect(parsearOrdenDelDia("Apertura · Lectura del acta · Plancha")).toEqual([
      "Apertura",
      "Lectura del acta",
      "Plancha",
    ]);
    expect(parsearOrdenDelDia("Apertura\n  Cierre  \n")).toEqual(["Apertura", "Cierre"]);
  });
  it("mezcla separadores y descarta segmentos vacíos", () => {
    expect(parsearOrdenDelDia("A··B\n\n·C")).toEqual(["A", "B", "C"]);
  });
  it("null / undefined / vacío devuelven []", () => {
    expect(parsearOrdenDelDia(null)).toEqual([]);
    expect(parsearOrdenDelDia(undefined)).toEqual([]);
    expect(parsearOrdenDelDia("")).toEqual([]);
    expect(parsearOrdenDelDia("   ")).toEqual([]);
  });
});

// ───────────────────────── proximaFechaSemana ─────────────────────────

describe("proximaFechaSemana", () => {
  it("avanza semanas conservando día de la semana y hora hasta quedar en el futuro", () => {
    // origen miércoles 20:00; ahora ~3.5 semanas después
    const ahora = new Date("2026-01-28T12:00:00Z");
    const out = proximaFechaSemana("2026-01-07T20:00:00Z", ahora);
    expect(out.getTime()).toBeGreaterThan(ahora.getTime());
    // mismo día de semana y hora que el origen
    expect(out.getUTCDay()).toBe(new Date("2026-01-07T20:00:00Z").getUTCDay());
    expect(out.getUTCHours()).toBe(20);
    // Jan 7 + 3 semanas = Jan 28 20:00, primera ocurrencia tras ahora (Jan 28 12:00)
    expect(out.toISOString()).toBe("2026-01-28T20:00:00.000Z");
  });
  it("si el origen ya es futuro, lo devuelve tal cual (no retrocede)", () => {
    const ahora = new Date("2026-01-01T00:00:00Z");
    const out = proximaFechaSemana("2026-03-01T19:00:00Z", ahora);
    expect(out.toISOString()).toBe("2026-03-01T19:00:00.000Z");
  });
  it("origen igual a ahora avanza una semana (estrictamente futuro)", () => {
    const ahora = new Date("2026-02-01T20:00:00Z");
    const out = proximaFechaSemana("2026-02-01T20:00:00Z", ahora);
    expect(out.toISOString()).toBe("2026-02-08T20:00:00.000Z");
  });
  it("fecha inválida cae en ahora + 7 días", () => {
    const ahora = new Date("2026-05-10T00:00:00Z");
    const out = proximaFechaSemana("no-es-fecha", ahora);
    expect(out.toISOString()).toBe("2026-05-17T00:00:00.000Z");
  });
});

// ───────────────────────── construirDuplicado ─────────────────────────

describe("construirDuplicado", () => {
  it("conserva tipo/grado/lugar/orden y reinicia a programada con fecha futura", () => {
    const ahora = new Date("2026-01-28T12:00:00Z");
    const origen = {
      fecha: "2026-01-07T20:00:00Z",
      tipo: "magna" as const,
      grado: 3,
      lugar: "Templo Mayor",
      orden_del_dia: "Apertura · Plancha",
    };
    const dup = construirDuplicado(origen, ahora);
    expect(dup.tipo).toBe("magna");
    expect(dup.grado).toBe(3);
    expect(dup.lugar).toBe("Templo Mayor");
    expect(dup.orden_del_dia).toBe("Apertura · Plancha");
    expect(dup.estado).toBe("programada");
    expect(dup.fecha).toBe("2026-01-28T20:00:00.000Z");
    expect(new Date(dup.fecha).getTime()).toBeGreaterThan(ahora.getTime());
  });

  it("normaliza lugar y orden ausentes a null", () => {
    const ahora = new Date("2026-01-01T00:00:00Z");
    const dup = construirDuplicado(
      { fecha: "2026-03-01T19:00:00Z", tipo: "ordinaria", grado: 1, lugar: null, orden_del_dia: null },
      ahora
    );
    expect(dup.lugar).toBeNull();
    expect(dup.orden_del_dia).toBeNull();
    expect(dup.estado).toBe("programada");
  });

  it("la fecha del duplicado siempre es estrictamente futura respecto de ahora", () => {
    const ahora = new Date("2026-06-07T00:00:00Z");
    const dup = construirDuplicado(
      { fecha: "2025-12-31T20:00:00Z", tipo: "ordinaria", grado: 2, lugar: "Aula", orden_del_dia: "X" },
      ahora
    );
    expect(new Date(dup.fecha).getTime()).toBeGreaterThan(ahora.getTime());
  });
});
