import { describe, it, expect } from "vitest";
import {
  ROLES,
  PERIODICIDADES,
  PERIODICIDAD_LABEL,
  COLOR_POR_DEFECTO,
  MONTO_CAPITACION_POR_DEFECTO,
  FACTOR_PERIODICIDAD,
  CARGO_A_ROL,
  ordenarMiembros,
  rolesPorMiembro,
  rolDeMiembro,
  conteoPorRol,
  moda,
  montoCapitacionPorDefecto,
  montoSegunPeriodicidad,
  recaudacionAnualEstimada,
  esColorHexValido,
  colorEfectivo,
  luminancia,
  textoSobre,
  nombreLogiaCompleto,
  inicialesLogia,
  validarLogia,
  validarCapitacion,
  validarAsignacionRol,
  validarInvitacion,
  EMAIL_REGEX,
} from "@/app/(app)/config/logic";
import type { Miembro, Obolo, Rol } from "@/lib/types";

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
    created_at: "2020-01-01",
    ...p,
  };
}

function obolo(p: Partial<Obolo> & { monto: number }): Pick<Obolo, "monto" | "concepto"> {
  return { concepto: "Capitación", ...p };
}

// ───────────────────────── Constantes ─────────────────────────

describe("constantes", () => {
  it("ROLES contiene los siete roles del dominio", () => {
    expect(ROLES).toContain("admin");
    expect(ROLES).toContain("venerable");
    expect(ROLES).toContain("hermano");
    expect(ROLES.length).toBe(7);
  });

  it("PERIODICIDADES y su label coinciden", () => {
    expect(PERIODICIDADES).toEqual(["mensual", "trimestral", "semestral", "anual"]);
    for (const p of PERIODICIDADES) {
      expect(typeof PERIODICIDAD_LABEL[p]).toBe("string");
    }
  });

  it("factores de periodicidad respecto a la mensual", () => {
    expect(FACTOR_PERIODICIDAD.mensual).toBe(1);
    expect(FACTOR_PERIODICIDAD.trimestral).toBe(3);
    expect(FACTOR_PERIODICIDAD.semestral).toBe(6);
    expect(FACTOR_PERIODICIDAD.anual).toBe(12);
  });

  it("COLOR_POR_DEFECTO es hex válido y monto por defecto positivo", () => {
    expect(esColorHexValido(COLOR_POR_DEFECTO)).toBe(true);
    expect(MONTO_CAPITACION_POR_DEFECTO).toBeGreaterThan(0);
  });

  it("CARGO_A_ROL mapea cargos del cuadro a roles", () => {
    expect(CARGO_A_ROL["Venerable Maestro"]).toBe("venerable");
    expect(CARGO_A_ROL["Tesorero"]).toBe("tesorero");
  });
});

// ───────────────────────── Ordenamiento ─────────────────────────

describe("ordenarMiembros", () => {
  it("ordena por grado descendente y apellido ascendente a igual grado", () => {
    const ms = [
      miembro({ id: "1", grado: 1, apellidos: "Zúñiga" }),
      miembro({ id: "2", grado: 3, apellidos: "Borda" }),
      miembro({ id: "3", grado: 3, apellidos: "Acosta" }),
    ];
    const r = ordenarMiembros(ms);
    expect(r.map((m) => m.id)).toEqual(["3", "2", "1"]);
  });

  it("no muta el arreglo original", () => {
    const ms = [miembro({ id: "1", grado: 1 }), miembro({ id: "2", grado: 3 })];
    const copia = [...ms];
    ordenarMiembros(ms);
    expect(ms.map((m) => m.id)).toEqual(copia.map((m) => m.id));
  });

  it("arreglo vacío devuelve vacío", () => {
    expect(ordenarMiembros([])).toEqual([]);
  });
});

// ───────────────────────── Roles ─────────────────────────

describe("rolesPorMiembro / rolDeMiembro / conteoPorRol", () => {
  it("deriva rol del oficio activo y respeta el perfil con prioridad", () => {
    const oficios = [
      { miembro_id: "m1", cargo: "Tesorero", activo: true },
      { miembro_id: "m2", cargo: "Secretario", activo: false },
      { miembro_id: "m3", cargo: "Orador", activo: true },
    ];
    const roles = rolesPorMiembro(oficios, { miembro_id: "m3", rol: "venerable" });
    expect(roles["m1"]).toBe("tesorero");
    expect(roles["m2"]).toBeUndefined(); // inactivo
    expect(roles["m3"]).toBe("venerable"); // perfil pisa la heurística
  });

  it("perfil sin miembro_id no altera el mapa", () => {
    const roles = rolesPorMiembro([], { miembro_id: null, rol: "admin" });
    expect(roles).toEqual({});
  });

  it("rolDeMiembro cae a 'hermano' si no hay rol", () => {
    expect(rolDeMiembro({}, "x")).toBe("hermano");
    expect(rolDeMiembro({ x: "tesorero" }, "x")).toBe("tesorero");
  });

  it("conteoPorRol incluye los 'hermano' implícitos y todos los roles base", () => {
    const ms = [
      miembro({ id: "m1" }),
      miembro({ id: "m2" }),
      miembro({ id: "m3" }),
    ];
    const roles: Record<string, Rol> = { m1: "tesorero" };
    const conteo = conteoPorRol(ms, roles);
    expect(conteo.tesorero).toBe(1);
    expect(conteo.hermano).toBe(2);
    expect(conteo.venerable).toBe(0);
    // todos los roles presentes como clave
    for (const r of ROLES) expect(conteo[r]).toBeGreaterThanOrEqual(0);
  });
});

// ───────────────────────── Moda / capitación ─────────────────────────

describe("moda", () => {
  it("lista vacía devuelve null", () => {
    expect(moda([])).toBeNull();
  });
  it("devuelve el valor más frecuente", () => {
    expect(moda([150, 150, 200])).toBe(150);
  });
  it("ante empate devuelve el primero que alcanza el conteo máximo", () => {
    // 200 y 150 terminan empatados en 2; 150 es el primero en LLEGAR a 2.
    expect(moda([200, 150, 150, 200])).toBe(150);
  });
});

describe("montoCapitacionPorDefecto", () => {
  it("usa la moda de los óbolos de capitación", () => {
    const obolos = [
      obolo({ monto: 150, concepto: "Capitación mensual" }),
      obolo({ monto: 150, concepto: "capitacion" }),
      obolo({ monto: 999, concepto: "Tronco" }),
    ];
    expect(montoCapitacionPorDefecto(obolos)).toBe(150);
  });

  it("sin capitaciones cae a la moda de todos los montos", () => {
    const obolos = [
      obolo({ monto: 80, concepto: "Ágape" }),
      obolo({ monto: 80, concepto: "Tronco" }),
    ];
    expect(montoCapitacionPorDefecto(obolos)).toBe(80);
  });

  it("lista vacía cae al fallback", () => {
    expect(montoCapitacionPorDefecto([])).toBe(MONTO_CAPITACION_POR_DEFECTO);
    expect(montoCapitacionPorDefecto([], 250)).toBe(250);
  });
});

describe("montoSegunPeriodicidad", () => {
  it("proyecta mensual a cada periodicidad", () => {
    expect(montoSegunPeriodicidad(100, "mensual")).toBe(100);
    expect(montoSegunPeriodicidad(100, "trimestral")).toBe(300);
    expect(montoSegunPeriodicidad(100, "anual")).toBe(1200);
  });
  it("redondea a dos decimales", () => {
    expect(montoSegunPeriodicidad(33.333, "trimestral")).toBe(100);
  });
});

describe("recaudacionAnualEstimada", () => {
  it("solo cuenta hermanos activos", () => {
    const ms = [
      miembro({ id: "1", estado: "activo" }),
      miembro({ id: "2", estado: "activo" }),
      miembro({ id: "3", estado: "sueno" }),
      miembro({ id: "4", estado: "fallecido" }),
    ];
    // 150 * 12 * 2 = 3600
    expect(recaudacionAnualEstimada(150, ms)).toBe(3600);
  });
  it("sin activos devuelve 0", () => {
    expect(recaudacionAnualEstimada(150, [miembro({ id: "1", estado: "sueno" })])).toBe(0);
  });
});

// ───────────────────────── Branding / color ─────────────────────────

describe("esColorHexValido", () => {
  it("acepta #RRGGBB y rechaza otros formatos", () => {
    expect(esColorHexValido("#0b1437")).toBe(true);
    expect(esColorHexValido("  #ABCDEF  ")).toBe(true);
    expect(esColorHexValido("#abc")).toBe(false);
    expect(esColorHexValido("0b1437")).toBe(false);
    expect(esColorHexValido("rojo")).toBe(false);
    expect(esColorHexValido(null)).toBe(false);
    expect(esColorHexValido(undefined)).toBe(false);
  });
});

describe("colorEfectivo", () => {
  it("usa el color válido o el por defecto", () => {
    expect(colorEfectivo("#123456")).toBe("#123456");
    expect(colorEfectivo("  #123456 ")).toBe("#123456");
    expect(colorEfectivo("malo")).toBe(COLOR_POR_DEFECTO);
    expect(colorEfectivo(null)).toBe(COLOR_POR_DEFECTO);
  });
});

describe("luminancia / textoSobre", () => {
  it("blanco ~1, negro 0, inválido 0", () => {
    expect(luminancia("#ffffff")).toBeCloseTo(1, 5);
    expect(luminancia("#000000")).toBe(0);
    expect(luminancia("nope")).toBe(0);
  });
  it("texto oscuro sobre fondo claro y blanco sobre fondo oscuro", () => {
    expect(textoSobre("#ffffff")).toBe(COLOR_POR_DEFECTO);
    expect(textoSobre("#000000")).toBe("#ffffff");
    expect(textoSobre(COLOR_POR_DEFECTO)).toBe("#ffffff");
  });
});

describe("nombreLogiaCompleto", () => {
  it("incluye el número cuando existe", () => {
    expect(nombreLogiaCompleto({ nombre: "Luz del Oriente", numero: 7 })).toBe(
      "Luz del Oriente N° 7",
    );
  });
  it("omite el número si es null", () => {
    expect(nombreLogiaCompleto({ nombre: "Luz del Oriente", numero: null })).toBe(
      "Luz del Oriente",
    );
  });
});

describe("inicialesLogia", () => {
  it("toma las dos primeras palabras significativas", () => {
    expect(inicialesLogia("Luz del Oriente")).toBe("LO");
  });
  it("ignora prefijo Resp Log y comillas", () => {
    expect(inicialesLogia('Resp∴ Log∴ "Luz del Oriente"')).toBe("LO");
  });
  it("una sola palabra devuelve una inicial", () => {
    expect(inicialesLogia("Acacia")).toBe("A");
  });
});

// ───────────────────────── Validaciones ─────────────────────────

describe("validarLogia", () => {
  const base = {
    nombre: "Luz del Oriente",
    oriente: "Santa Cruz de la Sierra",
    rito: "REAA",
  };
  it("camino feliz", () => {
    expect(validarLogia(base)).toEqual({ ok: true });
  });
  it("nombre obligatorio", () => {
    expect(validarLogia({ ...base, nombre: "" }).ok).toBe(false);
    expect(validarLogia({ ...base, nombre: "A" }).ok).toBe(false);
  });
  it("oriente y rito obligatorios", () => {
    expect(validarLogia({ ...base, oriente: "" }).ok).toBe(false);
    expect(validarLogia({ ...base, rito: "" }).ok).toBe(false);
  });
  it("número debe ser entero no negativo", () => {
    expect(validarLogia({ ...base, numero: 7 }).ok).toBe(true);
    expect(validarLogia({ ...base, numero: "7" }).ok).toBe(true);
    expect(validarLogia({ ...base, numero: -1 }).ok).toBe(false);
    expect(validarLogia({ ...base, numero: 1.5 }).ok).toBe(false);
    expect(validarLogia({ ...base, numero: "" }).ok).toBe(true); // opcional
  });
  it("color hex inválido se rechaza", () => {
    expect(validarLogia({ ...base, color_primario: "azul" }).ok).toBe(false);
    expect(validarLogia({ ...base, color_primario: "#0b1437" }).ok).toBe(true);
  });
  it("fundación inválida o futura se rechaza", () => {
    expect(validarLogia({ ...base, fundacion: "no-fecha" }).ok).toBe(false);
    expect(validarLogia({ ...base, fundacion: "2999-01-01" }).ok).toBe(false);
    expect(validarLogia({ ...base, fundacion: "1950-06-24" }).ok).toBe(true);
  });
});

describe("validarCapitacion", () => {
  it("monto obligatorio", () => {
    expect(validarCapitacion({ monto: "" }).ok).toBe(false);
    expect(validarCapitacion({ monto: null }).ok).toBe(false);
    expect(validarCapitacion({ monto: "abc" }).ok).toBe(false);
  });
  it("monto no negativo y dentro de rango razonable", () => {
    expect(validarCapitacion({ monto: -5 }).ok).toBe(false);
    expect(validarCapitacion({ monto: 999999 }).ok).toBe(false);
    expect(validarCapitacion({ monto: 0 }).ok).toBe(true);
    expect(validarCapitacion({ monto: 150 }).ok).toBe(true);
  });
  it("periodicidad inválida se rechaza, válida se acepta", () => {
    expect(validarCapitacion({ monto: 150, periodicidad: "diaria" }).ok).toBe(false);
    expect(validarCapitacion({ monto: 150, periodicidad: "anual" }).ok).toBe(true);
  });
});

describe("validarAsignacionRol", () => {
  it("miembro y rol válidos", () => {
    expect(validarAsignacionRol({ miembro_id: "m1", rol: "tesorero" })).toEqual({ ok: true });
  });
  it("rechaza miembro vacío o rol inexistente", () => {
    expect(validarAsignacionRol({ miembro_id: "", rol: "tesorero" }).ok).toBe(false);
    expect(validarAsignacionRol({ miembro_id: "m1", rol: "rey" }).ok).toBe(false);
  });
});

describe("validarInvitacion / EMAIL_REGEX", () => {
  it("acepta correo y rol válidos", () => {
    expect(validarInvitacion({ email: "h@logia.bo", rol: "secretario" })).toEqual({ ok: true });
  });
  it("rechaza correo inválido", () => {
    expect(validarInvitacion({ email: "no-correo", rol: "secretario" }).ok).toBe(false);
    expect(validarInvitacion({ email: "", rol: "secretario" }).ok).toBe(false);
  });
  it("rechaza rol inválido aunque el correo sea bueno", () => {
    expect(validarInvitacion({ email: "h@logia.bo", rol: "intruso" }).ok).toBe(false);
  });
  it("EMAIL_REGEX básico", () => {
    expect(EMAIL_REGEX.test("a@b.co")).toBe(true);
    expect(EMAIL_REGEX.test("a@b")).toBe(false);
  });
});
