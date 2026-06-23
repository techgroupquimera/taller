import { describe, it, expect } from "vitest";
import {
  ESTADOS_OBOLO,
  RE_PERIODO,
  esPeriodoValido,
  periodoDe,
  anioDePeriodo,
  periodosDisponibles,
  normalizarTexto,
  nombreDe,
  compararPorNombre,
  obolosDePeriodo,
  filtrarPorEstado,
  prioridadEstado,
  ordenarObolos,
  diasVencido,
  estaVencido,
  calcularRecargo,
  recargoDeObolo,
  totalConRecargo,
  RECARGO_DEFAULT,
  sumarMontos,
  resumenPeriodo,
  porcentaje,
  porcentajeCumplimiento,
  medianaMonto,
  resumenAnualPorHermano,
  vencimientoPorDefecto,
  miembrosSinObolo,
  obolosAVencer,
  csvEscape,
  csvRow,
  estadoOboloLabel,
  generarCsvObolos,
  generarCsvResumenAnual,
  nombreArchivoObolos,
  nombreArchivoAnual,
  CSV_HEADERS_OBOLOS,
  CSV_HEADERS_ANUAL,
  type MiembroLike,
} from "@/app/(app)/obolos/logic";
import type { Obolo } from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

function obolo(p: Partial<Obolo> & { id: string }): Obolo {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    periodo: "2026-06",
    concepto: "Capitación",
    monto: 150,
    moneda: "BOB",
    estado: "pendiente",
    fecha_vencimiento: null,
    fecha_pago: null,
    metodo: null,
    created_at: "2026-06-01T00:00:00.000Z",
    ...p,
  };
}

function miembro(p: Partial<MiembroLike> & { id: string }): MiembroLike {
  return {
    nombres: "Juan",
    apellidos: "Pérez",
    grado: 3,
    foto_url: null,
    ...p,
  };
}

const AHORA = new Date("2026-06-20T12:00:00.000Z");

// ───────────────────────────── Periodo ─────────────────────────────

describe("periodos", () => {
  it("RE_PERIODO valida AAAA-MM", () => {
    expect(RE_PERIODO.test("2026-06")).toBe(true);
    expect(RE_PERIODO.test("2026-13")).toBe(false);
    expect(RE_PERIODO.test("2026-00")).toBe(false);
    expect(RE_PERIODO.test("2026-6")).toBe(false);
  });

  it("esPeriodoValido acepta válidos y rechaza basura", () => {
    expect(esPeriodoValido("2026-01")).toBe(true);
    expect(esPeriodoValido("2026-12")).toBe(true);
    expect(esPeriodoValido("")).toBe(false);
    expect(esPeriodoValido(null)).toBe(false);
    expect(esPeriodoValido(undefined)).toBe(false);
    expect(esPeriodoValido("junio")).toBe(false);
  });

  it("periodoDe deriva el periodo de una fecha", () => {
    expect(periodoDe(new Date("2026-06-20T00:00:00Z"))).toBe("2026-06");
    expect(periodoDe(new Date("2026-01-05T00:00:00Z"))).toBe("2026-01");
  });

  it("periodoDe con fecha inválida cae a 1970-01", () => {
    expect(periodoDe(new Date("no-es-fecha"))).toBe("1970-01");
  });

  it("anioDePeriodo extrae el año o null", () => {
    expect(anioDePeriodo("2026-06")).toBe(2026);
    expect(anioDePeriodo("basura")).toBeNull();
  });

  it("periodosDisponibles garantiza el actual, deduplica y ordena desc", () => {
    const obolos = [
      { periodo: "2026-05" },
      { periodo: "2026-05" },
      { periodo: "2025-12" },
      { periodo: "malo" },
    ];
    expect(periodosDisponibles(obolos, "2026-06")).toEqual([
      "2026-06",
      "2026-05",
      "2025-12",
    ]);
  });

  it("periodosDisponibles con lista vacía devuelve solo el actual", () => {
    expect(periodosDisponibles([], "2026-06")).toEqual(["2026-06"]);
  });
});

// ───────────────────────────── Nombre / orden ─────────────────────────────

describe("nombre y orden", () => {
  it("normalizarTexto quita tildes y baja a minúsculas", () => {
    expect(normalizarTexto("PÉREZ")).toBe("perez");
    expect(normalizarTexto("  Ándrés  ")).toBe("andres");
  });

  it("nombreDe arma nombre completo o texto neutro", () => {
    expect(nombreDe(miembro({ id: "x", nombres: "Ana", apellidos: "Lima" }))).toBe("Ana Lima");
    expect(nombreDe(null)).toBe("Hermano desconocido");
    expect(nombreDe(undefined)).toBe("Hermano desconocido");
  });

  it("compararPorNombre ordena por apellido tolerante a tildes", () => {
    const a = miembro({ id: "a", apellidos: "Áez", nombres: "Z" });
    const b = miembro({ id: "b", apellidos: "Baez", nombres: "A" });
    expect(compararPorNombre(a, b)).toBeLessThan(0);
    expect(compararPorNombre(b, a)).toBeGreaterThan(0);
    expect(compararPorNombre(null, null)).toBe(0);
  });
});

// ───────────────────────────── Filtro y orden ─────────────────────────────

describe("filtro y orden de óbolos", () => {
  it("obolosDePeriodo filtra sin mutar", () => {
    const arr = [obolo({ id: "1", periodo: "2026-06" }), obolo({ id: "2", periodo: "2026-05" })];
    const out = obolosDePeriodo(arr, "2026-06");
    expect(out.map((o) => o.id)).toEqual(["1"]);
    expect(arr).toHaveLength(2);
  });

  it("filtrarPorEstado: todos no filtra; estado concreto sí", () => {
    const arr = [
      obolo({ id: "1", estado: "pagado" }),
      obolo({ id: "2", estado: "mora" }),
    ];
    expect(filtrarPorEstado(arr, "todos")).toHaveLength(2);
    expect(filtrarPorEstado(arr, "mora").map((o) => o.id)).toEqual(["2"]);
    // copia, no referencia
    expect(filtrarPorEstado(arr, "todos")).not.toBe(arr);
  });

  it("prioridadEstado: mora primero, exento al final", () => {
    expect(prioridadEstado("mora")).toBe(0);
    expect(prioridadEstado("exento")).toBe(3);
    expect(prioridadEstado("pendiente")).toBeLessThan(prioridadEstado("pagado"));
    expect(ESTADOS_OBOLO[0]).toBe("mora");
  });

  it("ordenarObolos: por estado y luego por nombre, sin mutar", () => {
    const arr = [
      obolo({ id: "p", estado: "pagado", miembro_id: "m2" }),
      obolo({ id: "m", estado: "mora", miembro_id: "m1" }),
    ];
    const por = new Map<string, MiembroLike>([
      ["m1", miembro({ id: "m1", apellidos: "Zarate" })],
      ["m2", miembro({ id: "m2", apellidos: "Alba" })],
    ]);
    const out = ordenarObolos(arr, por);
    expect(out.map((o) => o.id)).toEqual(["m", "p"]);
    expect(arr[0].id).toBe("p"); // original intacto
  });

  it("ordenarObolos: empate de estado se desempata por nombre", () => {
    const arr = [
      obolo({ id: "a", estado: "mora", miembro_id: "m2" }),
      obolo({ id: "b", estado: "mora", miembro_id: "m1" }),
    ];
    const por = new Map<string, MiembroLike>([
      ["m1", miembro({ id: "m1", apellidos: "Alba" })],
      ["m2", miembro({ id: "m2", apellidos: "Zarate" })],
    ]);
    expect(ordenarObolos(arr, por).map((o) => o.id)).toEqual(["b", "a"]);
  });
});

// ───────────────────────────── Vencimiento / mora ─────────────────────────────

describe("vencimiento y mora", () => {
  it("diasVencido cuenta días pasados; 0 si no venció o sin fecha", () => {
    expect(diasVencido("2026-06-10", AHORA)).toBe(10);
    expect(diasVencido("2026-06-25", AHORA)).toBe(0); // futuro
    expect(diasVencido(null, AHORA)).toBe(0);
    expect(diasVencido("fecha-mala", AHORA)).toBe(0);
  });

  it("estaVencido solo para pendiente/mora con vencimiento pasado", () => {
    expect(estaVencido({ estado: "pendiente", fecha_vencimiento: "2026-06-10" }, AHORA)).toBe(true);
    expect(estaVencido({ estado: "mora", fecha_vencimiento: "2026-06-10" }, AHORA)).toBe(true);
    expect(estaVencido({ estado: "pagado", fecha_vencimiento: "2026-06-10" }, AHORA)).toBe(false);
    expect(estaVencido({ estado: "exento", fecha_vencimiento: "2026-06-10" }, AHORA)).toBe(false);
    expect(estaVencido({ estado: "pendiente", fecha_vencimiento: "2026-06-25" }, AHORA)).toBe(false);
  });

  it("calcularRecargo: 0 dentro de gracia, lineal después, con tope", () => {
    // gracia 5 días → 5 días no genera recargo
    expect(calcularRecargo(150, 5)).toBe(0);
    expect(calcularRecargo(150, 0)).toBe(0);
    expect(calcularRecargo(0, 100)).toBe(0); // monto no positivo
    // 35 días: efectivos=30, tasaDiaria=0.02/30, 150*0.02/30*30 = 3
    expect(calcularRecargo(150, 35)).toBeCloseTo(3, 2);
    // tope 50%: muchos días no superan 75
    expect(calcularRecargo(150, 100000)).toBe(75);
  });

  it("calcularRecargo respeta params personalizados", () => {
    // sin gracia, 10% mensual, 30 días efectivos → 150*0.1/30*30 = 15
    expect(calcularRecargo(150, 30, { tasaMensual: 0.1, diasGracia: 0 })).toBeCloseTo(15, 2);
    expect(RECARGO_DEFAULT.tasaMensual).toBe(0.02);
  });

  it("recargoDeObolo: 0 si no está vencido, valor si lo está", () => {
    const venc = obolo({ id: "1", estado: "mora", fecha_vencimiento: "2026-05-10", monto: 150 });
    expect(recargoDeObolo(venc, AHORA)).toBeGreaterThan(0);
    const pagado = obolo({ id: "2", estado: "pagado", fecha_vencimiento: "2026-05-10" });
    expect(recargoDeObolo(pagado, AHORA)).toBe(0);
  });

  it("totalConRecargo suma monto + recargo", () => {
    const venc = obolo({ id: "1", estado: "mora", fecha_vencimiento: "2026-05-10", monto: 150 });
    const r = recargoDeObolo(venc, AHORA);
    expect(totalConRecargo(venc, AHORA)).toBeCloseTo(150 + r, 2);
    const noVenc = obolo({ id: "2", estado: "pagado", monto: 150 });
    expect(totalConRecargo(noVenc, AHORA)).toBe(150);
  });
});

// ───────────────────────────── Totales del periodo ─────────────────────────────

describe("resumen del periodo", () => {
  it("sumarMontos suma todo o según predicado", () => {
    const arr = [obolo({ id: "1", monto: 100 }), obolo({ id: "2", monto: 50, estado: "pagado" })];
    expect(sumarMontos(arr)).toBe(150);
    expect(sumarMontos(arr, (o) => o.estado === "pagado")).toBe(50);
    expect(sumarMontos([])).toBe(0);
  });

  it("resumenPeriodo calcula recaudado, pendiente, mora, exento y conteos", () => {
    const arr = [
      obolo({ id: "1", estado: "pagado", monto: 100 }),
      obolo({ id: "2", estado: "pendiente", monto: 100, fecha_vencimiento: "2026-06-25" }),
      obolo({ id: "3", estado: "mora", monto: 100, fecha_vencimiento: "2026-05-10" }),
      obolo({ id: "4", estado: "exento", monto: 100 }),
    ];
    const r = resumenPeriodo(arr, AHORA);
    expect(r.total).toBe(4);
    expect(r.recaudado).toBe(100);
    expect(r.pendiente).toBe(100);
    expect(r.enMora).toBe(100);
    expect(r.exento).toBe(100);
    expect(r.pagados).toBe(1);
    expect(r.morosos).toBe(1);
    expect(r.recargos).toBeGreaterThan(0); // el de mora vencido
    expect(r.porCobrar).toBeCloseTo(r.pendiente + r.enMora + r.recargos, 2);
  });

  it("resumenPeriodo de lista vacía es todo cero", () => {
    const r = resumenPeriodo([], AHORA);
    expect(r).toMatchObject({
      total: 0,
      recaudado: 0,
      pendiente: 0,
      enMora: 0,
      exento: 0,
      recargos: 0,
      porCobrar: 0,
      pagados: 0,
      morosos: 0,
    });
  });

  it("porcentaje evita división por cero y redondea", () => {
    expect(porcentaje(1, 4)).toBe(25);
    expect(porcentaje(1, 3)).toBe(33);
    expect(porcentaje(5, 0)).toBe(0);
  });

  it("porcentajeCumplimiento: pagado sobre exigible (sin exentos)", () => {
    const arr = [
      obolo({ id: "1", estado: "pagado", monto: 100 }),
      obolo({ id: "2", estado: "pendiente", monto: 100 }),
      obolo({ id: "3", estado: "exento", monto: 9999 }),
    ];
    expect(porcentajeCumplimiento(arr)).toBe(50);
    expect(porcentajeCumplimiento([])).toBe(0);
    // todo exento → exigible 0 → 0%
    expect(porcentajeCumplimiento([obolo({ id: "x", estado: "exento", monto: 100 })])).toBe(0);
  });

  it("medianaMonto: impar, par y fallback", () => {
    expect(medianaMonto([100, 200, 300])).toBe(200);
    expect(medianaMonto([100, 200])).toBe(150);
    expect(medianaMonto([])).toBe(150);
    expect(medianaMonto([], 80)).toBe(80);
  });
});

// ───────────────────────────── Resumen anual ─────────────────────────────

describe("resumen anual por hermano", () => {
  it("agrupa por miembro del año, calcula montos y ordena por cumplimiento asc", () => {
    const por = new Map<string, MiembroLike>([
      ["m1", miembro({ id: "m1", nombres: "Ana", apellidos: "Lima", grado: 3 })],
      ["m2", miembro({ id: "m2", nombres: "Beto", apellidos: "Mas", grado: 1 })],
    ]);
    const obolos = [
      // m1: 1 pagado, 1 pendiente → cumplimiento 50%
      obolo({ id: "a", miembro_id: "m1", periodo: "2026-01", estado: "pagado", monto: 100 }),
      obolo({ id: "b", miembro_id: "m1", periodo: "2026-02", estado: "pendiente", monto: 100 }),
      // m2: 1 pagado → cumplimiento 100%
      obolo({ id: "c", miembro_id: "m2", periodo: "2026-03", estado: "pagado", monto: 100 }),
      // fuera del año, se ignora
      obolo({ id: "d", miembro_id: "m1", periodo: "2025-12", estado: "pagado", monto: 999 }),
    ];
    const filas = resumenAnualPorHermano(obolos, 2026, por);
    expect(filas).toHaveLength(2);
    // m1 (50%) antes que m2 (100%)
    expect(filas[0].miembroId).toBe("m1");
    expect(filas[0].nombre).toBe("Ana Lima");
    expect(filas[0].total).toBe(2);
    expect(filas[0].pagados).toBe(1);
    expect(filas[0].pendientes).toBe(1);
    expect(filas[0].aportado).toBe(100);
    expect(filas[0].adeudado).toBe(100);
    expect(filas[0].cumplimiento).toBe(50);
    expect(filas[1].miembroId).toBe("m2");
    expect(filas[1].cumplimiento).toBe(100);
  });

  it("año sin óbolos devuelve lista vacía", () => {
    expect(resumenAnualPorHermano([], 2026, new Map())).toEqual([]);
  });

  it("miembro desconocido en el mapa usa nombre y grado neutros", () => {
    const filas = resumenAnualPorHermano(
      [obolo({ id: "a", miembro_id: "mX", periodo: "2026-01", estado: "mora", monto: 50 })],
      2026,
      new Map(),
    );
    expect(filas[0].nombre).toBe("Hermano desconocido");
    expect(filas[0].grado).toBe(0);
    expect(filas[0].enMora).toBe(1);
    expect(filas[0].adeudado).toBe(50);
  });
});

// ───────────────────────────── Generación ─────────────────────────────

describe("generación de óbolos", () => {
  it("vencimientoPorDefecto arma AAAA-MM-DD con día por defecto 10", () => {
    expect(vencimientoPorDefecto("2026-06")).toBe("2026-06-10");
    expect(vencimientoPorDefecto("2026-06", 5)).toBe("2026-06-05");
  });

  it("miembrosSinObolo devuelve solo los que faltan", () => {
    const activos = [{ id: "m1" }, { id: "m2" }, { id: "m3" }];
    const existentes = [{ miembro_id: "m2" }];
    expect(miembrosSinObolo(activos, existentes)).toEqual(["m1", "m3"]);
    expect(miembrosSinObolo(activos, activos.map((a) => ({ miembro_id: a.id })))).toEqual([]);
  });

  it("obolosAVencer: solo pendientes ya vencidos", () => {
    const arr = [
      obolo({ id: "1", estado: "pendiente", fecha_vencimiento: "2026-06-10" }),
      obolo({ id: "2", estado: "pendiente", fecha_vencimiento: "2026-06-25" }),
      obolo({ id: "3", estado: "mora", fecha_vencimiento: "2026-06-01" }),
      obolo({ id: "4", estado: "pagado", fecha_vencimiento: "2026-06-01" }),
    ];
    expect(obolosAVencer(arr, AHORA)).toEqual(["1"]);
  });
});

// ───────────────────────────── CSV ─────────────────────────────

describe("CSV", () => {
  it("csvEscape entrecomilla cuando hay comas, comillas o saltos", () => {
    expect(csvEscape("simple")).toBe("simple");
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('di"jo')).toBe('"di""jo"');
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(150)).toBe("150");
  });

  it("csvRow une campos escapando", () => {
    expect(csvRow(["a", "b,c", 1])).toBe('a,"b,c",1');
  });

  it("estadoOboloLabel traduce estados", () => {
    expect(estadoOboloLabel("mora")).toBe("En mora");
    expect(estadoOboloLabel("pagado")).toBe("Pagado");
  });

  it("generarCsvObolos: BOM, cabecera, una fila por óbolo con CRLF", () => {
    const por = new Map<string, MiembroLike>([
      ["m1", miembro({ id: "m1", nombres: "Ana", apellidos: "Lima", grado: 3 })],
    ]);
    const csv = generarCsvObolos(
      [obolo({ id: "1", miembro_id: "m1", estado: "pagado", monto: 150 })],
      por,
      AHORA,
    );
    expect(csv.charCodeAt(0)).toBe(0xfeff); // BOM
    const lineas = csv.slice(1).split("\r\n");
    expect(lineas[0]).toBe(CSV_HEADERS_OBOLOS.join(","));
    expect(lineas).toHaveLength(2);
    expect(lineas[1]).toContain("Ana Lima");
    expect(lineas[1]).toContain("Maestro");
    expect(lineas[1]).toContain("Pagado");
  });

  it("generarCsvResumenAnual: BOM, cabecera y filas", () => {
    const por = new Map<string, MiembroLike>([
      ["m1", miembro({ id: "m1", nombres: "Ana", apellidos: "Lima", grado: 3 })],
    ]);
    const filas = resumenAnualPorHermano(
      [obolo({ id: "1", miembro_id: "m1", periodo: "2026-01", estado: "pagado", monto: 100 })],
      2026,
      por,
    );
    const csv = generarCsvResumenAnual(filas);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lineas = csv.slice(1).split("\r\n");
    expect(lineas[0]).toBe(CSV_HEADERS_ANUAL.join(","));
    expect(lineas).toHaveLength(2);
    expect(lineas[1]).toContain("Ana Lima");
  });

  it("nombres de archivo CSV", () => {
    expect(nombreArchivoObolos("2026-06")).toBe("obolos-2026-06.csv");
    expect(nombreArchivoAnual(2026)).toBe("obolos-resumen-2026.csv");
  });
});
