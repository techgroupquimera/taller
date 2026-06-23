import { describe, it, expect } from "vitest";
import {
  calcularSaldo,
  porFechaDesc,
  porFechaAsc,
  soloBeneficencia,
  filtrarMovimientos,
  fechaISO,
  categoriasDisponibles,
  resumenPorCategoria,
  conSaldoAcumulado,
  construirQuery,
  hrefConFiltros,
  normalizarTipo,
  normalizarFecha,
} from "@/app/(app)/tesoreria/logic";
import type { Movimiento } from "@/lib/types";

// ───────────────────────── Fábrica determinista ─────────────────────────

function mov(
  p: Partial<Movimiento> & { id: string; fecha: string; tipo: Movimiento["tipo"]; monto: number }
): Movimiento {
  return {
    logia_id: "L1",
    categoria: "Capitación",
    descripcion: null,
    moneda: "BOB",
    miembro_id: null,
    obolo_id: null,
    registrado_por: null,
    es_beneficencia: false,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Movimiento;
}

// ───────────────────────── calcularSaldo ─────────────────────────

describe("calcularSaldo", () => {
  it("camino feliz: suma ingresos y egresos en Bs y resta", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 1500 }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "ingreso", monto: 500 }),
      mov({ id: "c", fecha: "2026-01-03T00:00:00Z", tipo: "egreso", monto: 800 }),
    ];
    expect(calcularSaldo(movs)).toEqual({ ingresos: 2000, egresos: 800, saldo: 1200 });
  });

  it("vacío: todo en cero", () => {
    expect(calcularSaldo([])).toEqual({ ingresos: 0, egresos: 0, saldo: 0 });
  });

  it("saldo negativo cuando los egresos superan ingresos", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 100 }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "egreso", monto: 350 }),
    ];
    expect(calcularSaldo(movs).saldo).toBe(-250);
  });

  it("maneja montos decimales en Bs", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 150.5 }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "egreso", monto: 50.25 }),
    ];
    const s = calcularSaldo(movs);
    expect(s.ingresos).toBeCloseTo(150.5);
    expect(s.egresos).toBeCloseTo(50.25);
    expect(s.saldo).toBeCloseTo(100.25);
  });
});

// ───────────────────────── porFechaDesc / porFechaAsc ─────────────────────────

describe("porFechaDesc / porFechaAsc", () => {
  const a = mov({ id: "a", fecha: "2026-01-10T00:00:00Z", tipo: "ingreso", monto: 1 });
  const b = mov({ id: "b", fecha: "2026-03-10T00:00:00Z", tipo: "ingreso", monto: 1 });

  it("asc: más antiguo primero", () => {
    expect(porFechaAsc(a, b)).toBeLessThan(0);
    expect(porFechaAsc(b, a)).toBeGreaterThan(0);
  });
  it("desc: más reciente primero", () => {
    expect(porFechaDesc(a, b)).toBeGreaterThan(0);
    expect(porFechaDesc(b, a)).toBeLessThan(0);
  });
  it("misma fecha devuelve 0", () => {
    const c = mov({ id: "c", fecha: "2026-01-10T00:00:00Z", tipo: "egreso", monto: 9 });
    expect(porFechaAsc(a, c)).toBe(0);
    expect(porFechaDesc(a, c)).toBe(0);
  });
  it("sirven como comparadores de Array.sort", () => {
    const arr = [
      mov({ id: "x", fecha: "2026-05-01T00:00:00Z", tipo: "ingreso", monto: 1 }),
      mov({ id: "y", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 1 }),
      mov({ id: "z", fecha: "2026-03-01T00:00:00Z", tipo: "ingreso", monto: 1 }),
    ];
    expect([...arr].sort(porFechaAsc).map((m) => m.id)).toEqual(["y", "z", "x"]);
    expect([...arr].sort(porFechaDesc).map((m) => m.id)).toEqual(["x", "z", "y"]);
  });
});

// ───────────────────────── soloBeneficencia ─────────────────────────

describe("soloBeneficencia", () => {
  it("filtra solo el Tronco de Beneficencia", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 100, es_beneficencia: true }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "ingreso", monto: 200, es_beneficencia: false }),
      mov({ id: "c", fecha: "2026-01-03T00:00:00Z", tipo: "egreso", monto: 50, es_beneficencia: true }),
    ];
    expect(soloBeneficencia(movs).map((m) => m.id)).toEqual(["a", "c"]);
  });
  it("vacío devuelve vacío", () => {
    expect(soloBeneficencia([])).toEqual([]);
  });
  it("sin movimientos de beneficencia devuelve vacío", () => {
    const movs = [mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 100 })];
    expect(soloBeneficencia(movs)).toEqual([]);
  });
});

// ───────────────────────── filtrarMovimientos ─────────────────────────

describe("filtrarMovimientos", () => {
  // Usamos mediodía UTC para que la fecha local (que es lo que compara
  // filtrarMovimientos vía fechaISO) sea estable en cualquier huso horario
  // razonable del runner.
  const ms = [
    mov({ id: "m1", fecha: "2026-01-15T12:00:00Z", tipo: "ingreso", monto: 100, categoria: "Capitación" }),
    mov({ id: "m2", fecha: "2026-02-15T12:00:00Z", tipo: "egreso", monto: 200, categoria: "Ágape" }),
    mov({ id: "m3", fecha: "2026-03-15T12:00:00Z", tipo: "ingreso", monto: 300, categoria: "Capitación" }),
  ];
  // Día local de cada movimiento (independiente del huso del runner).
  const d1 = fechaISO(ms[0].fecha);
  const d2 = fechaISO(ms[1].fecha);
  const d3 = fechaISO(ms[2].fecha);

  it("sin filtros devuelve todo", () => {
    expect(filtrarMovimientos(ms, {}).map((m) => m.id)).toEqual(["m1", "m2", "m3"]);
  });
  it("filtra por tipo", () => {
    expect(filtrarMovimientos(ms, { tipo: "ingreso" }).map((m) => m.id)).toEqual(["m1", "m3"]);
  });
  it("filtra por categoría", () => {
    expect(filtrarMovimientos(ms, { categoria: "Capitación" }).map((m) => m.id)).toEqual(["m1", "m3"]);
  });
  it("filtra por rango de fechas inclusivo (desde/hasta)", () => {
    expect(filtrarMovimientos(ms, { desde: d2, hasta: d2 }).map((m) => m.id)).toEqual(["m2"]);
  });
  it("borde: 'desde' inclusivo en el mismo día", () => {
    expect(filtrarMovimientos(ms, { desde: d3 }).map((m) => m.id)).toEqual(["m3"]);
  });
  it("borde: 'hasta' inclusivo en el mismo día", () => {
    expect(filtrarMovimientos(ms, { hasta: d1 }).map((m) => m.id)).toEqual(["m1"]);
  });
  it("combina filtros (AND)", () => {
    expect(filtrarMovimientos(ms, { tipo: "ingreso", desde: d2 }).map((m) => m.id)).toEqual(["m3"]);
  });
  it("no muta la entrada", () => {
    const copia = ms.map((m) => m.id);
    filtrarMovimientos(ms, { tipo: "ingreso" });
    expect(ms.map((m) => m.id)).toEqual(copia);
  });
});

// ───────────────────────── fechaISO ─────────────────────────

describe("fechaISO", () => {
  it("extrae la fecha local (YYYY-MM-DD) de un datetime a mediodía UTC", () => {
    // Mediodía UTC: la fecha local es la misma en cualquier huso razonable.
    expect(fechaISO("2026-06-07T12:00:00Z")).toBe("2026-06-07");
  });
  it("devuelve un YYYY-MM-DD válido de 10 caracteres para una fecha parseable", () => {
    const out = fechaISO("2026-06-07T12:00:00Z");
    expect(out).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(out).toHaveLength(10);
  });
  it("valor no parseable devuelve los primeros 10 caracteres", () => {
    expect(fechaISO("no-es-una-fecha-valida")).toBe("no-es-una-");
  });
});

// ───────────────────────── categoriasDisponibles ─────────────────────────

describe("categoriasDisponibles", () => {
  it("combina sugeridas con las de los datos sin duplicar y ordena (es)", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 1, categoria: "Ágape" }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "ingreso", monto: 1, categoria: "Donación" }),
    ];
    const out = categoriasDisponibles(["Capitación", "Ágape"], movs);
    expect(out).toEqual(["Ágape", "Capitación", "Donación"]);
  });
  it("sin movimientos devuelve solo las sugeridas ordenadas", () => {
    expect(categoriasDisponibles(["Zeta", "Alfa"], [])).toEqual(["Alfa", "Zeta"]);
  });
  it("sin sugeridas devuelve solo las de los datos", () => {
    const movs = [mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 1, categoria: "Única" })];
    expect(categoriasDisponibles([], movs)).toEqual(["Única"]);
  });
});

// ───────────────────────── resumenPorCategoria ─────────────────────────

describe("resumenPorCategoria", () => {
  it("agrega por categoría con neto, total, cantidad y porcentaje, ordenado por total desc", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 600, categoria: "Capitación" }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "egreso", monto: 200, categoria: "Capitación" }),
      mov({ id: "c", fecha: "2026-01-03T00:00:00Z", tipo: "egreso", monto: 200, categoria: "Ágape" }),
    ];
    const r = resumenPorCategoria(movs);
    // gran total movido = (600+200) + 200 = 1000
    expect(r.map((x) => x.categoria)).toEqual(["Capitación", "Ágape"]);
    const cap = r[0];
    expect(cap).toMatchObject({
      categoria: "Capitación",
      ingresos: 600,
      egresos: 200,
      neto: 400,
      total: 800,
      cantidad: 2,
    });
    expect(cap.porcentaje).toBeCloseTo(80);
    expect(r[1].porcentaje).toBeCloseTo(20);
  });

  it("vacío devuelve []", () => {
    expect(resumenPorCategoria([])).toEqual([]);
  });

  it("gran total 0 no divide por cero (porcentaje 0)", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 0, categoria: "X" }),
    ];
    const r = resumenPorCategoria(movs);
    expect(r[0].total).toBe(0);
    expect(r[0].porcentaje).toBe(0);
  });

  it("los porcentajes suman ~100 con varias categorías", () => {
    const movs = [
      mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 100, categoria: "A" }),
      mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "ingreso", monto: 300, categoria: "B" }),
    ];
    const total = resumenPorCategoria(movs).reduce((s, x) => s + x.porcentaje, 0);
    expect(total).toBeCloseTo(100);
  });
});

// ───────────────────────── conSaldoAcumulado ─────────────────────────

describe("conSaldoAcumulado", () => {
  const movs = [
    mov({ id: "a", fecha: "2026-01-01T00:00:00Z", tipo: "ingreso", monto: 1000 }),
    mov({ id: "b", fecha: "2026-01-02T00:00:00Z", tipo: "egreso", monto: 400 }),
    mov({ id: "c", fecha: "2026-01-03T00:00:00Z", tipo: "ingreso", monto: 200 }),
  ];

  it("asc: acumulado correcto en orden cronológico", () => {
    const out = conSaldoAcumulado(movs, "asc");
    expect(out.map((x) => x.movimiento.id)).toEqual(["a", "b", "c"]);
    expect(out.map((x) => x.acumulado)).toEqual([1000, 600, 800]);
  });

  it("desc (por defecto): orden invertido pero acumulado calculado cronológicamente", () => {
    const out = conSaldoAcumulado(movs);
    expect(out.map((x) => x.movimiento.id)).toEqual(["c", "b", "a"]);
    expect(out.map((x) => x.acumulado)).toEqual([800, 600, 1000]);
  });

  it("la última fila asc coincide con el saldo total", () => {
    const out = conSaldoAcumulado(movs, "asc");
    expect(out[out.length - 1].acumulado).toBe(calcularSaldo(movs).saldo);
  });

  it("vacío devuelve []", () => {
    expect(conSaldoAcumulado([])).toEqual([]);
  });

  it("no muta la entrada (orden original intacto)", () => {
    const orden = movs.map((m) => m.id);
    conSaldoAcumulado(movs, "desc");
    expect(movs.map((m) => m.id)).toEqual(orden);
  });
});

// ───────────────────────── construirQuery ─────────────────────────

describe("construirQuery", () => {
  it("arma la query omitiendo vacíos", () => {
    expect(construirQuery({ tipo: "ingreso", categoria: "Capitación" })).toBe(
      "tipo=ingreso&categoria=Capitaci%C3%B3n"
    );
  });
  it("sin filtros devuelve cadena vacía", () => {
    expect(construirQuery({})).toBe("");
  });
  it("incluye desde/hasta cuando están presentes", () => {
    expect(construirQuery({ desde: "2026-01-01", hasta: "2026-12-31" })).toBe(
      "desde=2026-01-01&hasta=2026-12-31"
    );
  });
});

// ───────────────────────── hrefConFiltros ─────────────────────────

describe("hrefConFiltros", () => {
  it("conserva filtros existentes y aplica el parche", () => {
    expect(hrefConFiltros("/tesoreria", { tipo: "ingreso" }, { categoria: "Ágape" })).toBe(
      "/tesoreria?tipo=ingreso&categoria=%C3%81gape"
    );
  });
  it("un campo en undefined lo elimina", () => {
    expect(hrefConFiltros("/tesoreria", { tipo: "ingreso", categoria: "Ágape" }, { categoria: undefined })).toBe(
      "/tesoreria?tipo=ingreso"
    );
  });
  it("sin filtros resultantes devuelve solo la base", () => {
    expect(hrefConFiltros("/tesoreria", {}, {})).toBe("/tesoreria");
    expect(hrefConFiltros("/tesoreria", { tipo: "ingreso" }, { tipo: undefined })).toBe("/tesoreria");
  });
});

// ───────────────────────── normalizarTipo ─────────────────────────

describe("normalizarTipo", () => {
  it("acepta valores válidos", () => {
    expect(normalizarTipo("ingreso")).toBe("ingreso");
    expect(normalizarTipo("egreso")).toBe("egreso");
  });
  it("rechaza valores inválidos o vacíos -> undefined", () => {
    expect(normalizarTipo("otro")).toBeUndefined();
    expect(normalizarTipo("")).toBeUndefined();
    expect(normalizarTipo(undefined)).toBeUndefined();
  });
});

// ───────────────────────── normalizarFecha ─────────────────────────

describe("normalizarFecha", () => {
  it("acepta YYYY-MM-DD válida", () => {
    expect(normalizarFecha("2026-06-07")).toBe("2026-06-07");
  });
  it("recorta espacios alrededor", () => {
    expect(normalizarFecha("  2026-06-07  ")).toBe("2026-06-07");
  });
  it("rechaza formatos que no son YYYY-MM-DD", () => {
    expect(normalizarFecha("07/06/2026")).toBeUndefined();
    expect(normalizarFecha("2026-6-7")).toBeUndefined();
    expect(normalizarFecha("2026-06-07T10:00:00Z")).toBeUndefined();
  });
  it("rechaza fecha con formato correcto pero inválida en el calendario", () => {
    expect(normalizarFecha("2026-13-40")).toBeUndefined();
  });
  it("undefined / vacío devuelven undefined", () => {
    expect(normalizarFecha(undefined)).toBeUndefined();
    expect(normalizarFecha("")).toBeUndefined();
  });
});
