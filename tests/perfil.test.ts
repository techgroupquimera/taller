import { describe, it, expect } from "vitest";
import {
  aniosAntiguedad,
  antiguedadTexto,
  tituloAntiguedad,
  insigniaTono,
  insigniaAntiguedad,
  hitosGrado,
  oficioVigente,
  ordenarOficios,
  ordenarObolos,
  totalAdeudado,
  resumenObolos,
  resumenAsistencia,
  ordenarPlanchas,
  ordenarCertificados,
} from "@/app/(app)/perfil/logic";
import type {
  Oficio,
  Obolo,
  Asistencia,
  Tenida,
  Plancha,
  Certificado,
} from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

/** 2026-06-20 12:00 UTC, marca temporal fija para todos los cálculos. */
const AHORA = new Date("2026-06-20T12:00:00.000Z").getTime();

function oficio(p: Partial<Oficio> & { id: string }): Oficio {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    cargo: "Tesorero",
    periodo: "2025-2026",
    desde: null,
    hasta: null,
    activo: false,
    ...p,
  };
}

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

function asistencia(p: Partial<Asistencia> & { id: string }): Asistencia {
  return {
    tenida_id: "t1",
    miembro_id: "m1",
    visitante_nombre: null,
    visitante_logia: null,
    estado: "presente",
    es_visitante: false,
    ...p,
  };
}

function tenida(p: Partial<Tenida> & { id: string }): Tenida {
  return {
    logia_id: "L1",
    fecha: "2026-06-01T20:00:00.000Z",
    tipo: "ordinaria",
    grado: 1,
    lugar: null,
    orden_del_dia: null,
    estado: "realizada",
    created_at: "2026-05-01T00:00:00.000Z",
    ...p,
  };
}

function plancha(p: Partial<Plancha> & { id: string }): Plancha {
  return {
    logia_id: "L1",
    titulo: "Sobre la piedra bruta",
    autor_id: "m1",
    grado: 1,
    tema: null,
    resumen: null,
    archivo_url: null,
    tenida_id: null,
    estado: "presentada",
    fecha: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...p,
  };
}

function certificado(p: Partial<Certificado> & { id: string }): Certificado {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    tipo: "presencia",
    tenida_id: null,
    titulo: "Certificado",
    descripcion: null,
    pdf_url: null,
    codigo: "ABC123",
    emitido: "2026-01-01",
    created_at: "2026-01-01T00:00:00.000Z",
    ...p,
  };
}

// ───────────────────────────── Antigüedad ─────────────────────────────

describe("aniosAntiguedad", () => {
  it("calcula años cumplidos desde la iniciación", () => {
    expect(aniosAntiguedad("2021-01-01T00:00:00.000Z", AHORA)).toBe(5);
    expect(aniosAntiguedad("2025-01-01T00:00:00.000Z", AHORA)).toBe(1);
  });

  it("devuelve 0 para menos de un año cumplido", () => {
    expect(aniosAntiguedad("2026-01-01T00:00:00.000Z", AHORA)).toBe(0);
  });

  it("devuelve null si no hay fecha o es inválida", () => {
    expect(aniosAntiguedad(null, AHORA)).toBeNull();
    expect(aniosAntiguedad("", AHORA)).toBeNull();
    expect(aniosAntiguedad("no-es-fecha", AHORA)).toBeNull();
  });

  it("nunca devuelve negativos cuando la iniciación es futura", () => {
    expect(aniosAntiguedad("2030-01-01T00:00:00.000Z", AHORA)).toBe(0);
  });

  it("usa Date.now() por defecto sin romper", () => {
    const r = aniosAntiguedad("2000-01-01T00:00:00.000Z");
    expect(typeof r).toBe("number");
    expect(r as number).toBeGreaterThanOrEqual(20);
  });
});

describe("antiguedadTexto", () => {
  it("plural, singular, menos de un año y vacío", () => {
    expect(antiguedadTexto("2021-01-01T00:00:00.000Z", AHORA)).toBe("5 años");
    expect(antiguedadTexto("2025-01-01T00:00:00.000Z", AHORA)).toBe("1 año");
    expect(antiguedadTexto("2026-01-01T00:00:00.000Z", AHORA)).toBe("menos de 1 año");
    expect(antiguedadTexto(null, AHORA)).toBe("—");
    expect(antiguedadTexto("basura", AHORA)).toBe("—");
  });
});

describe("tituloAntiguedad", () => {
  it("asigna el título honorífico por tramos", () => {
    expect(tituloAntiguedad("2026-01-01T00:00:00.000Z", AHORA)).toBe("Hermano novel"); // 0
    expect(tituloAntiguedad("2024-01-01T00:00:00.000Z", AHORA)).toBe("Hermano"); // 2
    expect(tituloAntiguedad("2021-01-01T00:00:00.000Z", AHORA)).toBe("Hermano de experiencia"); // 5
    expect(tituloAntiguedad("2014-01-01T00:00:00.000Z", AHORA)).toBe("Decano del Taller"); // 12
    expect(tituloAntiguedad("2000-01-01T00:00:00.000Z", AHORA)).toBe("Patriarca de la Logia"); // 26
  });

  it("devuelve null sin fecha computable", () => {
    expect(tituloAntiguedad(null, AHORA)).toBeNull();
    expect(tituloAntiguedad("basura", AHORA)).toBeNull();
  });
});

describe("insigniaTono", () => {
  it("mapea tramos a tonos de Badge", () => {
    expect(insigniaTono(null, AHORA)).toBe("neutral");
    expect(insigniaTono("2026-01-01T00:00:00.000Z", AHORA)).toBe("neutral"); // 0
    expect(insigniaTono("2024-01-01T00:00:00.000Z", AHORA)).toBe("neutral"); // 2
    expect(insigniaTono("2021-01-01T00:00:00.000Z", AHORA)).toBe("info"); // 5
    expect(insigniaTono("2014-01-01T00:00:00.000Z", AHORA)).toBe("success"); // 12
    expect(insigniaTono("2000-01-01T00:00:00.000Z", AHORA)).toBe("gold"); // 26
  });
});

describe("insigniaAntiguedad", () => {
  it("agrega años, texto, título y tono coherentes", () => {
    expect(insigniaAntiguedad("2021-01-01T00:00:00.000Z", AHORA)).toEqual({
      anios: 5,
      texto: "5 años",
      titulo: "Hermano de experiencia",
      tono: "info",
    });
  });

  it("ante fecha ausente devuelve insignia neutra", () => {
    expect(insigniaAntiguedad(null, AHORA)).toEqual({
      anios: null,
      texto: "—",
      titulo: null,
      tono: "neutral",
    });
  });
});

// ───────────────────────── Trayectoria de grados ─────────────────────────

describe("hitosGrado", () => {
  it("marca alcanzado según el grado actual y conserva fechas", () => {
    const hitos = hitosGrado({
      grado: 2,
      fecha_iniciacion: "2020-01-01",
      fecha_companero: "2022-01-01",
      fecha_maestro: null,
    });
    expect(hitos).toHaveLength(3);
    expect(hitos.map((h) => h.grado)).toEqual([1, 2, 3]);
    expect(hitos.map((h) => h.alcanzado)).toEqual([true, true, false]);
    expect(hitos[0].fecha).toBe("2020-01-01");
    expect(hitos[2].fecha).toBeNull();
  });

  it("aprendiz reciente solo alcanzó el primer grado", () => {
    const hitos = hitosGrado({
      grado: 1,
      fecha_iniciacion: "2026-01-01",
      fecha_companero: null,
      fecha_maestro: null,
    });
    expect(hitos.map((h) => h.alcanzado)).toEqual([true, false, false]);
  });

  it("maestro alcanzó los tres grados", () => {
    const hitos = hitosGrado({
      grado: 3,
      fecha_iniciacion: "2010-01-01",
      fecha_companero: "2012-01-01",
      fecha_maestro: "2015-01-01",
    });
    expect(hitos.map((h) => h.alcanzado)).toEqual([true, true, true]);
  });
});

// ───────────────────────────── Oficios ─────────────────────────────

describe("oficioVigente", () => {
  it("devuelve el primer oficio activo", () => {
    const arr = [
      oficio({ id: "1", activo: false }),
      oficio({ id: "2", activo: true, cargo: "Venerable Maestro" }),
    ];
    expect(oficioVigente(arr)?.id).toBe("2");
  });

  it("devuelve null si ninguno está activo o lista vacía", () => {
    expect(oficioVigente([oficio({ id: "1", activo: false })])).toBeNull();
    expect(oficioVigente([])).toBeNull();
  });
});

describe("ordenarOficios", () => {
  it("pone el vigente primero y luego periodo descendente, sin mutar", () => {
    const arr = [
      oficio({ id: "viejo", activo: false, periodo: "2023-2024" }),
      oficio({ id: "activo", activo: true, periodo: "2024-2025" }),
      oficio({ id: "reciente", activo: false, periodo: "2025-2026" }),
    ];
    const out = ordenarOficios(arr);
    expect(out.map((o) => o.id)).toEqual(["activo", "reciente", "viejo"]);
    // original intacto
    expect(arr.map((o) => o.id)).toEqual(["viejo", "activo", "reciente"]);
    expect(out).not.toBe(arr);
  });

  it("lista vacía devuelve copia vacía", () => {
    expect(ordenarOficios([])).toEqual([]);
  });
});

// ───────────────────────────── Óbolos ─────────────────────────────

describe("ordenarObolos", () => {
  it("ordena por periodo descendente sin mutar", () => {
    const arr = [
      obolo({ id: "a", periodo: "2026-04" }),
      obolo({ id: "b", periodo: "2026-06" }),
      obolo({ id: "c", periodo: "2026-05" }),
    ];
    expect(ordenarObolos(arr).map((o) => o.id)).toEqual(["b", "c", "a"]);
    expect(arr.map((o) => o.id)).toEqual(["a", "b", "c"]);
  });
});

describe("totalAdeudado", () => {
  it("suma solo pendiente y mora", () => {
    const arr = [
      obolo({ id: "1", estado: "pendiente", monto: 150 }),
      obolo({ id: "2", estado: "mora", monto: 200 }),
      obolo({ id: "3", estado: "pagado", monto: 999 }),
      obolo({ id: "4", estado: "exento", monto: 999 }),
    ];
    expect(totalAdeudado(arr)).toBe(350);
  });

  it("lista vacía o todo pagado/exento adeuda 0", () => {
    expect(totalAdeudado([])).toBe(0);
    expect(
      totalAdeudado([
        obolo({ id: "1", estado: "pagado", monto: 100 }),
        obolo({ id: "2", estado: "exento", monto: 100 }),
      ]),
    ).toBe(0);
  });
});

describe("resumenObolos", () => {
  it("cuenta por estado y suma montos en Bs", () => {
    const arr = [
      obolo({ id: "1", estado: "pagado", monto: 100 }),
      obolo({ id: "2", estado: "pagado", monto: 50 }),
      obolo({ id: "3", estado: "pendiente", monto: 150 }),
      obolo({ id: "4", estado: "mora", monto: 200 }),
      obolo({ id: "5", estado: "exento", monto: 999 }),
    ];
    const r = resumenObolos(arr);
    expect(r.total).toBe(5);
    expect(r.pagados).toBe(2);
    expect(r.pendientes).toBe(1);
    expect(r.enMora).toBe(1);
    expect(r.exentos).toBe(1);
    expect(r.totalPagado).toBe(150);
    expect(r.totalAdeudado).toBe(350);
    expect(r.alDia).toBe(false);
  });

  it("sin deuda queda al día", () => {
    const r = resumenObolos([
      obolo({ id: "1", estado: "pagado", monto: 100 }),
      obolo({ id: "2", estado: "exento", monto: 100 }),
    ]);
    expect(r.totalAdeudado).toBe(0);
    expect(r.alDia).toBe(true);
  });

  it("lista vacía: todo cero pero al día", () => {
    const r = resumenObolos([]);
    expect(r).toEqual({
      total: 0,
      pagados: 0,
      pendientes: 0,
      enMora: 0,
      exentos: 0,
      totalAdeudado: 0,
      totalPagado: 0,
      alDia: true,
    });
  });
});

// ───────────────────────────── Asistencia ─────────────────────────────

describe("resumenAsistencia", () => {
  const tenidas = [
    tenida({ id: "t1", estado: "realizada" }),
    tenida({ id: "t2", estado: "realizada" }),
    tenida({ id: "t3", estado: "realizada" }),
    tenida({ id: "t4", estado: "realizada" }),
    tenida({ id: "tp", estado: "programada" }),
  ];

  it("cuenta presente y justificado como asistencia sobre tenidas realizadas", () => {
    const asis = [
      asistencia({ id: "a1", tenida_id: "t1", estado: "presente" }),
      asistencia({ id: "a2", tenida_id: "t2", estado: "justificado" }),
      asistencia({ id: "a3", tenida_id: "t3", estado: "ausente" }),
      asistencia({ id: "a4", tenida_id: "t4", estado: "presente" }),
    ];
    const r = resumenAsistencia(asis, tenidas);
    expect(r.realizadas).toBe(4);
    expect(r.presentes).toBe(3);
    expect(r.porcentaje).toBe(75);
  });

  it("ignora asistencias de tenidas no realizadas (programadas)", () => {
    const asis = [
      asistencia({ id: "a1", tenida_id: "t1", estado: "presente" }),
      asistencia({ id: "ap", tenida_id: "tp", estado: "presente" }),
    ];
    const r = resumenAsistencia(asis, tenidas);
    expect(r.realizadas).toBe(1);
    expect(r.presentes).toBe(1);
    expect(r.porcentaje).toBe(100);
  });

  it("porcentaje null cuando no hay base de tenidas realizadas con registro", () => {
    const r = resumenAsistencia([], tenidas);
    expect(r.realizadas).toBe(0);
    expect(r.presentes).toBe(0);
    expect(r.porcentaje).toBeNull();
  });

  it("redondea el porcentaje a entero", () => {
    // 1 de 3 → 33%
    const asis = [
      asistencia({ id: "a1", tenida_id: "t1", estado: "presente" }),
      asistencia({ id: "a2", tenida_id: "t2", estado: "ausente" }),
      asistencia({ id: "a3", tenida_id: "t3", estado: "ausente" }),
    ];
    expect(resumenAsistencia(asis, tenidas).porcentaje).toBe(33);
  });
});

// ───────────────────────── Planchas / Certificados ─────────────────────────

describe("ordenarPlanchas", () => {
  it("ordena por fecha descendente y cae a created_at sin fecha, sin mutar", () => {
    const arr = [
      plancha({ id: "a", fecha: "2026-01-01", created_at: "2025-01-01T00:00:00.000Z" }),
      plancha({ id: "b", fecha: "2026-03-01", created_at: "2025-01-01T00:00:00.000Z" }),
      plancha({ id: "c", fecha: null, created_at: "2026-05-01T00:00:00.000Z" }),
    ];
    expect(ordenarPlanchas(arr).map((p) => p.id)).toEqual(["c", "b", "a"]);
    expect(arr.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("ordenarCertificados", () => {
  it("ordena por fecha de emisión descendente sin mutar", () => {
    const arr = [
      certificado({ id: "a", emitido: "2026-01-01" }),
      certificado({ id: "b", emitido: "2026-06-01" }),
      certificado({ id: "c", emitido: "2026-03-01" }),
    ];
    expect(ordenarCertificados(arr).map((c) => c.id)).toEqual(["b", "c", "a"]);
    expect(arr.map((c) => c.id)).toEqual(["a", "b", "c"]);
  });
});
