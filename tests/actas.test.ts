import { describe, it, expect } from "vitest";
import {
  gradoNombre,
  gradoAbrevSeguro,
  tipoTenidaNombre,
  calcularEstadisticasActas,
  ordenarActasPorFechaTenida,
  tenidasSinActa,
  contarTexto,
  construirOpcionesTenida,
  FLUJO_ESTADOS_ACTA,
  siguienteEstadoActa,
  etiquetaAvanzarEstado,
  transicionValida,
  fechaLargaActa,
  horaActa,
  renderPlantillaActa,
  descripcionEstadoActa,
} from "@/app/(app)/actas/logic";
import type { Acta, Tenida, EstadoActa } from "@/lib/types";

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

function acta(p: Partial<Acta> & { id: string; tenida_id: string }): Acta {
  return {
    logia_id: "L1",
    contenido: null,
    audio_url: null,
    transcripcion: null,
    estado: "borrador",
    aprobada_por: null,
    created_at: "2026-01-01T00:00:00Z",
    ...p,
  } as Acta;
}

// ───────────────────────── Etiquetas seguras ─────────────────────────

describe("gradoNombre", () => {
  it("mapea grados simbólicos conocidos", () => {
    expect(gradoNombre(1)).toBe("Aprendiz");
    expect(gradoNombre(2)).toBe("Compañero");
    expect(gradoNombre(3)).toBe("Maestro");
  });
  it("mapea grados del escocismo", () => {
    expect(gradoNombre(18)).toBe("Soberano Príncipe Rosacruz");
    expect(gradoNombre(33)).toBe("Soberano Gran Inspector General");
  });
  it("grado fuera del mapa cae en '<n>°'", () => {
    expect(gradoNombre(99)).toBe("99°");
  });
});

describe("gradoAbrevSeguro", () => {
  it("abreviaturas conocidas", () => {
    expect(gradoAbrevSeguro(1)).toBe("Apr∴");
    expect(gradoAbrevSeguro(2)).toBe("Comp∴");
    expect(gradoAbrevSeguro(3)).toBe("M∴M∴");
  });
  it("abrevia el escocismo con romano y degrada fuera de rango", () => {
    expect(gradoAbrevSeguro(30)).toBe("XXX°");
    expect(gradoAbrevSeguro(99)).toBe("99°");
  });
});

describe("tipoTenidaNombre", () => {
  it("traduce los tipos conocidos", () => {
    expect(tipoTenidaNombre("ordinaria")).toBe("Ordinaria");
    expect(tipoTenidaNombre("magna")).toBe("Magna");
    expect(tipoTenidaNombre("funebre")).toBe("Fúnebre");
  });
});

// ───────────────────────── Estadísticas ─────────────────────────

describe("calcularEstadisticasActas", () => {
  it("camino feliz: cuenta por estado, pendientes y % aprobadas", () => {
    const actas = [
      acta({ id: "a1", tenida_id: "T1", estado: "aprobada" }),
      acta({ id: "a2", tenida_id: "T2", estado: "aprobada" }),
      acta({ id: "a3", tenida_id: "T3", estado: "revision" }),
      acta({ id: "a4", tenida_id: "T4", estado: "borrador" }),
    ];
    const tenidas = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T3", fecha: "2026-03-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T4", fecha: "2026-04-01T00:00:00Z", estado: "realizada" }),
      // realizada sin acta levantada
      tenida({ id: "T5", fecha: "2026-05-01T00:00:00Z", estado: "realizada" }),
      // programada sin acta NO cuenta como "sinActa"
      tenida({ id: "T6", fecha: "2026-06-01T00:00:00Z", estado: "programada" }),
    ];
    const e = calcularEstadisticasActas(actas, tenidas);
    expect(e.total).toBe(4);
    expect(e.aprobadas).toBe(2);
    expect(e.enRevision).toBe(1);
    expect(e.borradores).toBe(1);
    expect(e.pendientes).toBe(2); // total - aprobadas
    expect(e.sinActa).toBe(1); // solo T5
    expect(e.porcentajeAprobadas).toBe(50);
  });

  it("listas vacías: todo en cero (sin dividir por cero)", () => {
    const e = calcularEstadisticasActas([], []);
    expect(e).toEqual({
      total: 0,
      borradores: 0,
      enRevision: 0,
      aprobadas: 0,
      pendientes: 0,
      sinActa: 0,
      porcentajeAprobadas: 0,
    });
  });

  it("100% aprobadas y redondeo de porcentaje", () => {
    const actas = [
      acta({ id: "a1", tenida_id: "T1", estado: "aprobada" }),
      acta({ id: "a2", tenida_id: "T2", estado: "aprobada" }),
      acta({ id: "a3", tenida_id: "T3", estado: "borrador" }),
    ];
    const e = calcularEstadisticasActas(actas, []);
    expect(e.porcentajeAprobadas).toBe(67); // 2/3 = 66.6 → 67
  });

  it("una tenida con acta no se cuenta como sinActa", () => {
    const actas = [acta({ id: "a1", tenida_id: "T1", estado: "borrador" })];
    const tenidas = [tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" })];
    expect(calcularEstadisticasActas(actas, tenidas).sinActa).toBe(0);
  });
});

// ───────────────────────── Ordenamientos / filtros ─────────────────────────

describe("ordenarActasPorFechaTenida", () => {
  it("ordena por fecha de tenida descendente sin mutar la entrada", () => {
    const tenidas = [
      tenida({ id: "T1", fecha: "2026-01-10T00:00:00Z" }),
      tenida({ id: "T2", fecha: "2026-03-10T00:00:00Z" }),
      tenida({ id: "T3", fecha: "2026-02-10T00:00:00Z" }),
    ];
    const actas = [
      acta({ id: "a1", tenida_id: "T1" }),
      acta({ id: "a2", tenida_id: "T2" }),
      acta({ id: "a3", tenida_id: "T3" }),
    ];
    const out = ordenarActasPorFechaTenida(actas, tenidas);
    expect(out.map((a) => a.id)).toEqual(["a2", "a3", "a1"]);
    expect(actas.map((a) => a.id)).toEqual(["a1", "a2", "a3"]); // no muta
  });

  it("acta cuya tenida no existe va al final (fecha vacía)", () => {
    const tenidas = [tenida({ id: "T1", fecha: "2026-05-10T00:00:00Z" })];
    const actas = [
      acta({ id: "huerfana", tenida_id: "TX" }),
      acta({ id: "a1", tenida_id: "T1" }),
    ];
    const out = ordenarActasPorFechaTenida(actas, tenidas);
    expect(out.map((a) => a.id)).toEqual(["a1", "huerfana"]);
  });

  it("lista vacía devuelve vacío", () => {
    expect(ordenarActasPorFechaTenida([], [])).toEqual([]);
  });
});

describe("tenidasSinActa", () => {
  it("excluye tenidas con acta y prioriza realizadas, luego fecha desc", () => {
    const tenidas = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z", estado: "programada" }),
      tenida({ id: "T3", fecha: "2026-03-01T00:00:00Z", estado: "realizada" }),
      tenida({ id: "T4", fecha: "2026-04-01T00:00:00Z", estado: "programada" }),
    ];
    const actas = [acta({ id: "a1", tenida_id: "T3" })]; // T3 ya tiene acta
    const out = tenidasSinActa(tenidas, actas);
    // T3 excluida. Realizadas primero (T1), luego programadas por fecha desc (T4, T2)
    expect(out.map((t) => t.id)).toEqual(["T1", "T4", "T2"]);
  });

  it("no muta la entrada", () => {
    const tenidas = [
      tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z" }),
      tenida({ id: "T2", fecha: "2026-02-01T00:00:00Z" }),
    ];
    const copia = tenidas.map((t) => t.id);
    tenidasSinActa(tenidas, []);
    expect(tenidas.map((t) => t.id)).toEqual(copia);
  });

  it("todas con acta devuelve vacío", () => {
    const tenidas = [tenida({ id: "T1", fecha: "2026-01-01T00:00:00Z" })];
    const actas = [acta({ id: "a1", tenida_id: "T1" })];
    expect(tenidasSinActa(tenidas, actas)).toEqual([]);
  });
});

// ───────────────────────── Conteo de texto ─────────────────────────

describe("contarTexto", () => {
  it("camino feliz: palabras, caracteres y párrafos", () => {
    const c = contarTexto("Hola mundo\n\nSegundo párrafo aquí");
    expect(c.palabras).toBe(5);
    expect(c.parrafos).toBe(2);
    expect(c.caracteres).toBe("Hola mundo\n\nSegundo párrafo aquí".length);
  });

  it("null/undefined/vacío dan todo en cero", () => {
    for (const v of [null, undefined, "", "   "]) {
      const c = contarTexto(v);
      expect(c.palabras).toBe(0);
      expect(c.parrafos).toBe(0);
    }
    expect(contarTexto(null).caracteres).toBe(0);
  });

  it("ignora espacios múltiples y saltos al contar palabras", () => {
    const c = contarTexto("  uno   dos\t tres \n cuatro  ");
    expect(c.palabras).toBe(4);
  });

  it("caracteres sin espacios excluye todo whitespace", () => {
    const c = contarTexto("a b\nc");
    expect(c.caracteres).toBe(5);
    expect(c.caracteresSinEspacios).toBe(3);
  });

  it("párrafos separados por línea en blanco, no por simple salto", () => {
    expect(contarTexto("linea 1\nlinea 2").parrafos).toBe(1);
    expect(contarTexto("p1\n\np2\n\np3").parrafos).toBe(3);
  });
});

// ───────────────────────── Opciones de tenida ─────────────────────────

describe("construirOpcionesTenida", () => {
  const fmt = (iso: string) => `FMT(${iso})`;

  it("arma etiqueta con tipo, grado abreviado y fecha formateada", () => {
    const ts = [
      tenida({ id: "T1", fecha: "2026-05-01T20:00:00Z", tipo: "magna", grado: 3, estado: "realizada" }),
    ];
    const out = construirOpcionesTenida(ts, fmt);
    expect(out).toEqual([
      { id: "T1", etiqueta: "Magna · M∴M∴ · FMT(2026-05-01T20:00:00Z)" },
    ]);
  });

  it("marca '(programada)' solo para tenidas programadas", () => {
    const ts = [
      tenida({ id: "T1", fecha: "2026-05-01T20:00:00Z", estado: "programada" }),
      tenida({ id: "T2", fecha: "2026-05-02T20:00:00Z", estado: "realizada" }),
    ];
    const out = construirOpcionesTenida(ts, fmt);
    expect(out[0].etiqueta).toContain("(programada)");
    expect(out[1].etiqueta).not.toContain("(programada)");
  });

  it("lista vacía devuelve vacío", () => {
    expect(construirOpcionesTenida([], fmt)).toEqual([]);
  });
});

// ───────────────────────── Flujo de estados ─────────────────────────

describe("FLUJO_ESTADOS_ACTA", () => {
  it("orden canónico borrador → revisión → aprobada", () => {
    expect(FLUJO_ESTADOS_ACTA).toEqual(["borrador", "revision", "aprobada"]);
  });
});

describe("siguienteEstadoActa", () => {
  it("avanza un paso por estado", () => {
    expect(siguienteEstadoActa("borrador")).toBe("revision");
    expect(siguienteEstadoActa("revision")).toBe("aprobada");
  });
  it("el último estado no tiene siguiente", () => {
    expect(siguienteEstadoActa("aprobada")).toBeNull();
  });
});

describe("etiquetaAvanzarEstado", () => {
  it("etiquetas de acción por estado", () => {
    expect(etiquetaAvanzarEstado("borrador")).toBe("Enviar a revisión");
    expect(etiquetaAvanzarEstado("revision")).toBe("Aprobar acta");
  });
  it("aprobada no ofrece avanzar", () => {
    expect(etiquetaAvanzarEstado("aprobada")).toBeNull();
  });
});

describe("transicionValida", () => {
  it("permite avanzar o retroceder un solo paso", () => {
    expect(transicionValida("borrador", "revision")).toBe(true);
    expect(transicionValida("revision", "borrador")).toBe(true);
    expect(transicionValida("revision", "aprobada")).toBe(true);
    expect(transicionValida("aprobada", "revision")).toBe(true);
  });
  it("permite quedarse en el mismo estado (distancia 0)", () => {
    expect(transicionValida("borrador", "borrador")).toBe(true);
  });
  it("rechaza saltos de dos pasos", () => {
    expect(transicionValida("borrador", "aprobada")).toBe(false);
    expect(transicionValida("aprobada", "borrador")).toBe(false);
  });
  it("rechaza estados desconocidos", () => {
    expect(transicionValida("borrador", "inexistente" as EstadoActa)).toBe(false);
  });
});

// ───────────────────────── Fecha / hora puras ─────────────────────────

describe("fechaLargaActa", () => {
  it("formatea ISO válido a fecha larga es-BO con día de semana", () => {
    const out = fechaLargaActa("2026-06-12T20:00:00Z");
    expect(out).toContain("2026");
    expect(out.length).toBeGreaterThan(8);
  });
  it("ISO inválido devuelve el string original", () => {
    expect(fechaLargaActa("no-es-fecha")).toBe("no-es-fecha");
  });
});

describe("horaActa", () => {
  it("ISO inválido degrada a 20:00", () => {
    expect(horaActa("basura")).toBe("20:00");
  });
  it("ISO válido devuelve HH:MM", () => {
    expect(horaActa("2026-06-12T20:30:00Z")).toMatch(/\d{2}:\d{2}/);
  });
});

// ───────────────────────── Plantilla de acta ─────────────────────────

describe("renderPlantillaActa", () => {
  const t = tenida({
    id: "T1",
    fecha: "2026-06-12T20:00:00Z",
    tipo: "ordinaria",
    grado: 1,
    lugar: "Templo Central",
    orden_del_dia: "Lectura de planchas",
  });

  it("usa datos de logia, V∴M∴ y Secretario provistos", () => {
    const out = renderPlantillaActa({
      tenida: t,
      logiaNombre: "Estrella del Sur",
      logiaNumero: 12,
      oriente: "La Paz",
      venerable: "Juan Pérez",
      secretario: "Luis Vargas",
    });
    expect(out).toContain('RESP∴ LOG∴ "ESTRELLA DEL SUR" N° 12');
    expect(out).toContain("OR∴ DE LA PAZ");
    expect(out).toContain("Juan Pérez");
    expect(out).toContain("Luis Vargas");
    expect(out).toContain("Templo Central");
    expect(out).toContain("Lectura de planchas");
  });

  it("aplica valores por defecto cuando faltan datos", () => {
    const out = renderPlantillaActa({ tenida: t });
    expect(out).toContain("LUZ DEL ORIENTE");
    expect(out).toContain("N° 7");
    expect(out).toContain("SANTA CRUZ DE LA SIERRA");
    expect(out).toContain("[Nombre del V∴M∴]");
    expect(out).toContain("[Nombre del Secretario]");
  });

  it("contiene las cinco secciones rituales y el cierre T∴A∴F∴", () => {
    const out = renderPlantillaActa({ tenida: t });
    expect(out).toContain("I. APERTURA DE LOS TRABAJOS");
    expect(out).toContain("II. LECTURA Y APROBACIÓN DEL ACTA ANTERIOR");
    expect(out).toContain("III. DESARROLLO Y ORDEN DEL DÍA");
    expect(out).toContain("IV. TRONCO DE BENEFICENCIA");
    expect(out).toContain("V. CIERRE DE LOS TRABAJOS");
    expect(out).toContain("T∴A∴F∴");
    expect(out).toContain("Bs");
  });

  it("es determinista: mismo input → mismo output", () => {
    const datos = { tenida: t, venerable: "X", secretario: "Y" };
    expect(renderPlantillaActa(datos)).toBe(renderPlantillaActa(datos));
  });

  it("usa marcador cuando no hay orden del día", () => {
    const sinOrden = tenida({ id: "T2", fecha: "2026-06-12T20:00:00Z", orden_del_dia: null });
    const out = renderPlantillaActa({ tenida: sinOrden });
    expect(out).toContain("[Detallar el orden del día tratado]");
  });

  it("usa templo por defecto cuando no hay lugar", () => {
    const sinLugar = tenida({ id: "T3", fecha: "2026-06-12T20:00:00Z", lugar: null });
    const out = renderPlantillaActa({ tenida: sinLugar });
    expect(out).toContain("Templo de la Resp∴ Log∴");
  });
});

describe("descripcionEstadoActa", () => {
  it("prefija la etiqueta del estado", () => {
    expect(descripcionEstadoActa("borrador")).toContain("Borrador:");
    expect(descripcionEstadoActa("revision")).toContain("En revisión:");
    expect(descripcionEstadoActa("aprobada")).toContain("Aprobada:");
  });
});
