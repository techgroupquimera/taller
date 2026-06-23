import { describe, it, expect } from "vitest";
import {
  MESES,
  DIAS_SEMANA,
  PESO_TIPO,
  pad2,
  partesFecha,
  mesInicialDesdeParam,
  claveMes,
  hoyISODe,
  partesISOSimple,
  diasEnMes,
  offsetPrimerDia,
  celdasDelMes,
  avanzarMes,
  filtrarPorTipo,
  ubicarEventosDelMes,
  agruparPorDia,
  proximosEventos,
  esHoy,
  contarPorTipo,
  totalObolos,
  tituloCorto,
  detalleEvento,
  lineaSecundaria,
  tituloDiaSeleccionado,
  type EventoCalendario,
  type TipoEvento,
} from "@/app/(app)/calendario/logic";
import { gradoAbrev, formatBs } from "@/lib/format";

/* ───────────────────────────── Fixtures ───────────────────────────── */

function ev(partial: Partial<EventoCalendario> & { id: string; tipo: TipoEvento }): EventoCalendario {
  return {
    anio: 2026,
    mes: 5, // junio
    dia: 12,
    iso: "2026-06-12",
    titulo: "Evento",
    ...partial,
  };
}

const tenida = ev({
  id: "t1",
  tipo: "tenida",
  anio: 2026,
  mes: 5,
  dia: 12,
  iso: "2026-06-12",
  titulo: "Tenida",
  grado: 3,
  subtipoTenida: "ordinaria",
  estadoTenida: "programada",
  lugar: "Templo Mayor",
});

const cumple = ev({
  id: "c1",
  tipo: "cumple",
  anio: 1980,
  mes: 5,
  dia: 20,
  iso: "1980-06-20",
  titulo: "Carlos Ramírez",
  grado: 2,
  anioNacimiento: 1980,
});

const obolo = ev({
  id: "o1",
  tipo: "obolo",
  anio: 2026,
  mes: 5,
  dia: 30,
  iso: "2026-06-30",
  titulo: "Juan Pérez",
  grado: 1,
  estadoObolo: "pendiente",
  monto: 250,
  concepto: "Capitación",
  periodo: "2026-06",
});

/* ───────────────────────────── Constantes ───────────────────────────── */

describe("constantes del calendario", () => {
  it("MESES tiene 12 nombres en español empezando en Enero", () => {
    expect(MESES).toHaveLength(12);
    expect(MESES[0]).toBe("Enero");
    expect(MESES[11]).toBe("Diciembre");
  });

  it("DIAS_SEMANA tiene 7 días iniciando en lunes", () => {
    expect(DIAS_SEMANA).toHaveLength(7);
    expect(DIAS_SEMANA[0]).toBe("Lun");
    expect(DIAS_SEMANA[6]).toBe("Dom");
  });

  it("PESO_TIPO ordena tenida → cumple → óbolo", () => {
    expect(PESO_TIPO.tenida).toBeLessThan(PESO_TIPO.cumple);
    expect(PESO_TIPO.cumple).toBeLessThan(PESO_TIPO.obolo);
  });
});

/* ───────────────────────────── Helpers fecha ───────────────────────────── */

describe("pad2", () => {
  it("rellena a dos dígitos", () => {
    expect(pad2(3)).toBe("03");
    expect(pad2(12)).toBe("12");
    expect(pad2(0)).toBe("00");
  });
});

describe("partesFecha", () => {
  it("descompone ISO sin correrse por zona horaria", () => {
    expect(partesFecha("2026-06-12T20:00:00Z")).toEqual({ y: 2026, m: 5, d: 12 });
  });
  it("acepta fecha simple AAAA-MM-DD", () => {
    expect(partesFecha("2026-01-01")).toEqual({ y: 2026, m: 0, d: 1 });
  });
  it("devuelve null para cadenas inválidas", () => {
    expect(partesFecha("no-es-fecha")).toBeNull();
    expect(partesFecha("")).toBeNull();
    expect(partesFecha("2026-6-2")).toBeNull();
  });
});

describe("mesInicialDesdeParam", () => {
  const hoy = new Date(2026, 5, 7); // 7 junio 2026

  it("usa el mes de hoy cuando el parámetro está ausente", () => {
    expect(mesInicialDesdeParam(undefined, hoy)).toEqual({ anio: 2026, mes: 5 });
  });
  it("parsea ?mes=AAAA-MM válido", () => {
    expect(mesInicialDesdeParam("2027-01", hoy)).toEqual({ anio: 2027, mes: 0 });
    expect(mesInicialDesdeParam("2025-12", hoy)).toEqual({ anio: 2025, mes: 11 });
  });
  it("cae al mes de hoy con formato inválido o mes fuera de rango", () => {
    expect(mesInicialDesdeParam("2026-13", hoy)).toEqual({ anio: 2026, mes: 5 });
    expect(mesInicialDesdeParam("basura", hoy)).toEqual({ anio: 2026, mes: 5 });
    expect(mesInicialDesdeParam("2026-00", hoy)).toEqual({ anio: 2026, mes: 5 });
  });
});

describe("claveMes", () => {
  it("formatea (anio, mes 0-11) → AAAA-MM", () => {
    expect(claveMes(2026, 5)).toBe("2026-06");
    expect(claveMes(2026, 0)).toBe("2026-01");
    expect(claveMes(2026, 11)).toBe("2026-12");
  });
  it("es inverso de mesInicialDesdeParam", () => {
    const { anio, mes } = mesInicialDesdeParam("2027-09", new Date(2026, 0, 1));
    expect(claveMes(anio, mes)).toBe("2027-09");
  });
});

describe("hoyISODe", () => {
  it("genera AAAA-MM-DD local sin hora", () => {
    expect(hoyISODe(new Date(2026, 5, 7))).toBe("2026-06-07");
    expect(hoyISODe(new Date(2026, 0, 9))).toBe("2026-01-09");
  });
});

describe("partesISOSimple", () => {
  it("descompone en [año, mes 1-12, día]", () => {
    expect(partesISOSimple("2026-06-12")).toEqual([2026, 6, 12]);
  });
});

/* ───────────────────────────── Cálculos de mes ───────────────────────────── */

describe("diasEnMes", () => {
  it("junio 2026 tiene 30 días", () => {
    expect(diasEnMes(2026, 5)).toBe(30);
  });
  it("febrero 2024 (bisiesto) tiene 29 y 2026 tiene 28", () => {
    expect(diasEnMes(2024, 1)).toBe(29);
    expect(diasEnMes(2026, 1)).toBe(28);
  });
  it("enero tiene 31", () => {
    expect(diasEnMes(2026, 0)).toBe(31);
  });
});

describe("offsetPrimerDia", () => {
  it("devuelve 0..6 con semana iniciando en lunes", () => {
    // 1 junio 2026 es lunes → offset 0
    expect(offsetPrimerDia(2026, 5)).toBe(0);
    const off = offsetPrimerDia(2026, 0);
    expect(off).toBeGreaterThanOrEqual(0);
    expect(off).toBeLessThanOrEqual(6);
  });
});

describe("celdasDelMes", () => {
  it("longitud múltiplo de 7 y contiene todos los días", () => {
    const celdas = celdasDelMes(2026, 5);
    expect(celdas.length % 7).toBe(0);
    const dias = celdas.filter((c) => c !== null);
    expect(dias).toHaveLength(30);
    expect(dias[0]).toBe(1);
    expect(dias[dias.length - 1]).toBe(30);
  });
  it("rellena con null al inicio según el offset", () => {
    const celdas = celdasDelMes(2026, 0); // enero 2026 (jueves)
    const offset = offsetPrimerDia(2026, 0);
    for (let i = 0; i < offset; i++) expect(celdas[i]).toBeNull();
    expect(celdas[offset]).toBe(1);
  });
});

describe("avanzarMes", () => {
  it("avanza dentro del mismo año", () => {
    expect(avanzarMes(2026, 5, 1)).toEqual({ anio: 2026, mes: 6 });
  });
  it("desborda al año siguiente", () => {
    expect(avanzarMes(2026, 11, 1)).toEqual({ anio: 2027, mes: 0 });
  });
  it("retrocede al año anterior", () => {
    expect(avanzarMes(2026, 0, -1)).toEqual({ anio: 2025, mes: 11 });
  });
});

/* ───────────────────────── Filtro / ubicación / agrupación ──────────────── */

describe("filtrarPorTipo", () => {
  const eventos = [tenida, cumple, obolo];
  it("conserva solo los tipos activos", () => {
    const r = filtrarPorTipo(eventos, new Set<TipoEvento>(["tenida"]));
    expect(r).toEqual([tenida]);
  });
  it("conjunto vacío no deja pasar nada", () => {
    expect(filtrarPorTipo(eventos, new Set())).toEqual([]);
  });
  it("todos los tipos deja la lista intacta", () => {
    const r = filtrarPorTipo(eventos, new Set<TipoEvento>(["tenida", "cumple", "obolo"]));
    expect(r).toHaveLength(3);
  });
});

describe("ubicarEventosDelMes", () => {
  it("ubica tenida y óbolo por mes y año exactos", () => {
    const r = ubicarEventosDelMes([tenida, obolo], 2026, 5);
    expect(r).toHaveLength(2);
    expect(r.find((e) => e.id === "t1")?.diaVisible).toBe(12);
    expect(r.find((e) => e.id === "o1")?.diaVisible).toBe(30);
  });
  it("excluye eventos no-cumple de otro año aunque coincida el mes", () => {
    const otroAnio = ev({ id: "t2", tipo: "tenida", anio: 2025, mes: 5, dia: 1, iso: "2025-06-01" });
    expect(ubicarEventosDelMes([otroAnio], 2026, 5)).toHaveLength(0);
  });
  it("cumpleaños coincide por mes/día en cualquier año", () => {
    const r = ubicarEventosDelMes([cumple], 2026, 5);
    expect(r).toHaveLength(1);
    expect(r[0].diaVisible).toBe(20);
  });
  it("cumpleaños 29-feb cae al último día en año no bisiesto", () => {
    const feb29 = ev({ id: "c2", tipo: "cumple", anio: 1988, mes: 1, dia: 29, iso: "1988-02-29" });
    const r = ubicarEventosDelMes([feb29], 2026, 1); // feb 2026 (no bisiesto)
    expect(r[0].diaVisible).toBe(28);
    const rb = ubicarEventosDelMes([feb29], 2024, 1); // feb 2024 (bisiesto)
    expect(rb[0].diaVisible).toBe(29);
  });
  it("descarta eventos de otro mes", () => {
    expect(ubicarEventosDelMes([tenida], 2026, 6)).toHaveLength(0);
  });
});

describe("agruparPorDia", () => {
  it("agrupa por día visible y ordena por prioridad de tipo dentro del día", () => {
    const ubicados = ubicarEventosDelMes(
      [
        ev({ id: "o", tipo: "obolo", anio: 2026, mes: 5, dia: 10, iso: "2026-06-10" }),
        ev({ id: "t", tipo: "tenida", anio: 2026, mes: 5, dia: 10, iso: "2026-06-10" }),
        ev({ id: "c", tipo: "cumple", anio: 1990, mes: 5, dia: 10, iso: "1990-06-10" }),
      ],
      2026,
      5
    );
    const map = agruparPorDia(ubicados);
    const dia10 = map.get(10)!;
    expect(dia10.map((e) => e.tipo)).toEqual(["tenida", "cumple", "obolo"]);
  });
  it("mapa vacío para lista vacía", () => {
    expect(agruparPorDia([]).size).toBe(0);
  });
});

describe("proximosEventos", () => {
  const hoyISO = "2026-06-07";
  it("ordena por fecha ascendente y respeta el límite", () => {
    const lista = proximosEventos([obolo, tenida], hoyISO, 8);
    expect(lista.map((e) => e.id)).toEqual(["t1", "o1"]); // 12 antes que 30
    expect(lista[0].anioMostrar).toBe(2026);
  });
  it("descarta eventos no-cumple ya pasados", () => {
    const pasado = ev({ id: "p", tipo: "tenida", anio: 2026, mes: 5, dia: 1, iso: "2026-06-01" });
    const lista = proximosEventos([pasado, tenida], hoyISO);
    expect(lista.map((e) => e.id)).toEqual(["t1"]);
  });
  it("proyecta cumpleaños ya pasados al próximo año", () => {
    // cumple es 20-jun → aún no pasa el 7-jun, ocurre este año
    const lista = proximosEventos([cumple], hoyISO);
    expect(lista[0].anioMostrar).toBe(2026);
    // un cumple del 1-ene ya pasó → próximo año
    const eneCumple = ev({ id: "ce", tipo: "cumple", anio: 1970, mes: 0, dia: 1, iso: "1970-01-01" });
    const lista2 = proximosEventos([eneCumple], hoyISO);
    expect(lista2[0].anioMostrar).toBe(2027);
  });
  it("respeta el límite de resultados", () => {
    const muchos = Array.from({ length: 20 }, (_, i) =>
      ev({ id: `m${i}`, tipo: "tenida", anio: 2026, mes: 5, dia: 8 + (i % 20), iso: "2026-06-08" })
    );
    expect(proximosEventos(muchos, hoyISO, 5)).toHaveLength(5);
  });
  it("lista vacía si no hay eventos futuros", () => {
    expect(proximosEventos([], hoyISO)).toEqual([]);
  });
});

describe("esHoy", () => {
  const hoyISO = "2026-06-07";
  it("verdadero para la fecha exacta de hoy", () => {
    expect(esHoy(2026, 5, 7, hoyISO)).toBe(true);
  });
  it("falso para otro día, mes o año", () => {
    expect(esHoy(2026, 5, 8, hoyISO)).toBe(false);
    expect(esHoy(2026, 6, 7, hoyISO)).toBe(false);
    expect(esHoy(2025, 5, 7, hoyISO)).toBe(false);
  });
});

/* ───────────────────────── Conteos / resumen ─────────────────────────── */

describe("contarPorTipo", () => {
  it("cuenta cada tipo", () => {
    const r = contarPorTipo([tenida, cumple, obolo, obolo]);
    expect(r).toEqual({ tenida: 1, cumple: 1, obolo: 2 });
  });
  it("ceros para lista vacía", () => {
    expect(contarPorTipo([])).toEqual({ tenida: 0, cumple: 0, obolo: 0 });
  });
});

describe("totalObolos", () => {
  it("suma solo los montos de óbolos en Bs", () => {
    const o2 = ev({ id: "o2", tipo: "obolo", monto: 150 });
    expect(totalObolos([tenida, cumple, obolo, o2])).toBe(400);
  });
  it("trata óbolo sin monto como 0", () => {
    const sinMonto = ev({ id: "o3", tipo: "obolo", monto: undefined });
    expect(totalObolos([sinMonto])).toBe(0);
  });
  it("cero para lista vacía", () => {
    expect(totalObolos([])).toBe(0);
  });
});

/* ───────────────────────────── Render de texto ───────────────────────────── */

describe("tituloCorto", () => {
  it("tenida muestra subtipo y grado abreviado", () => {
    expect(tituloCorto(tenida, gradoAbrev)).toBe("Ordinaria · M∴M∴");
  });
  it("tenida sin subtipo usa 'Tenida'", () => {
    const t = ev({ id: "tx", tipo: "tenida", grado: 1, subtipoTenida: undefined });
    expect(tituloCorto(t, gradoAbrev)).toBe("Tenida · Apr∴");
  });
  it("cumple y óbolo usan el título tal cual", () => {
    expect(tituloCorto(cumple, gradoAbrev)).toBe("Carlos Ramírez");
    expect(tituloCorto(obolo, gradoAbrev)).toBe("Juan Pérez");
  });
});

describe("detalleEvento", () => {
  it("tenida describe tipo, grado y lugar", () => {
    expect(detalleEvento(tenida, gradoAbrev, formatBs)).toBe("Tenida Ordinaria en M∴M∴ — Templo Mayor");
  });
  it("cumple describe aniversario natalicio", () => {
    expect(detalleEvento(cumple, gradoAbrev, formatBs)).toContain("Aniversario natalicio de Carlos Ramírez");
  });
  it("óbolo incluye concepto, monto en Bs y estado", () => {
    const d = detalleEvento(obolo, gradoAbrev, formatBs);
    expect(d).toContain("Capitación");
    expect(d).toContain("Bs");
    expect(d).toContain("Pendiente");
  });
  it("óbolo en mora refleja el estado correcto", () => {
    const mora = ev({ id: "om", tipo: "obolo", estadoObolo: "mora", monto: 100, concepto: "Capitación", titulo: "X" });
    expect(detalleEvento(mora, gradoAbrev, formatBs)).toContain("En mora");
  });
});

describe("lineaSecundaria", () => {
  it("tenida muestra subtipo, grado y lugar", () => {
    expect(lineaSecundaria(tenida, gradoAbrev, formatBs)).toBe("Ordinaria en M∴M∴ · Templo Mayor");
  });
  it("cumple muestra aniversario y grado", () => {
    expect(lineaSecundaria(cumple, gradoAbrev, formatBs)).toBe("Aniversario natalicio · Comp∴");
  });
  it("óbolo muestra concepto y monto", () => {
    const l = lineaSecundaria(obolo, gradoAbrev, formatBs);
    expect(l).toContain("Capitación");
    expect(l).toContain("Bs");
  });
  it("óbolo sin monto no añade separador de monto", () => {
    const sinMonto = ev({ id: "os", tipo: "obolo", concepto: "Donación", monto: undefined });
    expect(lineaSecundaria(sinMonto, gradoAbrev, formatBs)).toBe("Donación");
  });
});

describe("tituloDiaSeleccionado", () => {
  it("arma '7 de Junio de 2026'", () => {
    expect(tituloDiaSeleccionado(2026, 5, 7)).toBe("7 de Junio de 2026");
  });
  it("usa el mes correcto del arreglo MESES", () => {
    expect(tituloDiaSeleccionado(2025, 0, 1)).toBe("1 de Enero de 2025");
    expect(tituloDiaSeleccionado(2025, 11, 31)).toBe("31 de Diciembre de 2025");
  });
});
