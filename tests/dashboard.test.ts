import { describe, it, expect } from "vitest";
import {
  periodoActual,
  esPeriodoValido,
  resolverPeriodo,
  periodoAnterior,
  periodosDisponibles,
  miembrosActivos,
  totalCuadro,
  distribucionPorGrado,
  tenidasRealizadasDesc,
  proximaTenida,
  parseOrdenDelDia,
  resumenAsistencia,
  tendenciaAsistencia,
  resumenObolos,
  sumarMontos,
  morosos,
  resumenTesoreria,
  indiceSalud,
  construirAlertas,
  formatoSimpleBs,
} from "@/app/(app)/dashboard/logic";
import type {
  Miembro,
  Tenida,
  Asistencia,
  Obolo,
  Movimiento,
  Plancha,
  Acta,
} from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

function miembro(p: Partial<Miembro> & { id: string }): Miembro {
  return {
    logia_id: "L1",
    nombres: "Hermano",
    apellidos: "Apellido",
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

function obolo(p: Partial<Obolo> & { id: string }): Obolo {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    periodo: "2026-06",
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

function movimiento(p: Partial<Movimiento> & { id: string }): Movimiento {
  return {
    logia_id: "L1",
    tipo: "ingreso",
    categoria: "Capitación",
    descripcion: null,
    monto: 100,
    moneda: "BOB",
    fecha: "2026-06-01T00:00:00Z",
    miembro_id: null,
    obolo_id: null,
    registrado_por: null,
    es_beneficencia: false,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Movimiento;
}

function plancha(p: Partial<Plancha> & { id: string }): Plancha {
  return {
    logia_id: "L1",
    titulo: "Trabajo",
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

function acta(p: Partial<Acta> & { id: string; tenida_id: string }): Acta {
  return {
    logia_id: "L1",
    contenido: null,
    audio_url: null,
    transcripcion: null,
    estado: "aprobada",
    aprobada_por: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Acta;
}

// ───────────────────────── Periodos ─────────────────────────

describe("periodoActual", () => {
  it("formatea AAAA-MM con mes a dos dígitos", () => {
    expect(periodoActual(new Date(2026, 0, 15))).toBe("2026-01");
    expect(periodoActual(new Date(2026, 11, 1))).toBe("2026-12");
    expect(periodoActual(new Date(2025, 5, 7))).toBe("2025-06");
  });
});

describe("esPeriodoValido", () => {
  it("acepta AAAA-MM con mes 01..12", () => {
    expect(esPeriodoValido("2026-01")).toBe(true);
    expect(esPeriodoValido("2026-12")).toBe(true);
    expect(esPeriodoValido("1999-06")).toBe(true);
  });
  it("rechaza meses fuera de rango, formatos malos y vacíos", () => {
    expect(esPeriodoValido("2026-00")).toBe(false);
    expect(esPeriodoValido("2026-13")).toBe(false);
    expect(esPeriodoValido("2026-6")).toBe(false);
    expect(esPeriodoValido("26-06")).toBe(false);
    expect(esPeriodoValido("2026/06")).toBe(false);
    expect(esPeriodoValido("")).toBe(false);
    expect(esPeriodoValido(null)).toBe(false);
    expect(esPeriodoValido(undefined)).toBe(false);
  });
});

describe("resolverPeriodo", () => {
  it("devuelve el periodo válido recibido", () => {
    expect(resolverPeriodo("2025-03", "2026-06")).toBe("2025-03");
  });
  it("toma el primer elemento de un arreglo", () => {
    expect(resolverPeriodo(["2025-03", "2025-04"], "2026-06")).toBe("2025-03");
  });
  it("cae al fallback con valores inválidos o ausentes", () => {
    expect(resolverPeriodo("basura", "2026-06")).toBe("2026-06");
    expect(resolverPeriodo(null, "2026-06")).toBe("2026-06");
    expect(resolverPeriodo(undefined, "2026-06")).toBe("2026-06");
    expect(resolverPeriodo([], "2026-06")).toBe("2026-06");
  });
});

describe("periodoAnterior", () => {
  it("retrocede un mes, cruzando el año", () => {
    expect(periodoAnterior("2026-01")).toBe("2025-12");
    expect(periodoAnterior("2026-06")).toBe("2026-05");
    expect(periodoAnterior("2026-12")).toBe("2026-11");
  });
});

describe("periodosDisponibles", () => {
  it("combina óbolos + actual, descendente y sin duplicados", () => {
    const obolos = [
      obolo({ id: "o1", periodo: "2026-04" }),
      obolo({ id: "o2", periodo: "2026-04" }),
      obolo({ id: "o3", periodo: "2025-12" }),
    ];
    expect(periodosDisponibles(obolos, "2026-06")).toEqual([
      "2026-06",
      "2026-04",
      "2025-12",
    ]);
  });
  it("ignora periodos inválidos de los óbolos", () => {
    const obolos = [obolo({ id: "o1", periodo: "basura" }), obolo({ id: "o2", periodo: "2026-03" })];
    expect(periodosDisponibles(obolos, "2026-06")).toEqual(["2026-06", "2026-03"]);
  });
  it("sin óbolos devuelve solo el actual", () => {
    expect(periodosDisponibles([], "2026-06")).toEqual(["2026-06"]);
  });
});

// ───────────────────────── Membresía ─────────────────────────

describe("miembrosActivos", () => {
  it("filtra solo estado activo", () => {
    const ms = [
      miembro({ id: "1", estado: "activo" }),
      miembro({ id: "2", estado: "sueno" }),
      miembro({ id: "3", estado: "activo" }),
      miembro({ id: "4", estado: "fallecido" }),
    ];
    expect(miembrosActivos(ms).map((m) => m.id)).toEqual(["1", "3"]);
  });
  it("vacío devuelve vacío", () => {
    expect(miembrosActivos([])).toEqual([]);
  });
});

describe("totalCuadro", () => {
  it("cuenta activos + en sueños + honorarios", () => {
    const ms = [
      miembro({ id: "1", estado: "activo" }),
      miembro({ id: "2", estado: "sueno" }),
      miembro({ id: "3", estado: "honorario" }),
      miembro({ id: "4", estado: "fallecido" }),
      miembro({ id: "5", estado: "irradiado" }),
      miembro({ id: "6", estado: "plancha_quite" }),
    ];
    expect(totalCuadro(ms)).toBe(3);
  });
  it("vacío es cero", () => {
    expect(totalCuadro([])).toBe(0);
  });
});

describe("distribucionPorGrado", () => {
  it("cuenta por grado 1..3 por defecto", () => {
    const ms = [
      miembro({ id: "1", grado: 1 }),
      miembro({ id: "2", grado: 3 }),
      miembro({ id: "3", grado: 3 }),
      miembro({ id: "4", grado: 2 }),
    ];
    expect(distribucionPorGrado(ms)).toEqual([
      { grado: 1, count: 1 },
      { grado: 2, count: 1 },
      { grado: 3, count: 2 },
    ]);
  });
  it("respeta una lista de grados personalizada", () => {
    const ms = [miembro({ id: "1", grado: 1 }), miembro({ id: "2", grado: 9 })];
    expect(distribucionPorGrado(ms, [9])).toEqual([{ grado: 9, count: 1 }]);
  });
  it("vacío da cero en cada grado", () => {
    expect(distribucionPorGrado([])).toEqual([
      { grado: 1, count: 0 },
      { grado: 2, count: 0 },
      { grado: 3, count: 0 },
    ]);
  });
});

// ───────────────────────── Tenidas ─────────────────────────

describe("tenidasRealizadasDesc", () => {
  it("filtra realizadas y ordena de la más reciente a la más antigua", () => {
    const ts = [
      tenida({ id: "a", fecha: "2026-01-10T00:00:00Z", estado: "realizada" }),
      tenida({ id: "b", fecha: "2026-03-10T00:00:00Z", estado: "realizada" }),
      tenida({ id: "p", fecha: "2026-04-10T00:00:00Z", estado: "programada" }),
      tenida({ id: "c", fecha: "2026-02-10T00:00:00Z", estado: "realizada" }),
    ];
    expect(tenidasRealizadasDesc(ts).map((t) => t.id)).toEqual(["b", "c", "a"]);
  });
  it("vacío devuelve vacío", () => {
    expect(tenidasRealizadasDesc([])).toEqual([]);
  });
});

describe("proximaTenida", () => {
  const ref = +new Date("2026-03-01T00:00:00Z");
  it("toma la programada futura más cercana", () => {
    const ts = [
      tenida({ id: "lejana", fecha: "2026-08-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "cercana", fecha: "2026-04-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "real", fecha: "2026-05-01T00:00:00Z", estado: "realizada" }),
    ];
    expect(proximaTenida(ts, ref)?.id).toBe("cercana");
  });
  it("sin futuras, devuelve la programada más próxima en general", () => {
    const ts = [
      tenida({ id: "vieja", fecha: "2026-01-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "menosvieja", fecha: "2026-02-01T00:00:00Z", estado: "programada" }),
    ];
    expect(proximaTenida(ts, ref)?.id).toBe("vieja");
  });
  it("sin programadas devuelve null", () => {
    const ts = [tenida({ id: "real", fecha: "2026-05-01T00:00:00Z", estado: "realizada" })];
    expect(proximaTenida(ts, ref)).toBeNull();
    expect(proximaTenida([], ref)).toBeNull();
  });
});

describe("parseOrdenDelDia", () => {
  it("divide por · y limpia espacios y vacíos", () => {
    expect(parseOrdenDelDia("Apertura · Plancha · Cierre")).toEqual([
      "Apertura",
      "Plancha",
      "Cierre",
    ]);
    expect(parseOrdenDelDia("Uno ·  · Dos · ")).toEqual(["Uno", "Dos"]);
  });
  it("null/undefined/vacío devuelven arreglo vacío", () => {
    expect(parseOrdenDelDia(null)).toEqual([]);
    expect(parseOrdenDelDia(undefined)).toEqual([]);
    expect(parseOrdenDelDia("")).toEqual([]);
  });
});

// ───────────────────────── Asistencia ─────────────────────────

describe("resumenAsistencia", () => {
  const t = tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z" });
  it("cuenta presentes/convocados HH∴ y visitantes; calcula %", () => {
    const asis = [
      asistencia({ id: "a1", tenida_id: "T1", miembro_id: "m1", estado: "presente" }),
      asistencia({ id: "a2", tenida_id: "T1", miembro_id: "m2", estado: "ausente" }),
      asistencia({ id: "a3", tenida_id: "T1", miembro_id: "m3", estado: "justificado" }),
      asistencia({ id: "a4", tenida_id: "T1", es_visitante: true, estado: "presente" }),
      asistencia({ id: "a5", tenida_id: "T2", miembro_id: "m9", estado: "presente" }),
    ];
    const r = resumenAsistencia(t, asis);
    expect(r.presentes).toBe(1);
    expect(r.convocados).toBe(3);
    expect(r.visitantes).toBe(1);
    expect(r.pct).toBe(33);
    expect(r.tenida).toBe(t);
  });
  it("sin convocados el % es 0", () => {
    expect(resumenAsistencia(t, []).pct).toBe(0);
  });
});

describe("tendenciaAsistencia", () => {
  it("últimas N realizadas en orden cronológico ascendente", () => {
    const ts = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T3", fecha: "2026-03-01T00:00:00Z", estado: "realizada" }),
    ];
    const out = tendenciaAsistencia(ts, [], 2);
    expect(out.map((r) => r.tenida.id)).toEqual(["T2", "T3"]);
  });
  it("ignora tenidas no realizadas", () => {
    const ts = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "P1", fecha: "2026-02-01T00:00:00Z", estado: "programada" }),
    ];
    expect(tendenciaAsistencia(ts, []).map((r) => r.tenida.id)).toEqual(["T1"]);
  });
  it("vacío devuelve vacío", () => {
    expect(tendenciaAsistencia([], [])).toEqual([]);
  });
});

// ───────────────────────── Óbolos ─────────────────────────

describe("sumarMontos", () => {
  it("suma montos en Bs", () => {
    expect(sumarMontos([{ monto: 150 }, { monto: 350.5 }, { monto: 0 }])).toBe(500.5);
  });
  it("lista vacía suma 0", () => {
    expect(sumarMontos([])).toBe(0);
  });
});

describe("resumenObolos", () => {
  const obolos = [
    obolo({ id: "o1", periodo: "2026-06", estado: "pagado", monto: 200 }),
    obolo({ id: "o2", periodo: "2026-06", estado: "pagado", monto: 100 }),
    obolo({ id: "o3", periodo: "2026-06", estado: "mora", monto: 150 }),
    obolo({ id: "o4", periodo: "2026-06", estado: "pendiente", monto: 50 }),
    obolo({ id: "o5", periodo: "2026-06", estado: "exento", monto: 999 }),
    obolo({ id: "o6", periodo: "2026-05", estado: "pagado", monto: 777 }),
  ];
  it("clasifica por estado, recauda y calcula % cobranza", () => {
    const r = resumenObolos(obolos, "2026-06");
    expect(r.periodo).toBe("2026-06");
    expect(r.pagados.map((o) => o.id)).toEqual(["o1", "o2"]);
    expect(r.mora.map((o) => o.id)).toEqual(["o3"]);
    expect(r.pendientes.map((o) => o.id)).toEqual(["o4"]);
    expect(r.exentos.map((o) => o.id)).toEqual(["o5"]);
    expect(r.recaudado).toBe(300);
    expect(r.enMora).toBe(200); // mora 150 + pendiente 50
    // exigibles = pagados+mora+pendiente = 4; pagados 2 → 50%
    expect(r.pctCobranza).toBe(50);
  });
  it("sin óbolos exigibles el % es 0", () => {
    const r = resumenObolos([obolo({ id: "x", periodo: "2026-06", estado: "exento" })], "2026-06");
    expect(r.pctCobranza).toBe(0);
    expect(r.recaudado).toBe(0);
  });
  it("periodo sin datos da todo en cero", () => {
    const r = resumenObolos(obolos, "2030-01");
    expect(r.pagados).toEqual([]);
    expect(r.recaudado).toBe(0);
    expect(r.pctCobranza).toBe(0);
  });
});

describe("morosos", () => {
  const miembros = [
    miembro({ id: "m1", apellidos: "Arce" }),
    miembro({ id: "m2", apellidos: "Banzer" }),
    miembro({ id: "m3", apellidos: "Cossio" }),
  ];
  const obolos = [
    obolo({ id: "o1", periodo: "2026-06", miembro_id: "m1", estado: "pendiente", monto: 80 }),
    obolo({ id: "o2", periodo: "2026-06", miembro_id: "m2", estado: "mora", monto: 50 }),
    obolo({ id: "o3", periodo: "2026-06", miembro_id: "m3", estado: "mora", monto: 120 }),
    obolo({ id: "o4", periodo: "2026-06", miembro_id: "m1", estado: "pagado", monto: 99 }),
    obolo({ id: "o5", periodo: "2026-05", miembro_id: "m2", estado: "mora", monto: 999 }),
  ];
  it("mora antes que pendiente, luego monto desc; empareja hermano", () => {
    const out = morosos(obolos, miembros, "2026-06");
    expect(out.map((x) => x.obolo.id)).toEqual(["o3", "o2", "o1"]);
    expect(out[0].miembro?.apellidos).toBe("Cossio");
  });
  it("respeta el límite", () => {
    expect(morosos(obolos, miembros, "2026-06", 1).map((x) => x.obolo.id)).toEqual(["o3"]);
  });
  it("hermano inexistente queda undefined", () => {
    const out = morosos(
      [obolo({ id: "z", periodo: "2026-06", miembro_id: "fantasma", estado: "mora" })],
      miembros,
      "2026-06"
    );
    expect(out[0].miembro).toBeUndefined();
  });
  it("sin morosos devuelve vacío", () => {
    expect(morosos([], miembros, "2026-06")).toEqual([]);
  });
});

// ───────────────────────── Tesorería ─────────────────────────

describe("resumenTesoreria", () => {
  it("calcula ingresos, egresos, saldo y tronco de beneficencia", () => {
    const movs = [
      movimiento({ id: "1", tipo: "ingreso", monto: 1000 }),
      movimiento({ id: "2", tipo: "egreso", monto: 300 }),
      movimiento({ id: "3", tipo: "ingreso", monto: 200, es_beneficencia: true }),
      movimiento({ id: "4", tipo: "egreso", monto: 50, es_beneficencia: true }),
    ];
    const r = resumenTesoreria(movs);
    expect(r.ingresos).toBe(1200);
    expect(r.egresos).toBe(350);
    expect(r.saldo).toBe(850);
    expect(r.saldoBeneficencia).toBe(150); // 200 - 50
  });
  it("sin movimientos todo en cero", () => {
    expect(resumenTesoreria([])).toEqual({
      ingresos: 0,
      egresos: 0,
      saldo: 0,
      saldoBeneficencia: 0,
    });
  });
});

// ───────────────────────── Índice de salud ─────────────────────────

describe("indiceSalud", () => {
  it("templo en orden cuando salud ≥ 75", () => {
    const r = indiceSalud({ activos: 10, totalCuadro: 10, pctAsistencia: 90, pctCobranza: 90 });
    expect(r.salud).toBe(94); // 0.4 + 0.27 + 0.27 = 0.94
    expect(r.tone).toBe("success");
    expect(r.label).toBe("Templo en orden");
    expect(r.ejeMembresia).toBe(100);
    expect(r.ejeAsistencia).toBe(90);
    expect(r.ejeFinanzas).toBe(90);
  });
  it("requiere atención en la franja media (50..74)", () => {
    const r = indiceSalud({ activos: 5, totalCuadro: 10, pctAsistencia: 60, pctCobranza: 60 });
    // 0.2 + 0.18 + 0.18 = 0.56
    expect(r.salud).toBe(56);
    expect(r.tone).toBe("warning");
    expect(r.label).toBe("Requiere atención");
  });
  it("llamado a columnas cuando salud < 50", () => {
    const r = indiceSalud({ activos: 1, totalCuadro: 10, pctAsistencia: 10, pctCobranza: 10 });
    expect(r.salud).toBeLessThan(50);
    expect(r.tone).toBe("danger");
    expect(r.label).toBe("Llamado a columnas");
  });
  it("cuadro vacío no divide por cero (eje membresía 0)", () => {
    const r = indiceSalud({ activos: 0, totalCuadro: 0, pctAsistencia: 0, pctCobranza: 0 });
    expect(r.salud).toBe(0);
    expect(r.ejeMembresia).toBe(0);
    expect(r.tone).toBe("danger");
  });
});

// ───────────────────────── Alertas ─────────────────────────

describe("construirAlertas", () => {
  it("genera y ordena por severidad (danger → warning)", () => {
    const obolos = [
      obolo({ id: "o1", periodo: "2026-06", estado: "mora", monto: 100 }),
      obolo({ id: "o2", periodo: "2026-06", estado: "pendiente", monto: 50 }),
      obolo({ id: "o3", periodo: "2026-05", estado: "mora", monto: 999 }), // otro periodo: ignorado
    ];
    const planchas = [plancha({ id: "p1", estado: "borrador" }), plancha({ id: "p2", estado: "aprobada" })];
    const tenidas = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T3", fecha: "2026-03-01T00:00:00Z", estado: "programada" }),
    ];
    const actas = [
      acta({ id: "ac1", tenida_id: "T1", estado: "aprobada" }), // ok
      acta({ id: "ac2", tenida_id: "T2", estado: "borrador" }), // cuenta como sin acta
    ];
    const out = construirAlertas({ obolos, planchas, tenidas, actas, periodo: "2026-06" });
    const ids = out.map((a) => a.id);
    expect(ids[0]).toBe("obolos-mora"); // danger primero
    expect(ids).toContain("obolos-pendientes");
    expect(ids).toContain("planchas-borrador");
    expect(ids).toContain("tenidas-sin-acta");

    // severidades en orden no decreciente
    const orden = { danger: 0, warning: 1, info: 2 } as const;
    const sev = out.map((a) => orden[a.severidad]);
    expect([...sev]).toEqual([...sev].sort((a, b) => a - b));

    const mora = out.find((a) => a.id === "obolos-mora")!;
    expect(mora.severidad).toBe("danger");
    expect(mora.href).toBe("/obolos");
    expect(mora.detalle).toContain("Bs 100");

    const sinActa = out.find((a) => a.id === "tenidas-sin-acta")!;
    expect(sinActa.titulo).toContain("1"); // solo T2 (T1 aprobada, T3 programada)
    expect(sinActa.href).toBe("/actas");
  });

  it("tenida realizada sin acta alguna también alerta", () => {
    const tenidas = [tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" })];
    const out = construirAlertas({
      obolos: [],
      planchas: [],
      tenidas,
      actas: [],
      periodo: "2026-06",
    });
    expect(out.map((a) => a.id)).toEqual(["tenidas-sin-acta"]);
  });

  it("singular vs plural en el título de óbolos en mora", () => {
    const uno = construirAlertas({
      obolos: [obolo({ id: "o1", periodo: "2026-06", estado: "mora" })],
      planchas: [],
      tenidas: [],
      actas: [],
      periodo: "2026-06",
    });
    expect(uno[0].titulo).toContain("óbolo en mora");

    const varios = construirAlertas({
      obolos: [
        obolo({ id: "o1", periodo: "2026-06", estado: "mora" }),
        obolo({ id: "o2", periodo: "2026-06", estado: "mora" }),
      ],
      planchas: [],
      tenidas: [],
      actas: [],
      periodo: "2026-06",
    });
    expect(varios[0].titulo).toContain("óbolos en mora");
  });

  it("sin pendientes el Taller no muestra alertas", () => {
    const out = construirAlertas({
      obolos: [obolo({ id: "o1", periodo: "2026-06", estado: "pagado" })],
      planchas: [plancha({ id: "p1", estado: "aprobada" })],
      tenidas: [tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" })],
      actas: [acta({ id: "ac1", tenida_id: "T1", estado: "aprobada" })],
      periodo: "2026-06",
    });
    expect(out).toEqual([]);
  });
});

// ───────────────────────── Formato compacto de Bs ─────────────────────────

describe("formatoSimpleBs", () => {
  it("agrupa miles con punto y prefija Bs", () => {
    expect(formatoSimpleBs(0)).toBe("Bs 0");
    expect(formatoSimpleBs(100)).toBe("Bs 100");
    expect(formatoSimpleBs(1350)).toBe("Bs 1.350");
    expect(formatoSimpleBs(1234567)).toBe("Bs 1.234.567");
  });
  it("redondea decimales", () => {
    expect(formatoSimpleBs(1350.49)).toBe("Bs 1.350");
    expect(formatoSimpleBs(1350.5)).toBe("Bs 1.351");
  });
  it("conserva el signo en negativos", () => {
    expect(formatoSimpleBs(-1350)).toBe("Bs -1.350");
  });
});
