import { describe, it, expect } from "vitest";
import {
  TIPO_CERTIFICADO_NOMBRE,
  gradoNombreSeguro,
  gradoAbrevSeguro,
  nombreCompletoMiembro,
  PREFIJO_TIPO,
  generarCodigoUnico,
  normalizarCodigo,
  rutaVerificacion,
  urlVerificacion,
  contarPorTipo,
  porcentaje,
  calcularEstadisticasCertificados,
  ordenarCertificadosPorEmision,
  miembrosElegibles,
  tenidasOrdenadas,
  normalizarBusqueda,
  buscarCertificados,
  escaparCsv,
  certificadosACsv,
  plantillaDiplomaPorTipo,
  TIPO_CERTIFICADO_SUBTITULO,
  fechaLargaCertificado,
  construirContenidoDiploma,
} from "@/app/(app)/certificados/logic";
import type {
  Certificado,
  Miembro,
  Tenida,
  TipoCertificado,
} from "@/lib/types";

// ───────────────────────── Fábricas deterministas ─────────────────────────

function cert(
  p: Partial<Certificado> & { id: string; tipo: TipoCertificado }
): Certificado {
  return {
    id: p.id,
    logia_id: "log_1",
    miembro_id: p.miembro_id ?? "m_1",
    tipo: p.tipo,
    tenida_id: p.tenida_id ?? null,
    titulo: p.titulo ?? "Diploma",
    descripcion: p.descripcion ?? null,
    pdf_url: p.pdf_url ?? null,
    codigo: p.codigo ?? `LO7-PRE-${p.id}`,
    emitido: p.emitido ?? "2026-01-01",
    created_at: p.created_at ?? "2026-01-01T00:00:00.000Z",
  };
}

function miembro(p: Partial<Miembro> & { id: string }): Miembro {
  return {
    id: p.id,
    logia_id: "log_1",
    nombres: p.nombres ?? "Juan",
    apellidos: p.apellidos ?? "Pérez",
    ci: null,
    fecha_nacimiento: null,
    email: null,
    telefono: null,
    direccion: null,
    profesion: null,
    foto_url: null,
    grado: p.grado ?? 1,
    estado: p.estado ?? "activo",
    fecha_iniciacion: null,
    fecha_companero: null,
    fecha_maestro: null,
    matricula: null,
    notas: null,
    created_at: "2025-01-01T00:00:00.000Z",
  };
}

function tenida(p: Partial<Tenida> & { id: string; fecha: string }): Tenida {
  return {
    id: p.id,
    logia_id: "log_1",
    fecha: p.fecha,
    tipo: p.tipo ?? "ordinaria",
    grado: p.grado ?? 1,
    lugar: null,
    orden_del_dia: null,
    estado: p.estado ?? "realizada",
    created_at: "2025-01-01T00:00:00.000Z",
  };
}

// ───────────────────────────── Etiquetas seguras ──────────────────────────

describe("etiquetas seguras", () => {
  it("nombre de tipo de certificado", () => {
    expect(TIPO_CERTIFICADO_NOMBRE.presencia).toBe("Presencia");
    expect(TIPO_CERTIFICADO_NOMBRE.grado).toBe("Grado");
    expect(TIPO_CERTIFICADO_NOMBRE.aniversario).toBe("Aniversario");
  });

  it("gradoNombreSeguro conocido y fuera de mapa", () => {
    expect(gradoNombreSeguro(1)).toBe("Aprendiz");
    expect(gradoNombreSeguro(3)).toBe("Maestro");
    expect(gradoNombreSeguro(18)).toBe("Soberano Príncipe Rosacruz");
    expect(gradoNombreSeguro(99)).toBe("99°");
  });

  it("gradoAbrevSeguro conocido y fuera de mapa", () => {
    expect(gradoAbrevSeguro(3)).toBe("M∴M∴");
    expect(gradoAbrevSeguro(30)).toBe("XXX°");
    expect(gradoAbrevSeguro(99)).toBe("99°");
  });

  it("nombreCompletoMiembro recorta espacios", () => {
    expect(nombreCompletoMiembro({ nombres: "Juan", apellidos: "Pérez" })).toBe(
      "Juan Pérez"
    );
    expect(nombreCompletoMiembro({ nombres: "Solo", apellidos: "" })).toBe(
      "Solo"
    );
  });
});

// ───────────────────────────── Códigos ────────────────────────────────────

describe("generarCodigoUnico", () => {
  it("primer código de cada tipo arranca en 0001 con su prefijo", () => {
    expect(generarCodigoUnico("presencia", [])).toBe("LO7-PRE-0001");
    expect(generarCodigoUnico("grado", [])).toBe("LO7-GRA-0001");
    expect(generarCodigoUnico("aniversario", [])).toBe("LO7-ANI-0001");
  });

  it("cuenta los del mismo tipo y continúa la numeración", () => {
    const usados = ["LO7-PRE-0001", "LO7-PRE-0002", "LO7-GRA-0001"];
    expect(generarCodigoUnico("presencia", usados)).toBe("LO7-PRE-0003");
    // otro tipo no se ve afectado por los de presencia
    expect(generarCodigoUnico("grado", usados)).toBe("LO7-GRA-0002");
  });

  it("evita colisión aunque el siguiente correlativo ya exista (hueco)", () => {
    // hay 1 de presencia → propondría 0002, pero 0002 ya existe → salta a 0003
    const usados = ["LO7-PRE-0001", "LO7-PRE-0002"];
    expect(generarCodigoUnico("presencia", usados)).toBe("LO7-PRE-0003");
  });

  it("acepta cualquier iterable (Set) y nunca devuelve un código usado", () => {
    const set = new Set(["LO7-ANI-0001"]);
    const nuevo = generarCodigoUnico("aniversario", set);
    expect(set.has(nuevo)).toBe(false);
    expect(nuevo.startsWith(`LO7-${PREFIJO_TIPO.aniversario}-`)).toBe(true);
  });
});

describe("normalizarCodigo", () => {
  it("trim + mayúsculas", () => {
    expect(normalizarCodigo("  lo7-pre-0001 ")).toBe("LO7-PRE-0001");
  });
});

// ───────────────────────────── URLs verificación ──────────────────────────

describe("rutas y urls de verificación", () => {
  it("ruta relativa codifica el código", () => {
    expect(rutaVerificacion("LO7-PRE-0001")).toBe("/verificar/LO7-PRE-0001");
  });

  it("urlVerificacion sin baseUrl devuelve ruta relativa", () => {
    expect(urlVerificacion("LO7-PRE-0001")).toBe("/verificar/LO7-PRE-0001");
    expect(urlVerificacion("LO7-PRE-0001", null)).toBe("/verificar/LO7-PRE-0001");
  });

  it("urlVerificacion con baseUrl arma absoluta y normaliza barra final", () => {
    expect(urlVerificacion("LO7-PRE-0001", "https://taller.bo")).toBe(
      "https://taller.bo/verificar/LO7-PRE-0001"
    );
    expect(urlVerificacion("LO7-PRE-0001", "https://taller.bo/")).toBe(
      "https://taller.bo/verificar/LO7-PRE-0001"
    );
  });
});

// ───────────────────────────── Estadística ────────────────────────────────

describe("conteo y porcentajes", () => {
  const lista = [
    cert({ id: "1", tipo: "presencia" }),
    cert({ id: "2", tipo: "presencia" }),
    cert({ id: "3", tipo: "grado" }),
    cert({ id: "4", tipo: "aniversario" }),
  ];

  it("contarPorTipo", () => {
    expect(contarPorTipo(lista, "presencia")).toBe(2);
    expect(contarPorTipo(lista, "grado")).toBe(1);
    expect(contarPorTipo([], "presencia")).toBe(0);
  });

  it("porcentaje redondea y evita división por cero", () => {
    expect(porcentaje(1, 4)).toBe(25);
    expect(porcentaje(1, 3)).toBe(33);
    expect(porcentaje(5, 0)).toBe(0);
  });

  it("calcularEstadisticasCertificados", () => {
    const e = calcularEstadisticasCertificados(lista);
    expect(e.total).toBe(4);
    expect(e.presencia).toBe(2);
    expect(e.grado).toBe(1);
    expect(e.aniversario).toBe(1);
    expect(e.porcentajePresencia).toBe(50);
    expect(e.porcentajeGrado).toBe(25);
    expect(e.porcentajeAniversario).toBe(25);
  });

  it("estadísticas con lista vacía", () => {
    const e = calcularEstadisticasCertificados([]);
    expect(e).toEqual({
      total: 0,
      presencia: 0,
      grado: 0,
      aniversario: 0,
      porcentajePresencia: 0,
      porcentajeGrado: 0,
      porcentajeAniversario: 0,
    });
  });
});

// ───────────────────────────── Orden / filtros ────────────────────────────

describe("ordenarCertificadosPorEmision", () => {
  it("desc por fecha y no muta la entrada", () => {
    const entrada = [
      cert({ id: "1", tipo: "presencia", emitido: "2026-01-01" }),
      cert({ id: "2", tipo: "presencia", emitido: "2026-03-01" }),
      cert({ id: "3", tipo: "presencia", emitido: "2026-02-01" }),
    ];
    const out = ordenarCertificadosPorEmision(entrada);
    expect(out.map((c) => c.id)).toEqual(["2", "3", "1"]);
    // inmutabilidad
    expect(entrada.map((c) => c.id)).toEqual(["1", "2", "3"]);
  });

  it("lista vacía → vacía", () => {
    expect(ordenarCertificadosPorEmision([])).toEqual([]);
  });
});

describe("miembrosElegibles", () => {
  it("excluye fallecidos e irradiados y ordena alfabético", () => {
    const ms = [
      miembro({ id: "1", nombres: "Zacarías", apellidos: "Ávila" }),
      miembro({ id: "2", nombres: "Andrés", apellidos: "Bravo" }),
      miembro({ id: "3", nombres: "Muerto", apellidos: "X", estado: "fallecido" }),
      miembro({ id: "4", nombres: "Expulsado", apellidos: "Y", estado: "irradiado" }),
      miembro({ id: "5", nombres: "Carlos", apellidos: "Soñador", estado: "sueno" }),
    ];
    const out = miembrosElegibles(ms);
    expect(out.map((m) => m.id)).toEqual(["2", "5", "1"]);
  });

  it("no muta la entrada y soporta lista vacía", () => {
    const ms = [
      miembro({ id: "b", nombres: "B", apellidos: "B" }),
      miembro({ id: "a", nombres: "A", apellidos: "A" }),
    ];
    miembrosElegibles(ms);
    expect(ms.map((m) => m.id)).toEqual(["b", "a"]);
    expect(miembrosElegibles([])).toEqual([]);
  });
});

describe("tenidasOrdenadas", () => {
  it("desc por fecha, sin mutar", () => {
    const ts = [
      tenida({ id: "1", fecha: "2026-01-10" }),
      tenida({ id: "2", fecha: "2026-05-10" }),
      tenida({ id: "3", fecha: "2026-03-10" }),
    ];
    expect(tenidasOrdenadas(ts).map((t) => t.id)).toEqual(["2", "3", "1"]);
    expect(ts.map((t) => t.id)).toEqual(["1", "2", "3"]);
  });
});

// ───────────────────────────── Búsqueda ───────────────────────────────────

describe("normalizarBusqueda", () => {
  it("minúsculas, sin diacríticos y trim", () => {
    // NFD descompone también la ñ → la virgulilla cae como diacrítico (n).
    expect(normalizarBusqueda("  ÁÉÍÓÚ Ñá  ")).toBe("aeiou na");
  });

  it("quita diacríticos", () => {
    expect(normalizarBusqueda("Presunción")).toBe("presuncion");
  });
});

describe("buscarCertificados", () => {
  const ms = new Map<string, Miembro>([
    ["m_1", miembro({ id: "m_1", nombres: "Juan", apellidos: "Pérez" })],
    ["m_2", miembro({ id: "m_2", nombres: "María", apellidos: "Gómez" })],
  ]);
  const lista = [
    cert({ id: "1", tipo: "presencia", codigo: "LO7-PRE-0001", titulo: "Asistencia 2026", miembro_id: "m_1" }),
    cert({ id: "2", tipo: "grado", codigo: "LO7-GRA-0001", titulo: "Elevación", miembro_id: "m_2", descripcion: "Maestría" }),
  ];

  it("término vacío devuelve copia de la lista completa", () => {
    const out = buscarCertificados(lista, "   ");
    expect(out.map((c) => c.id)).toEqual(["1", "2"]);
    expect(out).not.toBe(lista);
  });

  it("coincide por código", () => {
    expect(buscarCertificados(lista, "gra-0001").map((c) => c.id)).toEqual(["2"]);
  });

  it("coincide por título insensible a tildes/mayúsculas", () => {
    expect(buscarCertificados(lista, "elevacion").map((c) => c.id)).toEqual(["2"]);
  });

  it("coincide por nombre del hermano vía mapa", () => {
    expect(buscarCertificados(lista, "perez", ms).map((c) => c.id)).toEqual(["1"]);
    expect(buscarCertificados(lista, "maría", ms).map((c) => c.id)).toEqual(["2"]);
  });

  it("coincide por etiqueta de tipo", () => {
    expect(buscarCertificados(lista, "Aniversario", ms)).toEqual([]);
    expect(buscarCertificados(lista, "Grado", ms).map((c) => c.id)).toEqual(["2"]);
  });

  it("sin coincidencias devuelve vacío", () => {
    expect(buscarCertificados(lista, "zzz", ms)).toEqual([]);
  });
});

// ───────────────────────────── CSV ────────────────────────────────────────

describe("escaparCsv", () => {
  it("deja sin tocar lo simple", () => {
    expect(escaparCsv("Juan")).toBe("Juan");
  });
  it("entrecomilla y duplica comillas cuando hay coma/comilla/salto", () => {
    expect(escaparCsv("Pérez, Juan")).toBe('"Pérez, Juan"');
    expect(escaparCsv('di "hola"')).toBe('"di ""hola"""');
    expect(escaparCsv("línea1\nlínea2")).toBe('"línea1\nlínea2"');
  });
});

describe("certificadosACsv", () => {
  const ms = new Map<string, Miembro>([
    ["m_1", miembro({ id: "m_1", nombres: "Juan", apellidos: "Pérez" })],
  ]);

  it("cabecera fija + filas separadas por CRLF", () => {
    const csv = certificadosACsv(
      [cert({ id: "1", tipo: "presencia", codigo: "LO7-PRE-0001", titulo: "Asistencia", miembro_id: "m_1", emitido: "2026-01-01" })],
      ms
    );
    const lineas = csv.split("\r\n");
    expect(lineas[0]).toBe("Código,Hermano,Tipo,Título,Emitido");
    expect(lineas[1]).toBe("LO7-PRE-0001,Juan Pérez,Presencia,Asistencia,2026-01-01");
  });

  it("hermano desconocido queda vacío y se respeta el orden recibido", () => {
    const csv = certificadosACsv(
      [
        cert({ id: "2", tipo: "grado", codigo: "LO7-GRA-0001", titulo: "T", miembro_id: "fantasma", emitido: "2026-02-02" }),
      ],
      ms
    );
    expect(csv.split("\r\n")[1]).toBe("LO7-GRA-0001,,Grado,T,2026-02-02");
  });

  it("solo cabecera cuando no hay certificados", () => {
    expect(certificadosACsv([])).toBe("Código,Hermano,Tipo,Título,Emitido");
  });
});

// ───────────────────────────── Plantillas diploma ─────────────────────────

describe("plantillaDiplomaPorTipo", () => {
  it("difiere por tipo", () => {
    const pre = plantillaDiplomaPorTipo("presencia");
    const gra = plantillaDiplomaPorTipo("grado");
    const ani = plantillaDiplomaPorTipo("aniversario");
    expect(pre.subtitulo).toBe(TIPO_CERTIFICADO_SUBTITULO.presencia);
    expect(pre.subtitulo).not.toBe(gra.subtitulo);
    expect(gra.subtitulo).not.toBe(ani.subtitulo);
    expect(pre.tipo).toBe("presencia");
    expect(pre.leyenda.length).toBeGreaterThan(0);
    expect(pre.encabezadoCuerpo.length).toBeGreaterThan(0);
  });
});

describe("fechaLargaCertificado", () => {
  it("fecha válida en formato largo es-BO", () => {
    expect(fechaLargaCertificado("2026-06-07")).toContain("2026");
    expect(fechaLargaCertificado("2026-06-07")).toContain("junio");
  });
  it("nula o inválida devuelve guión", () => {
    expect(fechaLargaCertificado(null)).toBe("—");
    expect(fechaLargaCertificado("no-es-fecha")).toBe("—");
  });
});

describe("construirContenidoDiploma", () => {
  it("usa datos provistos: nombre, grado, plantilla y verificación absoluta", () => {
    const c = cert({
      id: "1",
      tipo: "grado",
      codigo: "LO7-GRA-0007",
      titulo: "Elevación a Maestro",
      emitido: "2026-06-07",
    });
    const out = construirContenidoDiploma({
      certificado: c,
      miembro: { nombres: "Juan", apellidos: "Pérez", grado: 3 },
      logiaNombre: "Luz del Oriente",
      logiaNumero: 7,
      oriente: "Santa Cruz de la Sierra",
      potencia: "Gran Logia de Bolivia",
      lema: "Ciencia, Justicia, Trabajo",
      baseUrl: "https://taller.bo",
    });
    expect(out.nombre).toBe("Juan Pérez");
    expect(out.gradoTexto).toBe("M∴M∴ · Maestro");
    expect(out.titulo).toBe("Elevación a Maestro");
    expect(out.subtitulo).toBe(TIPO_CERTIFICADO_SUBTITULO.grado);
    expect(out.codigo).toBe("LO7-GRA-0007");
    expect(out.urlVerificacion).toBe("https://taller.bo/verificar/LO7-GRA-0007");
    expect(out.rutaVerificacion).toBe("/verificar/LO7-GRA-0007");
    expect(out.leyendaCompleta).toContain("Luz del Oriente N° 7");
    expect(out.orienteTexto).toContain("Santa Cruz de la Sierra");
  });

  it("aplica defaults cuando faltan datos y sin miembro", () => {
    const c = cert({ id: "2", tipo: "presencia", codigo: "LO7-PRE-0001", emitido: "2026-01-01" });
    const out = construirContenidoDiploma({ certificado: c });
    expect(out.nombre).toBe("Hermano del Taller");
    expect(out.gradoTexto).toBeNull();
    expect(out.encabezadoLogia).toBe("Resp∴ Log∴ Luz del Oriente N° 7");
    expect(out.potencia).toBe("Gran Logia de Bolivia");
    expect(out.lema).toBe("Ciencia, Justicia, Trabajo");
    // sin baseUrl la verificación es relativa
    expect(out.urlVerificacion).toBe("/verificar/LO7-PRE-0001");
  });

  it("descripción: usa la del certificado; si no, deriva de la tenida; si no, null", () => {
    const base = cert({ id: "3", tipo: "aniversario", codigo: "LO7-ANI-0001" });
    expect(
      construirContenidoDiploma({ certificado: { ...base, descripcion: "Texto propio" } }).descripcion
    ).toBe("Texto propio");
    expect(
      construirContenidoDiploma({ certificado: { ...base, descripcion: null }, tenidaFecha: "2026-06-07" }).descripcion
    ).toContain("tenida del");
    expect(
      construirContenidoDiploma({ certificado: { ...base, descripcion: null } }).descripcion
    ).toBeNull();
  });
});
