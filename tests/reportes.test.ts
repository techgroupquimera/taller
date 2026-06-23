import { describe, it, expect } from "vitest";
import {
  csvCell,
  buildCsv,
  hoyISO,
  pct,
  periodoDe,
  periodoPorDefecto,
  esPeriodoValido,
  esFechaValida,
  enRango,
  porApellido,
  porFechaAsc,
  simboloAsistencia,
  esColumnaCuadro,
  buildCuadroAsistencia,
  cuadroAsistenciaCsv,
  buildEstadoTesoreria,
  tesoreriaCsv,
  oboloEnDeuda,
  buildMorosos,
  morososCsv,
  buildResumenMembresia,
  resumenMembresiaCsv,
  fechaPlancha,
  buildResumenPlanchas,
  planchasCsv,
  periodosOficios,
  periodoOficialPorDefecto,
  buildCuadroOficiales,
  oficialesCsv,
  ORDEN_ESTADO,
} from "@/app/(app)/reportes/logic";
import type {
  Asistencia,
  Miembro,
  Movimiento,
  Obolo,
  Oficio,
  Plancha,
  Tenida,
} from "@/lib/types";

/* ════════════════════════ Fábricas deterministas ════════════════════════ */

function miembro(p: Partial<Miembro> & { id: string }): Miembro {
  return {
    logia_id: "L1",
    nombres: "Juan",
    apellidos: "Pérez",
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

function tenida(
  p: Partial<Tenida> & { id: string; fecha: string }
): Tenida {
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

function asistencia(
  p: Partial<Asistencia> & { id: string; tenida_id: string }
): Asistencia {
  return {
    miembro_id: null,
    visitante_nombre: null,
    visitante_logia: null,
    estado: "presente",
    es_visitante: false,
    ...p,
  } as Asistencia;
}

function movimiento(
  p: Partial<Movimiento> & {
    id: string;
    fecha: string;
    tipo: Movimiento["tipo"];
    monto: number;
  }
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

function obolo(
  p: Partial<Obolo> & { id: string; miembro_id: string }
): Obolo {
  return {
    logia_id: "L1",
    periodo: "2026-01",
    concepto: "Capitación",
    monto: 100,
    moneda: "BOB",
    estado: "pendiente",
    fecha_vencimiento: null,
    fecha_pago: null,
    metodo: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Obolo;
}

function plancha(
  p: Partial<Plancha> & { id: string }
): Plancha {
  return {
    logia_id: "L1",
    titulo: "Sobre la Piedra Bruta",
    autor_id: null,
    grado: 1,
    tema: null,
    resumen: null,
    archivo_url: null,
    tenida_id: null,
    estado: "borrador",
    fecha: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Plancha;
}

function oficio(
  p: Partial<Oficio> & { id: string; miembro_id: string; cargo: string; periodo: string }
): Oficio {
  return {
    logia_id: "L1",
    desde: null,
    hasta: null,
    activo: true,
    ...p,
  } as Oficio;
}

/* ════════════════════════════════ csvCell ════════════════════════════════ */

describe("csvCell", () => {
  it("deja pasar un valor simple sin comillas", () => {
    expect(csvCell("Hermano")).toBe("Hermano");
    expect(csvCell(42)).toBe("42");
  });
  it("null/undefined -> cadena vacía", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
  it("escapa cuando hay separador, comillas o saltos de línea", () => {
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('dice "hola"')).toBe('"dice ""hola"""');
    expect(csvCell("linea1\nlinea2")).toBe('"linea1\nlinea2"');
  });
  it("0 y false se representan como texto, no como vacío", () => {
    expect(csvCell(0)).toBe("0");
    expect(csvCell(false)).toBe("false");
  });
});

/* ════════════════════════════════ buildCsv ════════════════════════════════ */

describe("buildCsv", () => {
  it("antepone BOM, usa ';' como separador y CRLF", () => {
    const csv = buildCsv(["A", "B"], [[1, 2]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff); // BOM
    expect(csv).toContain("A;B\r\n");
    expect(csv).toContain("1;2\r\n");
    expect(csv.endsWith("\r\n")).toBe(true);
  });
  it("solo encabezados sin filas", () => {
    const csv = buildCsv(["X", "Y"], []);
    expect(csv).toBe("﻿X;Y\r\n");
  });
  it("escapa celdas con caracteres especiales dentro del cuerpo", () => {
    const csv = buildCsv(["Concepto"], [["Ágape; ritual"]]);
    expect(csv).toContain('"Ágape; ritual"');
  });
});

/* ════════════════════════════════ hoyISO ════════════════════════════════ */

describe("hoyISO", () => {
  it("devuelve YYYY-MM-DD de la fecha dada", () => {
    expect(hoyISO(new Date("2026-06-07T15:30:00Z"))).toBe("2026-06-07");
  });
  it("longitud 10 y formato válido", () => {
    expect(hoyISO(new Date("2026-01-01T00:00:00Z"))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

/* ════════════════════════════════ pct ════════════════════════════════ */

describe("pct", () => {
  it("porcentaje entero redondeado", () => {
    expect(pct(3, 4)).toBe(75);
    expect(pct(1, 3)).toBe(33);
    expect(pct(2, 3)).toBe(67);
  });
  it("total 0 -> 0 (sin dividir por cero)", () => {
    expect(pct(5, 0)).toBe(0);
    expect(pct(0, 0)).toBe(0);
  });
  it("todo presente -> 100", () => {
    expect(pct(4, 4)).toBe(100);
  });
});

/* ════════════════════════ helpers de periodo / fecha ════════════════════════ */

describe("periodoDe", () => {
  it("extrae YYYY-MM de una fecha ISO", () => {
    expect(periodoDe("2026-06-07T20:00:00Z")).toBe("2026-06");
    expect(periodoDe("2026-12-31")).toBe("2026-12");
  });
});

describe("periodoPorDefecto", () => {
  it("elige el periodo más reciente con datos", () => {
    expect(
      periodoPorDefecto(["2026-01-10", "2026-05-02", "2026-03-15"])
    ).toBe("2026-05");
  });
  it("sin datos usa el mes de 'hoy'", () => {
    expect(periodoPorDefecto([], new Date("2026-06-07T00:00:00Z"))).toBe("2026-06");
  });
});

describe("esPeriodoValido", () => {
  it("acepta YYYY-MM", () => {
    expect(esPeriodoValido("2026-06")).toBe(true);
  });
  it("rechaza otros formatos / vacío", () => {
    expect(esPeriodoValido("2026-6")).toBe(false);
    expect(esPeriodoValido("2026-06-07")).toBe(false);
    expect(esPeriodoValido("")).toBe(false);
    expect(esPeriodoValido(null)).toBe(false);
    expect(esPeriodoValido(undefined)).toBe(false);
  });
});

describe("esFechaValida", () => {
  it("acepta YYYY-MM-DD", () => {
    expect(esFechaValida("2026-06-07")).toBe(true);
  });
  it("rechaza otros formatos / vacío", () => {
    expect(esFechaValida("2026-06")).toBe(false);
    expect(esFechaValida("07/06/2026")).toBe(false);
    expect(esFechaValida(null)).toBe(false);
    expect(esFechaValida(undefined)).toBe(false);
  });
});

/* ════════════════════════════════ enRango ════════════════════════════════ */

describe("enRango", () => {
  it("sin rango siempre true", () => {
    expect(enRango("2026-06-07T00:00:00Z")).toBe(true);
    expect(enRango("2026-06-07", undefined)).toBe(true);
  });
  it("respeta desde/hasta inclusivos por día", () => {
    const r = { desde: "2026-06-01", hasta: "2026-06-30" };
    expect(enRango("2026-06-01T23:00:00Z", r)).toBe(true);
    expect(enRango("2026-06-30T08:00:00Z", r)).toBe(true);
    expect(enRango("2026-05-31T08:00:00Z", r)).toBe(false);
    expect(enRango("2026-07-01T08:00:00Z", r)).toBe(false);
  });
  it("límites abiertos cuando un extremo es null o inválido", () => {
    expect(enRango("2026-01-01", { desde: null, hasta: "2026-06-30" })).toBe(true);
    expect(enRango("2026-12-31", { desde: "2026-06-01", hasta: null })).toBe(true);
    // 'desde' inválido se ignora -> sin tope inferior
    expect(enRango("2020-01-01", { desde: "mala-fecha", hasta: null })).toBe(true);
  });
});

/* ════════════════════════ ordenamientos ════════════════════════ */

describe("porApellido", () => {
  it("ordena por nombre completo (es)", () => {
    const arr = [
      miembro({ id: "b", nombres: "Bruno", apellidos: "Zapata" }),
      miembro({ id: "a", nombres: "Ana", apellidos: "Álvarez" }),
    ];
    expect([...arr].sort(porApellido).map((m) => m.id)).toEqual(["a", "b"]);
  });
});

describe("porFechaAsc", () => {
  it("más antiguo primero", () => {
    const a = { fecha: "2026-01-01T00:00:00Z" };
    const b = { fecha: "2026-03-01T00:00:00Z" };
    expect(porFechaAsc(a, b)).toBeLessThan(0);
    expect(porFechaAsc(b, a)).toBeGreaterThan(0);
  });
});

/* ════════════════════ asistencia: helpers ════════════════════ */

describe("simboloAsistencia", () => {
  it("mapea cada estado a su símbolo", () => {
    expect(simboloAsistencia("presente")).toBe("•");
    expect(simboloAsistencia("justificado")).toBe("j");
    expect(simboloAsistencia("ausente")).toBe("—");
  });
  it("undefined -> punto medio (sin dato)", () => {
    expect(simboloAsistencia(undefined)).toBe("·");
  });
});

describe("esColumnaCuadro", () => {
  it("excluye fallecidos e irradiados", () => {
    expect(esColumnaCuadro(miembro({ id: "a", estado: "activo" }))).toBe(true);
    expect(esColumnaCuadro(miembro({ id: "b", estado: "sueno" }))).toBe(true);
    expect(esColumnaCuadro(miembro({ id: "c", estado: "fallecido" }))).toBe(false);
    expect(esColumnaCuadro(miembro({ id: "d", estado: "irradiado" }))).toBe(false);
  });
});

/* ════════════════════ buildCuadroAsistencia ════════════════════ */

describe("buildCuadroAsistencia", () => {
  const tenidas = [
    tenida({ id: "t2", fecha: "2026-03-01T20:00:00Z" }),
    tenida({ id: "t1", fecha: "2026-01-01T20:00:00Z" }),
    tenida({ id: "tprog", fecha: "2026-04-01T20:00:00Z", estado: "programada" }),
  ];
  const miembros = [
    miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez" }),
    miembro({ id: "m2", nombres: "Bruno", apellidos: "Zapata" }),
    miembro({ id: "mf", nombres: "Difunto", apellidos: "Hermano", estado: "fallecido" }),
  ];
  const asistencias = [
    asistencia({ id: "a1", tenida_id: "t1", miembro_id: "m1", estado: "presente" }),
    asistencia({ id: "a2", tenida_id: "t2", miembro_id: "m1", estado: "ausente" }),
    asistencia({ id: "a3", tenida_id: "t1", miembro_id: "m2", estado: "presente" }),
    asistencia({ id: "a4", tenida_id: "t2", miembro_id: "m2", estado: "justificado" }),
    // visitante: se ignora
    asistencia({ id: "av", tenida_id: "t1", miembro_id: null, es_visitante: true, visitante_nombre: "Visitante" }),
    // asistencia a tenida programada (fuera del cuadro): se ignora
    asistencia({ id: "ap", tenida_id: "tprog", miembro_id: "m1", estado: "presente" }),
  ];

  it("solo tenidas realizadas, ordenadas ascendente por fecha", () => {
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias);
    expect(c.tenidas.map((t) => t.id)).toEqual(["t1", "t2"]);
  });
  it("excluye columnas de HH∴ fallecidos/irradiados y ordena por apellido", () => {
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias);
    expect(c.miembros.map((m) => m.id)).toEqual(["m1", "m2"]);
  });
  it("cuenta presencias por miembro y por tenida (ignora visitantes y tenidas no realizadas)", () => {
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias);
    expect(c.totalPorMiembro.get("m1")).toBe(1); // solo t1 presente
    expect(c.totalPorMiembro.get("m2")).toBe(1); // t1 presente, t2 justificado
    expect(c.totalPorTenida.get("t1")).toBe(2);
    expect(c.totalPorTenida.get("t2")).toBe(0);
  });
  it("la matriz guarda el estado por miembro/tenida", () => {
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias);
    expect(c.matriz.get("m1")?.get("t1")).toBe("presente");
    expect(c.matriz.get("m1")?.get("t2")).toBe("ausente");
    expect(c.matriz.get("m2")?.get("t2")).toBe("justificado");
  });
  it("acota por rango de fechas", () => {
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias, {
      desde: "2026-02-01",
      hasta: "2026-03-31",
    });
    expect(c.tenidas.map((t) => t.id)).toEqual(["t2"]);
  });
  it("entradas vacías -> cuadro vacío y consistente", () => {
    const c = buildCuadroAsistencia([], [], []);
    expect(c.tenidas).toEqual([]);
    expect(c.miembros).toEqual([]);
    expect(c.matriz.size).toBe(0);
  });
});

describe("cuadroAsistenciaCsv", () => {
  it("genera encabezados, presencias y % por miembro", () => {
    const tenidas = [tenida({ id: "t1", fecha: "2026-01-01T20:00:00Z" })];
    const miembros = [miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez", grado: 3 })];
    const asistencias = [asistencia({ id: "a1", tenida_id: "t1", miembro_id: "m1", estado: "presente" })];
    const c = buildCuadroAsistencia(tenidas, miembros, asistencias);
    const csv = cuadroAsistenciaCsv(c);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("Hermano;Grado");
    expect(csv).toContain("Presencias;Tenidas;% Asistencia");
    expect(csv).toContain("Ana Álvarez;Maestro");
    expect(csv).toContain("100%");
  });
});

/* ════════════════════ buildEstadoTesoreria ════════════════════ */

describe("buildEstadoTesoreria", () => {
  const movs = [
    movimiento({ id: "m1", fecha: "2026-06-02T00:00:00Z", tipo: "ingreso", monto: 1000, categoria: "Capitación" }),
    movimiento({ id: "m2", fecha: "2026-06-10T00:00:00Z", tipo: "egreso", monto: 300, categoria: "Ágape" }),
    movimiento({ id: "m3", fecha: "2026-06-15T00:00:00Z", tipo: "ingreso", monto: 200, categoria: "Tronco", es_beneficencia: true }),
    movimiento({ id: "m4", fecha: "2026-06-20T00:00:00Z", tipo: "egreso", monto: 50, categoria: "Tronco", es_beneficencia: true }),
    // otro mes: fuera del periodo
    movimiento({ id: "mx", fecha: "2026-05-01T00:00:00Z", tipo: "ingreso", monto: 9999, categoria: "Capitación" }),
  ];

  it("filtra por periodo y agrega por categoría", () => {
    const e = buildEstadoTesoreria(movs, "2026-06");
    expect(e.periodo).toBe("2026-06");
    expect(e.movimientos.map((m) => m.id)).toEqual(["m1", "m2", "m3", "m4"]);
    expect(e.totalIngresos).toBe(1200);
    expect(e.totalEgresos).toBe(350);
    expect(e.saldo).toBe(850);
  });
  it("separa el Tronco de Beneficencia", () => {
    const e = buildEstadoTesoreria(movs, "2026-06");
    expect(e.beneficenciaIngresos).toBe(200);
    expect(e.beneficenciaEgresos).toBe(50);
  });
  it("las líneas se ordenan alfabéticamente y calculan neto", () => {
    const e = buildEstadoTesoreria(movs, "2026-06");
    expect(e.lineas.map((l) => l.categoria)).toEqual(["Ágape", "Capitación", "Tronco"]);
    const tronco = e.lineas.find((l) => l.categoria === "Tronco")!;
    expect(tronco).toMatchObject({ ingresos: 200, egresos: 50, neto: 150 });
  });
  it("sin periodo usa el mes más reciente con datos", () => {
    const e = buildEstadoTesoreria(movs);
    expect(e.periodo).toBe("2026-06");
  });
  it("periodo sin movimientos -> todo en cero", () => {
    const e = buildEstadoTesoreria(movs, "2030-01");
    expect(e.movimientos).toEqual([]);
    expect(e.totalIngresos).toBe(0);
    expect(e.saldo).toBe(0);
  });
  it("maneja montos decimales en Bs", () => {
    const e = buildEstadoTesoreria(
      [movimiento({ id: "d", fecha: "2026-06-01T00:00:00Z", tipo: "ingreso", monto: 150.5 })],
      "2026-06"
    );
    expect(e.totalIngresos).toBeCloseTo(150.5);
  });
});

describe("tesoreriaCsv", () => {
  it("incluye fila TOTAL con dos decimales", () => {
    const e = buildEstadoTesoreria(
      [
        movimiento({ id: "a", fecha: "2026-06-01T00:00:00Z", tipo: "ingreso", monto: 1000, categoria: "Capitación" }),
        movimiento({ id: "b", fecha: "2026-06-02T00:00:00Z", tipo: "egreso", monto: 400, categoria: "Ágape" }),
      ],
      "2026-06"
    );
    const csv = tesoreriaCsv(e);
    expect(csv).toContain("Categoría;Ingresos (Bs);Egresos (Bs);Neto (Bs)");
    expect(csv).toContain("TOTAL;1000.00;400.00;600.00");
  });
});

/* ════════════════════ morosos ════════════════════ */

describe("oboloEnDeuda", () => {
  const hoy = new Date("2026-06-07T00:00:00Z");
  it("estado mora siempre es deuda", () => {
    expect(oboloEnDeuda(obolo({ id: "o", miembro_id: "m", estado: "mora" }), hoy)).toBe(true);
  });
  it("pendiente vencido es deuda", () => {
    expect(
      oboloEnDeuda(obolo({ id: "o", miembro_id: "m", estado: "pendiente", fecha_vencimiento: "2026-01-01" }), hoy)
    ).toBe(true);
  });
  it("pendiente aún no vencido NO es deuda", () => {
    expect(
      oboloEnDeuda(obolo({ id: "o", miembro_id: "m", estado: "pendiente", fecha_vencimiento: "2026-12-31" }), hoy)
    ).toBe(false);
  });
  it("pendiente sin vencimiento NO es deuda; pagado/exento tampoco", () => {
    expect(oboloEnDeuda(obolo({ id: "o", miembro_id: "m", estado: "pendiente", fecha_vencimiento: null }), hoy)).toBe(false);
    expect(oboloEnDeuda(obolo({ id: "p", miembro_id: "m", estado: "pagado" }), hoy)).toBe(false);
    expect(oboloEnDeuda(obolo({ id: "e", miembro_id: "m", estado: "exento" }), hoy)).toBe(false);
  });
});

describe("buildMorosos", () => {
  const hoy = new Date("2026-06-07T00:00:00Z");
  const miembros = [
    miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez" }),
    miembro({ id: "m2", nombres: "Bruno", apellidos: "Zapata" }),
  ];
  const obolos = [
    obolo({ id: "o1", miembro_id: "m1", estado: "mora", monto: 100 }),
    obolo({ id: "o2", miembro_id: "m1", estado: "pendiente", fecha_vencimiento: "2026-01-01", monto: 50 }),
    obolo({ id: "o3", miembro_id: "m2", estado: "mora", monto: 300 }),
    obolo({ id: "o4", miembro_id: "m1", estado: "pagado", monto: 999 }), // no cuenta
    obolo({ id: "ox", miembro_id: "fantasma", estado: "mora", monto: 7 }), // miembro inexistente
  ];

  it("agrupa por miembro y suma adeudado, ordenado por total desc", () => {
    const r = buildMorosos(obolos, miembros, hoy);
    expect(r.hermanosEnMora).toBe(2);
    expect(r.lineas.map((l) => l.miembro.id)).toEqual(["m2", "m1"]); // 300 > 150
    expect(r.lineas[1].total).toBe(150);
    expect(r.totalAdeudado).toBe(450); // 300 + 150 (el fantasma se descarta)
  });
  it("sin morosos -> reporte vacío", () => {
    const r = buildMorosos(
      [obolo({ id: "p", miembro_id: "m1", estado: "pagado" })],
      miembros,
      hoy
    );
    expect(r.lineas).toEqual([]);
    expect(r.totalAdeudado).toBe(0);
    expect(r.hermanosEnMora).toBe(0);
  });
});

describe("morososCsv", () => {
  it("una fila por óbolo con periodo y estado legibles", () => {
    const r = buildMorosos(
      [obolo({ id: "o1", miembro_id: "m1", estado: "mora", monto: 100, periodo: "2026-01", concepto: "Capitación" })],
      [miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez", telefono: "+59170000000" })],
      new Date("2026-06-07T00:00:00Z")
    );
    const csv = morososCsv(r);
    expect(csv).toContain("Hermano;Grado;Teléfono;Periodo;Concepto;Monto (Bs);Vencimiento;Estado");
    expect(csv).toContain("Ana Álvarez");
    expect(csv).toContain("Enero 2026");
    expect(csv).toContain("En mora");
    expect(csv).toContain("100.00");
  });
});

/* ════════════════════ resumen de membresía ════════════════════ */

describe("buildResumenMembresia", () => {
  const miembros = [
    miembro({ id: "1", grado: 1, estado: "activo" }),
    miembro({ id: "2", grado: 1, estado: "sueno" }),
    miembro({ id: "3", grado: 3, estado: "activo" }),
    miembro({ id: "4", grado: 3, estado: "fallecido" }),
    miembro({ id: "5", grado: 2, estado: "activo" }),
  ];

  it("cuenta totales, activos y desglose por grado/estado", () => {
    const r = buildResumenMembresia(miembros);
    expect(r.total).toBe(5);
    expect(r.activos).toBe(3);
    expect(r.grados).toEqual([1, 2, 3]);
    expect(r.porGrado.find((g) => g.grado === 1)?.total).toBe(2);
    expect(r.porGrado.find((g) => g.grado === 3)?.total).toBe(2);
  });
  it("estados se ordenan según ORDEN_ESTADO y solo los presentes", () => {
    const r = buildResumenMembresia(miembros);
    expect(r.estados).toEqual(ORDEN_ESTADO.filter((e) => r.estados.includes(e)));
    expect(r.estados).toContain("activo");
    expect(r.estados).toContain("sueno");
    expect(r.estados).toContain("fallecido");
    expect(r.estados).not.toContain("irradiado");
  });
  it("cruce grado×estado correcto", () => {
    const r = buildResumenMembresia(miembros);
    expect(r.cruce.get(1)?.get("activo")).toBe(1);
    expect(r.cruce.get(1)?.get("sueno")).toBe(1);
    expect(r.cruce.get(3)?.get("fallecido")).toBe(1);
  });
  it("vacío -> totales en cero", () => {
    const r = buildResumenMembresia([]);
    expect(r.total).toBe(0);
    expect(r.activos).toBe(0);
    expect(r.grados).toEqual([]);
    expect(r.estados).toEqual([]);
  });
});

describe("resumenMembresiaCsv", () => {
  it("incluye fila TOTAL que suma todos los miembros", () => {
    const r = buildResumenMembresia([
      miembro({ id: "1", grado: 1, estado: "activo" }),
      miembro({ id: "2", grado: 3, estado: "activo" }),
    ]);
    const csv = resumenMembresiaCsv(r);
    expect(csv).toContain("Grado;");
    expect(csv).toContain("TOTAL;");
    // dos miembros activos en total
    expect(csv.trimEnd().endsWith(";2")).toBe(true);
  });
});

/* ════════════════════ planchas ════════════════════ */

describe("fechaPlancha", () => {
  it("usa fecha si existe, si no created_at", () => {
    expect(fechaPlancha(plancha({ id: "p", fecha: "2026-05-01", created_at: "2026-01-01T00:00:00Z" }))).toBe("2026-05-01");
    expect(fechaPlancha(plancha({ id: "p", fecha: null, created_at: "2026-01-01T00:00:00Z" }))).toBe("2026-01-01T00:00:00Z");
  });
});

describe("buildResumenPlanchas", () => {
  const autores = new Map([["m1", "Ana Álvarez"]]);
  const planchas = [
    plancha({ id: "p1", titulo: "A", grado: 1, estado: "aprobada", fecha: "2026-03-01", autor_id: "m1" }),
    plancha({ id: "p2", titulo: "B", grado: 3, estado: "presentada", fecha: "2026-05-01", autor_id: null }),
    plancha({ id: "p3", titulo: "C", grado: 1, estado: "borrador", fecha: "2026-01-01", autor_id: "desconocido" }),
  ];

  it("ordena por fecha efectiva descendente y resuelve autor", () => {
    const r = buildResumenPlanchas(planchas, autores);
    expect(r.lineas.map((l) => l.plancha.id)).toEqual(["p2", "p1", "p3"]);
    expect(r.lineas.find((l) => l.plancha.id === "p1")?.autor).toBe("Ana Álvarez");
    expect(r.lineas.find((l) => l.plancha.id === "p2")?.autor).toBe("—");
    expect(r.lineas.find((l) => l.plancha.id === "p3")?.autor).toBe("—");
  });
  it("agrega por estado (orden canónico) y por grado", () => {
    const r = buildResumenPlanchas(planchas, autores);
    expect(r.total).toBe(3);
    expect(r.porEstado.map((e) => e.estado)).toEqual(["borrador", "presentada", "aprobada"]);
    expect(r.porGrado.map((g) => g.grado)).toEqual([1, 3]);
    expect(r.porGrado.find((g) => g.grado === 1)?.total).toBe(2);
  });
  it("acota por rango de fechas", () => {
    const r = buildResumenPlanchas(planchas, autores, { desde: "2026-02-01", hasta: "2026-04-01" });
    expect(r.lineas.map((l) => l.plancha.id)).toEqual(["p1"]);
    expect(r.total).toBe(1);
  });
  it("vacío -> total 0 y agregados vacíos", () => {
    const r = buildResumenPlanchas([], autores);
    expect(r.total).toBe(0);
    expect(r.porEstado).toEqual([]);
    expect(r.porGrado).toEqual([]);
  });
});

describe("planchasCsv", () => {
  it("genera encabezados y mapea estado/grado legibles", () => {
    const r = buildResumenPlanchas(
      [plancha({ id: "p1", titulo: "Sobre la Escuadra", grado: 3, estado: "aprobada", fecha: "2026-03-01", tema: "Simbolismo" })],
      new Map()
    );
    const csv = planchasCsv(r);
    expect(csv).toContain("Título;Autor;Grado;Tema;Estado;Fecha;Resumen");
    expect(csv).toContain("Sobre la Escuadra");
    expect(csv).toContain("Maestro");
    expect(csv).toContain("Aprobada");
  });
});

/* ════════════════════ cuadro de oficiales ════════════════════ */

describe("periodosOficios / periodoOficialPorDefecto", () => {
  const oficios = [
    oficio({ id: "o1", miembro_id: "m1", cargo: "Venerable Maestro", periodo: "2024-2025" }),
    oficio({ id: "o2", miembro_id: "m2", cargo: "Secretario", periodo: "2025-2026" }),
    oficio({ id: "o3", miembro_id: "m3", cargo: "Tesorero", periodo: "2025-2026" }),
  ];
  it("periodos únicos ordenados descendente", () => {
    expect(periodosOficios(oficios)).toEqual(["2025-2026", "2024-2025"]);
  });
  it("periodo por defecto = más reciente; null si no hay", () => {
    expect(periodoOficialPorDefecto(oficios)).toBe("2025-2026");
    expect(periodoOficialPorDefecto([])).toBeNull();
  });
});

describe("buildCuadroOficiales", () => {
  const miembros = [
    miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez", grado: 3 }),
    miembro({ id: "m2", nombres: "Bruno", apellidos: "Zapata", grado: 3 }),
  ];
  const oficios = [
    oficio({ id: "o1", miembro_id: "m2", cargo: "Secretario", periodo: "2025-2026" }),
    oficio({ id: "o2", miembro_id: "m1", cargo: "Venerable Maestro", periodo: "2025-2026" }),
    oficio({ id: "o3", miembro_id: "m1", cargo: "Venerable Maestro", periodo: "2024-2025" }),
  ];

  it("por defecto usa el periodo más reciente y ordena por jerarquía de cargo", () => {
    const c = buildCuadroOficiales(oficios, miembros);
    expect(c.periodo).toBe("2025-2026");
    expect(c.lineas.map((l) => l.oficio.cargo)).toEqual(["Venerable Maestro", "Secretario"]);
    expect(c.totalCargos).toBe(2);
    expect(c.totalHermanos).toBe(2);
  });
  it("resuelve el miembro de cada oficio (null si no existe)", () => {
    const c = buildCuadroOficiales(
      [oficio({ id: "o", miembro_id: "fantasma", cargo: "Orador", periodo: "2025-2026" })],
      miembros
    );
    expect(c.lineas[0].miembro).toBeNull();
  });
  it("periodo null explícito incluye todos los periodos", () => {
    const c = buildCuadroOficiales(oficios, miembros, null);
    expect(c.periodo).toBeNull();
    expect(c.totalCargos).toBe(3);
    expect(c.totalHermanos).toBe(2); // m1 y m2
  });
  it("periodo específico filtra solo ese periodo", () => {
    const c = buildCuadroOficiales(oficios, miembros, "2024-2025");
    expect(c.totalCargos).toBe(1);
    expect(c.lineas[0].oficio.id).toBe("o3");
  });
  it("expone los periodos disponibles", () => {
    const c = buildCuadroOficiales(oficios, miembros);
    expect(c.periodos).toEqual(["2025-2026", "2024-2025"]);
  });
});

describe("oficialesCsv", () => {
  it("encabezados, nombre del hermano y activo Sí/No", () => {
    const c = buildCuadroOficiales(
      [oficio({ id: "o", miembro_id: "m1", cargo: "Venerable Maestro", periodo: "2025-2026", activo: true })],
      [miembro({ id: "m1", nombres: "Ana", apellidos: "Álvarez", grado: 3 })]
    );
    const csv = oficialesCsv(c);
    expect(csv).toContain("Cargo;Hermano;Grado;Periodo;Desde;Hasta;Activo");
    expect(csv).toContain("Venerable Maestro;Ana Álvarez;Maestro;2025-2026");
    expect(csv.trimEnd().endsWith(";Sí")).toBe(true);
  });
  it("oficio sin miembro muestra guion", () => {
    const c = buildCuadroOficiales(
      [oficio({ id: "o", miembro_id: "fantasma", cargo: "Orador", periodo: "2025-2026" })],
      []
    );
    expect(oficialesCsv(c)).toContain("Orador;—;");
  });
});
