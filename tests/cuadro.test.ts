import { describe, it, expect } from "vitest";
import {
  ESTADOS_MIEMBRO,
  normalizarTexto,
  antiguedadAnios,
  antiguedadLabel,
  coincideBusqueda,
  filtrarMiembros,
  ordenarMiembros,
  procesarCuadro,
  resumenCuadro,
  porcentaje,
  siguienteDireccion,
  csvEscape,
  csvRow,
  CSV_HEADERS,
  generarCSV,
  nombreArchivoCSV,
  validarCoherenciaGrados,
  normalizarTelefono,
  mapaOficiosActivos,
} from "@/app/(app)/cuadro/logic";
import type { Miembro } from "@/lib/types";

// ───────────────────────── Helper de fábrica (determinista) ─────────────────────────

function miembro(p: Partial<Miembro> & { id: string; apellidos: string }): Miembro {
  return {
    logia_id: "L1",
    nombres: "Hermano",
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

// Fecha "ahora" fija para que la antigüedad sea determinista.
const AHORA = new Date("2026-06-07T00:00:00Z");

// ───────────────────────── ESTADOS_MIEMBRO ─────────────────────────

describe("ESTADOS_MIEMBRO", () => {
  it("contiene los seis estados del dominio en orden", () => {
    expect([...ESTADOS_MIEMBRO]).toEqual([
      "activo",
      "sueno",
      "plancha_quite",
      "irradiado",
      "honorario",
      "fallecido",
    ]);
  });
});

// ───────────────────────── normalizarTexto ─────────────────────────

describe("normalizarTexto", () => {
  it("quita tildes, baja a minúsculas y recorta espacios", () => {
    expect(normalizarTexto("  Áñdres GÓMEZ  ")).toBe("andres gomez");
  });
  it("texto sin tildes queda igual (en minúsculas)", () => {
    expect(normalizarTexto("Arce")).toBe("arce");
  });
  it("cadena vacía devuelve vacío", () => {
    expect(normalizarTexto("")).toBe("");
  });
});

// ───────────────────────── antiguedadAnios ─────────────────────────

describe("antiguedadAnios", () => {
  it("calcula años enteros desde la iniciación", () => {
    expect(antiguedadAnios("2016-06-07T00:00:00Z", AHORA)).toBe(9);
  });
  it("menos de un año devuelve 0", () => {
    expect(antiguedadAnios("2026-01-01T00:00:00Z", AHORA)).toBe(0);
  });
  it("null o undefined devuelven null", () => {
    expect(antiguedadAnios(null, AHORA)).toBeNull();
    expect(antiguedadAnios(undefined, AHORA)).toBeNull();
  });
  it("fecha inválida devuelve null", () => {
    expect(antiguedadAnios("no-es-fecha", AHORA)).toBeNull();
  });
  it("fecha futura se acota a 0 (nunca negativa)", () => {
    expect(antiguedadAnios("2030-01-01T00:00:00Z", AHORA)).toBe(0);
  });
});

// ───────────────────────── antiguedadLabel ─────────────────────────

describe("antiguedadLabel", () => {
  it("null → guion largo", () => {
    expect(antiguedadLabel(null, AHORA)).toBe("—");
  });
  it("menos de un año → 'menos de 1 año'", () => {
    expect(antiguedadLabel("2026-01-01T00:00:00Z", AHORA)).toBe("menos de 1 año");
  });
  it("singular usa 'año'", () => {
    expect(antiguedadLabel("2025-01-01T00:00:00Z", AHORA)).toBe("1 año");
  });
  it("plural usa 'años'", () => {
    expect(antiguedadLabel("2016-06-07T00:00:00Z", AHORA)).toBe("9 años");
  });
});

// ───────────────────────── coincideBusqueda ─────────────────────────

describe("coincideBusqueda", () => {
  const m = miembro({
    id: "1",
    nombres: "José",
    apellidos: "Gutiérrez",
    profesion: "Médico",
    matricula: "BO-12345",
  });
  it("sin término coincide siempre", () => {
    expect(coincideBusqueda(m, "")).toBe(true);
    expect(coincideBusqueda(m, null)).toBe(true);
    expect(coincideBusqueda(m, undefined)).toBe(true);
  });
  it("busca por nombre tolerante a tildes y mayúsculas", () => {
    expect(coincideBusqueda(m, "jose")).toBe(true);
    expect(coincideBusqueda(m, "GUTIERREZ")).toBe(true);
  });
  it("busca por nombre completo", () => {
    expect(coincideBusqueda(m, "jose gutierrez")).toBe(true);
  });
  it("busca por profesión y matrícula", () => {
    expect(coincideBusqueda(m, "medico")).toBe(true);
    expect(coincideBusqueda(m, "12345")).toBe(true);
  });
  it("término ausente no coincide", () => {
    expect(coincideBusqueda(m, "perez")).toBe(false);
  });
  it("campos null no rompen la búsqueda", () => {
    const sin = miembro({ id: "2", apellidos: "Solo", profesion: null, matricula: null });
    expect(coincideBusqueda(sin, "solo")).toBe(true);
    expect(coincideBusqueda(sin, "xyz")).toBe(false);
  });
});

// ───────────────────────── filtrarMiembros ─────────────────────────

describe("filtrarMiembros", () => {
  const ms = [
    miembro({ id: "1", apellidos: "Arce", nombres: "Juan", grado: 3, estado: "activo" }),
    miembro({ id: "2", apellidos: "Banzer", nombres: "Luis", grado: 2, estado: "sueno" }),
    miembro({ id: "3", apellidos: "Cossio", nombres: "Ana", grado: 1, estado: "activo" }),
  ];
  it("sin criterios devuelve todos", () => {
    expect(filtrarMiembros(ms, {}).map((m) => m.id)).toEqual(["1", "2", "3"]);
  });
  it("filtra por grado", () => {
    expect(filtrarMiembros(ms, { grado: 3 }).map((m) => m.id)).toEqual(["1"]);
  });
  it("filtra por estado", () => {
    expect(filtrarMiembros(ms, { estado: "activo" }).map((m) => m.id)).toEqual(["1", "3"]);
  });
  it("combina búsqueda + grado + estado", () => {
    expect(
      filtrarMiembros(ms, { q: "ana", grado: 1, estado: "activo" }).map((m) => m.id),
    ).toEqual(["3"]);
  });
  it("grado null o estado null no filtran", () => {
    expect(filtrarMiembros(ms, { grado: null, estado: null }).length).toBe(3);
  });
  it("no muta la entrada", () => {
    const copia = ms.map((m) => m.id);
    filtrarMiembros(ms, { grado: 1 });
    expect(ms.map((m) => m.id)).toEqual(copia);
  });
});

// ───────────────────────── ordenarMiembros ─────────────────────────

describe("ordenarMiembros", () => {
  const ms = [
    miembro({ id: "1", apellidos: "Zelaya", nombres: "Juan", grado: 1 }),
    miembro({ id: "2", apellidos: "Arce", nombres: "Ana", grado: 3 }),
    miembro({ id: "3", apellidos: "Banzer", nombres: "Luis", grado: 3 }),
  ];
  it("por grado desc (por defecto), desempata por apellido asc", () => {
    const out = ordenarMiembros(ms);
    expect(out.map((m) => m.id)).toEqual(["2", "3", "1"]);
  });
  it("por grado asc invierte los grados", () => {
    const out = ordenarMiembros(ms, "grado", "asc");
    expect(out.map((m) => m.grado)).toEqual([1, 3, 3]);
  });
  it("por nombre asc usa apellido", () => {
    const out = ordenarMiembros(ms, "nombre", "asc");
    expect(out.map((m) => m.apellidos)).toEqual(["Arce", "Banzer", "Zelaya"]);
  });
  it("por antigüedad asc: más nuevo primero, null al fondo en desc", () => {
    const conFechas = [
      miembro({ id: "viejo", apellidos: "Viejo", fecha_iniciacion: "2000-01-01" }),
      miembro({ id: "nuevo", apellidos: "Nuevo", fecha_iniciacion: "2024-01-01" }),
      miembro({ id: "sinf", apellidos: "SinFecha", fecha_iniciacion: null }),
    ];
    const asc = ordenarMiembros(conFechas, "antiguedad", "asc");
    // antigüedad: sinf=-1, nuevo<viejo → asc = sinf, nuevo, viejo
    expect(asc.map((m) => m.id)).toEqual(["sinf", "nuevo", "viejo"]);
  });
  it("por oficio: con cargo antes que sin cargo", () => {
    const oficios = new Map([
      ["2", "Orador"],
      ["3", "Tesorero"],
    ]);
    const out = ordenarMiembros(ms, "oficio", "asc", oficios);
    // id 1 no tiene oficio → al final
    expect(out[out.length - 1].id).toBe("1");
  });
  it("no muta la entrada", () => {
    const copia = ms.map((m) => m.id);
    ordenarMiembros(ms, "nombre", "asc");
    expect(ms.map((m) => m.id)).toEqual(copia);
  });
  it("lista vacía devuelve vacío", () => {
    expect(ordenarMiembros([])).toEqual([]);
  });
});

// ───────────────────────── procesarCuadro ─────────────────────────

describe("procesarCuadro", () => {
  const ms = [
    miembro({ id: "1", apellidos: "Arce", nombres: "Juan", grado: 3, estado: "activo" }),
    miembro({ id: "2", apellidos: "Banzer", nombres: "Luis", grado: 2, estado: "sueno" }),
    miembro({ id: "3", apellidos: "Cossio", nombres: "Ana", grado: 1, estado: "activo" }),
  ];
  it("filtra y ordena en un paso", () => {
    const out = procesarCuadro(ms, { estado: "activo", orden: "nombre", dir: "asc" });
    expect(out.map((m) => m.id)).toEqual(["1", "3"]);
  });
  it("usa grado desc por defecto cuando no se indica orden", () => {
    const out = procesarCuadro(ms, {});
    expect(out.map((m) => m.grado)).toEqual([3, 2, 1]);
  });
});

// ───────────────────────── resumenCuadro ─────────────────────────

describe("resumenCuadro", () => {
  it("cuenta totales y por grado/estado sobre la lista completa", () => {
    const ms = [
      miembro({ id: "1", apellidos: "A", grado: 3, estado: "activo" }),
      miembro({ id: "2", apellidos: "B", grado: 3, estado: "sueno" }),
      miembro({ id: "3", apellidos: "C", grado: 2, estado: "activo" }),
      miembro({ id: "4", apellidos: "D", grado: 1, estado: "activo" }),
    ];
    expect(resumenCuadro(ms)).toEqual({
      total: 4,
      activos: 3,
      maestros: 2,
      companeros: 1,
      aprendices: 1,
    });
  });
  it("lista vacía da todo en cero", () => {
    expect(resumenCuadro([])).toEqual({
      total: 0,
      activos: 0,
      maestros: 0,
      companeros: 0,
      aprendices: 0,
    });
  });
});

// ───────────────────────── porcentaje ─────────────────────────

describe("porcentaje", () => {
  it("redondea correctamente", () => {
    expect(porcentaje(1, 3)).toBe(33);
    expect(porcentaje(2, 3)).toBe(67);
    expect(porcentaje(1, 2)).toBe(50);
  });
  it("evita división por cero", () => {
    expect(porcentaje(5, 0)).toBe(0);
    expect(porcentaje(0, 0)).toBe(0);
  });
});

// ───────────────────────── siguienteDireccion ─────────────────────────

describe("siguienteDireccion", () => {
  it("columna nueva: grado y antigüedad arrancan en desc", () => {
    expect(siguienteDireccion("nombre", "asc", "grado")).toBe("desc");
    expect(siguienteDireccion("nombre", "asc", "antiguedad")).toBe("desc");
  });
  it("columna nueva: las demás arrancan en asc", () => {
    expect(siguienteDireccion("grado", "desc", "nombre")).toBe("asc");
    expect(siguienteDireccion(undefined, undefined, "estado")).toBe("asc");
  });
  it("misma columna alterna la dirección", () => {
    expect(siguienteDireccion("grado", "asc", "grado")).toBe("desc");
    expect(siguienteDireccion("grado", "desc", "grado")).toBe("asc");
  });
});

// ───────────────────────── csvEscape / csvRow ─────────────────────────

describe("csvEscape", () => {
  it("valores simples no se tocan", () => {
    expect(csvEscape("Arce")).toBe("Arce");
    expect(csvEscape(42)).toBe("42");
  });
  it("null/undefined → cadena vacía", () => {
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
  });
  it("entrecomilla cuando hay comas, comillas o saltos de línea", () => {
    expect(csvEscape("Arce, Juan")).toBe('"Arce, Juan"');
    expect(csvEscape('dice "hola"')).toBe('"dice ""hola"""');
    expect(csvEscape("linea1\nlinea2")).toBe('"linea1\nlinea2"');
  });
});

describe("csvRow", () => {
  it("une campos por coma, escapando cada uno", () => {
    expect(csvRow(["Arce", "Juan, Carlos", 3])).toBe('Arce,"Juan, Carlos",3');
  });
});

// ───────────────────────── generarCSV ─────────────────────────

describe("generarCSV", () => {
  it("antepone BOM, incluye cabecera y una fila por miembro", () => {
    const ms = [
      miembro({
        id: "1",
        apellidos: "Arce",
        nombres: "Juan",
        grado: 3,
        estado: "activo",
        fecha_iniciacion: "2016-06-07T00:00:00Z",
        ci: "1234567",
        matricula: "BO-1",
        telefono: "+59170000000",
        email: "juan@logia.bo",
        profesion: "Médico",
      }),
    ];
    const oficios = new Map([["1", "Venerable Maestro"]]);
    const csv = generarCSV(ms, oficios, AHORA);

    // BOM al inicio
    expect(csv.charCodeAt(0)).toBe(0xfeff);

    const lineas = csv.slice(1).split("\r\n");
    expect(lineas[0]).toBe([...CSV_HEADERS].join(","));
    expect(lineas).toHaveLength(2);
    // Fila: grado→"Maestro", estado→"Activo", oficio, antigüedad=9
    expect(lineas[1]).toContain("Maestro");
    expect(lineas[1]).toContain("Activo");
    expect(lineas[1]).toContain("Venerable Maestro");
    expect(lineas[1]).toContain("9");
    expect(lineas[1]).toContain("juan@logia.bo");
  });
  it("lista vacía: solo BOM + cabecera", () => {
    const csv = generarCSV([], undefined, AHORA);
    expect(csv.slice(1)).toBe([...CSV_HEADERS].join(","));
  });
  it("campos null salen como vacío y sin oficio queda vacío", () => {
    const ms = [miembro({ id: "1", apellidos: "Solo", nombres: "Uno" })];
    const csv = generarCSV(ms, undefined, AHORA);
    const fila = csv.slice(1).split("\r\n")[1];
    // Apellidos,Nombres,Grado,Estado,Oficio(vacío),Antigüedad(vacío),...
    expect(fila.startsWith("Solo,Uno,Aprendiz,Activo,,,")).toBe(true);
  });
});

// ───────────────────────── nombreArchivoCSV ─────────────────────────

describe("nombreArchivoCSV", () => {
  it("incluye la fecha ISO corta", () => {
    expect(nombreArchivoCSV(AHORA)).toBe("cuadro-logico-2026-06-07.csv");
  });
});

// ───────────────────────── validarCoherenciaGrados ─────────────────────────

describe("validarCoherenciaGrados", () => {
  it("fechas en orden cronológico son válidas", () => {
    expect(
      validarCoherenciaGrados({
        grado: 3,
        fecha_iniciacion: "2010-01-01",
        fecha_companero: "2012-01-01",
        fecha_maestro: "2014-01-01",
      }),
    ).toEqual({ ok: true });
  });
  it("sin fechas es válido", () => {
    expect(validarCoherenciaGrados({ grado: 1 })).toEqual({ ok: true });
  });
  it("fecha con formato inválido falla", () => {
    const r = validarCoherenciaGrados({ grado: 1, fecha_iniciacion: "no-fecha" });
    expect(r.ok).toBe(false);
    expect(r.error).toContain("inválido");
  });
  it("compañero anterior a iniciación falla", () => {
    const r = validarCoherenciaGrados({
      grado: 2,
      fecha_iniciacion: "2012-01-01",
      fecha_companero: "2010-01-01",
    });
    expect(r.ok).toBe(false);
    expect(r.error).toContain("Compañero");
  });
  it("maestro anterior a compañero falla", () => {
    const r = validarCoherenciaGrados({
      grado: 3,
      fecha_companero: "2014-01-01",
      fecha_maestro: "2012-01-01",
    });
    expect(r.ok).toBe(false);
    expect(r.error).toContain("Maestro");
  });
  it("maestro anterior a iniciación falla", () => {
    const r = validarCoherenciaGrados({
      grado: 3,
      fecha_iniciacion: "2014-01-01",
      fecha_maestro: "2012-01-01",
    });
    expect(r.ok).toBe(false);
  });
});

// ───────────────────────── normalizarTelefono ─────────────────────────

describe("normalizarTelefono", () => {
  it("conserva el + inicial y deja solo dígitos", () => {
    expect(normalizarTelefono("+591 7000-0000")).toBe("+59170000000");
  });
  it("sin + deja solo dígitos", () => {
    expect(normalizarTelefono("7000 0000")).toBe("70000000");
  });
  it("vacío, null o sin dígitos devuelven null", () => {
    expect(normalizarTelefono("")).toBeNull();
    expect(normalizarTelefono(null)).toBeNull();
    expect(normalizarTelefono(undefined)).toBeNull();
    expect(normalizarTelefono("   ")).toBeNull();
    expect(normalizarTelefono("abc")).toBeNull();
  });
});

// ───────────────────────── mapaOficiosActivos ─────────────────────────

describe("mapaOficiosActivos", () => {
  it("mapea solo oficios activos id→cargo", () => {
    const map = mapaOficiosActivos([
      { miembro_id: "m1", cargo: "Venerable Maestro", activo: true },
      { miembro_id: "m2", cargo: "Orador", activo: false },
      { miembro_id: "m3", cargo: "Tesorero", activo: true },
    ]);
    expect(map.get("m1")).toBe("Venerable Maestro");
    expect(map.has("m2")).toBe(false);
    expect(map.get("m3")).toBe("Tesorero");
    expect(map.size).toBe(2);
  });
  it("lista vacía devuelve mapa vacío", () => {
    expect(mapaOficiosActivos([]).size).toBe(0);
  });
});
