import { describe, it, expect } from "vitest";
import {
  tratamiento,
  renderPlantilla,
  variablesUsadas,
  plantillaPorId,
  plantillasPorTipo,
  agruparMoraPorHermano,
  construirMensajeObolo,
  construirMensajeCitacion,
  marcaTenida,
  miembrosYaCitados,
  ordenarRecordatorios,
  contarPorEstado,
  historialEnviados,
  filtrarPorTipo,
  porcentajeEntrega,
  escaparCsv,
  historialCsv,
  instanteAviso,
  type MoraHermano,
  type FilaHistorialCsv,
} from "@/app/(app)/recordatorios/logic";
import {
  PLANTILLAS,
  PLANTILLA_DEFECTO,
  FIRMA_TESORERIA,
  FIRMA_SECRETARIA,
} from "@/app/(app)/recordatorios/constants";
import type { Recordatorio, Obolo, Miembro } from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

function obolo(p: Partial<Obolo> & { id: string }): Obolo {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    periodo: "2026-06",
    concepto: "Capitación",
    monto: 150,
    moneda: "BOB",
    estado: "mora",
    fecha_vencimiento: null,
    fecha_pago: null,
    metodo: null,
    created_at: "2026-06-01T00:00:00.000Z",
    ...p,
  };
}

function recordatorio(p: Partial<Recordatorio> & { id: string }): Recordatorio {
  return {
    logia_id: "L1",
    miembro_id: "m1",
    tipo: "obolo",
    canal: "whatsapp",
    mensaje: "—",
    estado: "pendiente",
    programado_para: null,
    enviado_at: null,
    created_at: "2026-06-01T00:00:00.000Z",
    ...p,
  };
}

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
    created_at: "2026-01-01T00:00:00.000Z",
    ...p,
  };
}

// ───────────────────────────── Tratamiento ─────────────────────────────

describe("tratamiento", () => {
  it("usa M∴M∴ para grado >= 3", () => {
    expect(tratamiento(3)).toBe("Q∴H∴ M∴M∴");
    expect(tratamiento(33)).toBe("Q∴H∴ M∴M∴");
  });

  it("usa Q∴H∴ para grados inferiores", () => {
    expect(tratamiento(1)).toBe("Q∴H∴");
    expect(tratamiento(2)).toBe("Q∴H∴");
    expect(tratamiento(0)).toBe("Q∴H∴");
  });
});

// ───────────────────────────── renderPlantilla ─────────────────────────────

describe("renderPlantilla", () => {
  it("sustituye una variable simple", () => {
    expect(renderPlantilla("Hola {{nombre}}", { nombre: "Ana" })).toBe("Hola Ana");
  });

  it("sustituye TODAS las apariciones de la misma variable", () => {
    expect(renderPlantilla("{{x}}-{{x}}-{{x}}", { x: "a" })).toBe("a-a-a");
  });

  it("acepta espacios internos en los marcadores", () => {
    expect(renderPlantilla("{{ nombre }}", { nombre: "Ana" })).toBe("Ana");
  });

  it("convierte números a string", () => {
    expect(renderPlantilla("{{monto}}", { monto: 300 })).toBe("300");
  });

  it("reemplaza claves null/undefined/ausentes por cadena vacía", () => {
    expect(renderPlantilla("[{{a}}][{{b}}][{{c}}]", { a: null, b: undefined })).toBe(
      "[][][]"
    );
  });

  it("recorta espacios sobrantes al final de línea y bordes", () => {
    expect(renderPlantilla("  Hola {{x}}  ", { x: "" })).toBe("Hola");
    expect(renderPlantilla("Linea {{x}}\nFin", { x: "" })).toBe("Linea\nFin");
  });

  it("no deja marcadores {{...}} sin resolver", () => {
    expect(renderPlantilla("{{desconocida}}", {})).toBe("");
  });
});

// ───────────────────────────── variablesUsadas ─────────────────────────────

describe("variablesUsadas", () => {
  it("lista las variables sin duplicados", () => {
    expect(variablesUsadas("{{a}} {{b}} {{a}}")).toEqual(["a", "b"]);
  });

  it("plantilla sin variables devuelve lista vacía", () => {
    expect(variablesUsadas("texto plano")).toEqual([]);
  });

  it("tolera espacios internos", () => {
    expect(variablesUsadas("{{ nombre }}")).toEqual(["nombre"]);
  });
});

// ───────────────────────────── Plantillas ─────────────────────────────

describe("plantillaPorId / plantillasPorTipo", () => {
  it("encuentra una plantilla existente", () => {
    const p = plantillaPorId("obolo_fraternal");
    expect(p?.id).toBe("obolo_fraternal");
    expect(p?.tipo).toBe("obolo");
  });

  it("devuelve null para id inexistente", () => {
    expect(plantillaPorId("no_existe")).toBeNull();
  });

  it("filtra por tipo obolo", () => {
    const obolos = plantillasPorTipo("obolo");
    expect(obolos.length).toBeGreaterThan(0);
    expect(obolos.every((p) => p.tipo === "obolo")).toBe(true);
  });

  it("filtra por tipo citacion", () => {
    const cit = plantillasPorTipo("citacion");
    expect(cit.length).toBeGreaterThan(0);
    expect(cit.every((p) => p.tipo === "citacion")).toBe(true);
  });

  it("las plantillas por defecto existen y son del tipo correcto", () => {
    expect(plantillaPorId(PLANTILLA_DEFECTO.obolo)?.tipo).toBe("obolo");
    expect(plantillaPorId(PLANTILLA_DEFECTO.citacion)?.tipo).toBe("citacion");
  });

  it("todas las plantillas declaradas se recuperan por id", () => {
    for (const p of PLANTILLAS) {
      expect(plantillaPorId(p.id)?.id).toBe(p.id);
    }
  });
});

// ───────────────────────────── agruparMoraPorHermano ─────────────────────────────

describe("agruparMoraPorHermano", () => {
  it("suma montos y recolecta periodos por hermano", () => {
    const arr = [
      obolo({ id: "1", miembro_id: "m1", monto: 100, periodo: "2026-05" }),
      obolo({ id: "2", miembro_id: "m1", monto: 50, periodo: "2026-06" }),
      obolo({ id: "3", miembro_id: "m2", monto: 200, periodo: "2026-06" }),
    ];
    const out = agruparMoraPorHermano(arr);
    const m1 = out.find((x: MoraHermano) => x.miembroId === "m1")!;
    const m2 = out.find((x: MoraHermano) => x.miembroId === "m2")!;
    expect(m1.total).toBe(150);
    expect(m1.periodos).toEqual(["2026-05", "2026-06"]);
    expect(m2.total).toBe(200);
    expect(out).toHaveLength(2);
  });

  it("excluye miembros indicados", () => {
    const arr = [
      obolo({ id: "1", miembro_id: "m1", monto: 100 }),
      obolo({ id: "2", miembro_id: "m2", monto: 50 }),
    ];
    const out = agruparMoraPorHermano(arr, ["m1"]);
    expect(out).toHaveLength(1);
    expect(out[0].miembroId).toBe("m2");
  });

  it("lista vacía devuelve arreglo vacío", () => {
    expect(agruparMoraPorHermano([])).toEqual([]);
  });

  it("acepta un Set como exclusión", () => {
    const arr = [obolo({ id: "1", miembro_id: "m1", monto: 100 })];
    expect(agruparMoraPorHermano(arr, new Set(["m1"]))).toEqual([]);
  });
});

// ───────────────────────────── construirMensajeObolo ─────────────────────────────

describe("construirMensajeObolo", () => {
  it("inserta tratamiento, nombre, monto y periodos", () => {
    const cuerpo =
      "{{tratamiento}} {{nombre}}: {{periodos}} por {{monto}}.";
    const msg = construirMensajeObolo(
      cuerpo,
      { nombres: "Ana", grado: 3 },
      "Bs 300,00",
      "Mayo 2026, Junio 2026"
    );
    expect(msg).toContain("Q∴H∴ M∴M∴ Ana");
    expect(msg).toContain("Bs 300,00");
    expect(msg).toContain("Mayo 2026, Junio 2026");
  });

  it("aprendiz recibe tratamiento simple", () => {
    const msg = construirMensajeObolo(
      "{{tratamiento}} {{nombre}}",
      { nombres: "Beto", grado: 1 },
      "Bs 0,00",
      ""
    );
    expect(msg).toBe("Q∴H∴ Beto");
  });

  it("renderiza una plantilla real de óbolo sin dejar marcadores", () => {
    const p = plantillaPorId("obolo_breve")!;
    const msg = construirMensajeObolo(
      p.cuerpo,
      { nombres: "Carlos", grado: 2 },
      "Bs 150,00",
      "Junio 2026"
    );
    expect(msg).not.toMatch(/\{\{.*\}\}/);
    expect(msg).toContain(FIRMA_TESORERIA);
  });
});

// ───────────────────────────── construirMensajeCitacion ─────────────────────────────

describe("construirMensajeCitacion", () => {
  it("incluye lugar y orden cuando se proveen, y anexa la marca", () => {
    const cuerpo = "{{tratamiento}} {{nombre}}, Tenida {{tipo}} el {{fecha}}{{lugar}}.\n{{orden}}";
    const msg = construirMensajeCitacion(
      cuerpo,
      { nombres: "Ana", grado: 3 },
      "Magna",
      "12 jun 2026, 20:00",
      "el Templo",
      "Lectura de plancha",
      "[tn_1]"
    );
    expect(msg).toContain("en el Templo");
    expect(msg).toContain("Orden del día: Lectura de plancha.");
    expect(msg).toContain("Magna");
    expect(msg.endsWith("[tn_1]")).toBe(true);
  });

  it("omite lugar y orden cuando son null", () => {
    const cuerpo = "Tenida {{tipo}} el {{fecha}}{{lugar}}.{{orden}}";
    const msg = construirMensajeCitacion(
      cuerpo,
      { nombres: "Ana", grado: 1 },
      "Ordinaria",
      "12 jun 2026",
      null,
      null,
      "[tn_2]"
    );
    expect(msg).not.toContain("en ");
    expect(msg).not.toContain("Orden del día");
    expect(msg).toContain("[tn_2]");
  });

  it("sin marca no anexa nada al final", () => {
    const msg = construirMensajeCitacion(
      "Tenida {{tipo}}",
      { nombres: "Ana", grado: 3 },
      "Magna",
      "hoy",
      null,
      null,
      ""
    );
    expect(msg).toBe("Tenida Magna");
  });

  it("renderiza una plantilla real de citación con firma de secretaría", () => {
    const p = plantillaPorId("citacion_formal")!;
    const msg = construirMensajeCitacion(
      p.cuerpo,
      { nombres: "Ana", grado: 3 },
      "Magna",
      "12 jun 2026, 20:00",
      "el Templo",
      "Iniciación",
      marcaTenida("tn_9")
    );
    expect(msg).not.toMatch(/\{\{.*\}\}/);
    expect(msg).toContain(FIRMA_SECRETARIA);
    expect(msg).toContain("[tn_9]");
  });
});

// ───────────────────────────── marca / miembrosYaCitados ─────────────────────────────

describe("marcaTenida y miembrosYaCitados", () => {
  it("marcaTenida envuelve el id en corchetes", () => {
    expect(marcaTenida("tn_1")).toBe("[tn_1]");
  });

  it("detecta miembros ya citados por la marca embebida", () => {
    const recs = [
      recordatorio({ id: "1", miembro_id: "m1", mensaje: "Cita... [tn_1]" }),
      recordatorio({ id: "2", miembro_id: "m2", mensaje: "Cita... [tn_2]" }),
      recordatorio({ id: "3", miembro_id: "m3", mensaje: "Sin marca" }),
    ];
    const set = miembrosYaCitados(recs, "tn_1");
    expect(set.has("m1")).toBe(true);
    expect(set.has("m2")).toBe(false);
    expect(set.has("m3")).toBe(false);
  });

  it("tolera mensaje null", () => {
    const recs = [recordatorio({ id: "1", miembro_id: "m1", mensaje: null as unknown as string })];
    expect(miembrosYaCitados(recs, "tn_1").size).toBe(0);
  });
});

// ───────────────────────────── ordenarRecordatorios ─────────────────────────────

describe("ordenarRecordatorios", () => {
  it("ordena accionables primero (error, pendiente) y luego por fecha", () => {
    const arr = [
      recordatorio({ id: "cancelado", estado: "cancelado", programado_para: "2026-06-01T00:00:00Z" }),
      recordatorio({ id: "enviado", estado: "enviado", programado_para: "2026-06-01T00:00:00Z" }),
      recordatorio({ id: "pend2", estado: "pendiente", programado_para: "2026-06-05T00:00:00Z" }),
      recordatorio({ id: "pend1", estado: "pendiente", programado_para: "2026-06-02T00:00:00Z" }),
      recordatorio({ id: "error", estado: "error", programado_para: "2026-06-09T00:00:00Z" }),
    ];
    const out = ordenarRecordatorios(arr);
    expect(out.map((r) => r.id)).toEqual([
      "error",
      "pend1",
      "pend2",
      "enviado",
      "cancelado",
    ]);
  });

  it("no muta el arreglo original", () => {
    const arr = [
      recordatorio({ id: "a", estado: "enviado" }),
      recordatorio({ id: "b", estado: "error" }),
    ];
    const out = ordenarRecordatorios(arr);
    expect(arr.map((r) => r.id)).toEqual(["a", "b"]);
    expect(out).not.toBe(arr);
  });

  it("trata fechas nulas como 0 (más antiguas)", () => {
    const arr = [
      recordatorio({ id: "con", estado: "pendiente", programado_para: "2026-06-02T00:00:00Z" }),
      recordatorio({ id: "sin", estado: "pendiente", programado_para: null }),
    ];
    expect(ordenarRecordatorios(arr).map((r) => r.id)).toEqual(["sin", "con"]);
  });
});

// ───────────────────────────── contarPorEstado ─────────────────────────────

describe("contarPorEstado", () => {
  it("cuenta cada estado, completando con cero", () => {
    const arr = [
      recordatorio({ id: "1", estado: "pendiente" }),
      recordatorio({ id: "2", estado: "pendiente" }),
      recordatorio({ id: "3", estado: "enviado" }),
    ];
    expect(contarPorEstado(arr)).toEqual({
      pendiente: 2,
      enviado: 1,
      error: 0,
      cancelado: 0,
    });
  });

  it("lista vacía es todo cero", () => {
    expect(contarPorEstado([])).toEqual({
      pendiente: 0,
      enviado: 0,
      error: 0,
      cancelado: 0,
    });
  });
});

// ───────────────────────────── historialEnviados ─────────────────────────────

describe("historialEnviados", () => {
  it("filtra solo enviados y ordena por enviado_at descendente", () => {
    const arr = [
      recordatorio({ id: "viejo", estado: "enviado", enviado_at: "2026-06-01T00:00:00Z" }),
      recordatorio({ id: "pend", estado: "pendiente", enviado_at: null }),
      recordatorio({ id: "nuevo", estado: "enviado", enviado_at: "2026-06-10T00:00:00Z" }),
    ];
    const out = historialEnviados(arr);
    expect(out.map((r) => r.id)).toEqual(["nuevo", "viejo"]);
  });

  it("sin enviados devuelve vacío", () => {
    expect(historialEnviados([recordatorio({ id: "1", estado: "error" })])).toEqual([]);
  });
});

// ───────────────────────────── filtrarPorTipo ─────────────────────────────

describe("filtrarPorTipo", () => {
  it("conserva solo el tipo pedido", () => {
    const arr = [
      recordatorio({ id: "1", tipo: "obolo" }),
      recordatorio({ id: "2", tipo: "citacion" }),
      recordatorio({ id: "3", tipo: "obolo" }),
    ];
    expect(filtrarPorTipo(arr, "obolo").map((r) => r.id)).toEqual(["1", "3"]);
    expect(filtrarPorTipo(arr, "citacion").map((r) => r.id)).toEqual(["2"]);
  });

  it("tipo inexistente devuelve vacío", () => {
    expect(filtrarPorTipo([recordatorio({ id: "1", tipo: "obolo" })], "otro")).toEqual([]);
  });
});

// ───────────────────────────── porcentajeEntrega ─────────────────────────────

describe("porcentajeEntrega", () => {
  it("enviados sobre no cancelados, redondeado", () => {
    const arr = [
      recordatorio({ id: "1", estado: "enviado" }),
      recordatorio({ id: "2", estado: "pendiente" }),
      recordatorio({ id: "3", estado: "error" }),
      recordatorio({ id: "4", estado: "cancelado" }), // excluido de la base
    ];
    // 1 enviado / 3 base = 33%
    expect(porcentajeEntrega(arr)).toBe(33);
  });

  it("todos enviados = 100%", () => {
    expect(
      porcentajeEntrega([
        recordatorio({ id: "1", estado: "enviado" }),
        recordatorio({ id: "2", estado: "enviado" }),
      ])
    ).toBe(100);
  });

  it("sin base (vacío o todos cancelados) = 0", () => {
    expect(porcentajeEntrega([])).toBe(0);
    expect(porcentajeEntrega([recordatorio({ id: "1", estado: "cancelado" })])).toBe(0);
  });
});

// ───────────────────────────── escaparCsv / historialCsv ─────────────────────────────

describe("escaparCsv", () => {
  it("entrecomilla cuando hay comas, comillas o saltos", () => {
    expect(escaparCsv("simple")).toBe("simple");
    expect(escaparCsv("a,b")).toBe('"a,b"');
    expect(escaparCsv('di"jo')).toBe('"di""jo"');
    expect(escaparCsv("una\ndos")).toBe('"una\ndos"');
  });

  it("null/undefined → vacío; número → string", () => {
    expect(escaparCsv(null)).toBe("");
    expect(escaparCsv(undefined)).toBe("");
    expect(escaparCsv(150)).toBe("150");
  });
});

describe("historialCsv", () => {
  const fila = (p: Partial<FilaHistorialCsv> = {}): FilaHistorialCsv => ({
    destinatario: "Ana Lima",
    tipo: "Óbolo",
    estado: "Enviado",
    programado: "1 jun 2026",
    enviado: "1 jun 2026, 20:00",
    mensaje: "Hola",
    ...p,
  });

  it("incluye encabezado y una fila por entrada, con CRLF", () => {
    const csv = historialCsv([fila(), fila({ destinatario: "Beto Mas" })]);
    const lineas = csv.split("\r\n");
    expect(lineas[0]).toBe("Destinatario,Tipo,Estado,Programado,Enviado,Mensaje");
    expect(lineas).toHaveLength(3);
    expect(lineas[1]).toContain("Ana Lima");
    expect(lineas[2]).toContain("Beto Mas");
  });

  it("aplana saltos de línea del mensaje a espacios", () => {
    const csv = historialCsv([fila({ mensaje: "linea1\nlinea2" })]);
    expect(csv).toContain("linea1 linea2");
    expect(csv).not.toContain("linea1\nlinea2");
  });

  it("lista vacía deja solo el encabezado", () => {
    expect(historialCsv([])).toBe("Destinatario,Tipo,Estado,Programado,Enviado,Mensaje");
  });
});

// ───────────────────────────── instanteAviso ─────────────────────────────

describe("instanteAviso", () => {
  it("resta 24 horas por defecto", () => {
    expect(instanteAviso("2026-06-12T20:00:00.000Z")).toBe("2026-06-11T20:00:00.000Z");
  });

  it("respeta horas personalizadas", () => {
    expect(instanteAviso("2026-06-12T20:00:00.000Z", 2)).toBe("2026-06-12T18:00:00.000Z");
    expect(instanteAviso("2026-06-12T20:00:00.000Z", 0)).toBe("2026-06-12T20:00:00.000Z");
  });

  it("fecha inválida devuelve null", () => {
    expect(instanteAviso("no-es-fecha")).toBeNull();
    expect(instanteAviso("")).toBeNull();
  });
});

// ───────────────────────── Integración corta ─────────────────────────

describe("flujo: mora → mensaje → historial CSV", () => {
  it("agrupa mora de un hermano y construye su recordatorio sin marcadores", () => {
    const m = miembro({ id: "m1", nombres: "Ana", apellidos: "Lima", grado: 3 });
    const grupos = agruparMoraPorHermano([
      obolo({ id: "o1", miembro_id: "m1", monto: 100, periodo: "2026-05" }),
      obolo({ id: "o2", miembro_id: "m1", monto: 50, periodo: "2026-06" }),
    ]);
    expect(grupos).toHaveLength(1);
    const g = grupos[0];
    const p = plantillaPorId(PLANTILLA_DEFECTO.obolo)!;
    const msg = construirMensajeObolo(
      p.cuerpo,
      { nombres: m.nombres, grado: m.grado },
      `Bs ${g.total},00`,
      g.periodos.join(", ")
    );
    expect(msg).toContain("Ana");
    expect(msg).toContain("Bs 150,00");
    expect(msg).not.toMatch(/\{\{.*\}\}/);
  });
});
