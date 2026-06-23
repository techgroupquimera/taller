/**
 * Tests del núcleo de autorización — @/lib/auth en MODO DEMO.
 *
 * En MODO DEMO (forzado por vitest: NEXT_PUBLIC_DEMO="true") las funciones de
 * sesión no tocan Supabase: getProfile() devuelve el perfil admin de demo
 * (profileDemo). Aquí verificamos:
 *   - getProfile() → perfil admin de la logia demo.
 *   - currentLogiaId() → id de la logia demo.
 *   - currentRol() → "admin".
 *   - puedeEscribir(seccion) para el admin: true en tesoreria / cuadro / config.
 *   - Coherencia de la matriz de permisos esperada (documentada localmente),
 *     p.ej. un "hermano" no escribe tesorería ni ninguna sección.
 *
 * Determinista: sin red, sin tiempo, sin aleatoriedad. Debe pasar con `npm test`.
 */
import { describe, it, expect } from "vitest";
import { getProfile, currentLogiaId, currentRol, puedeEscribir } from "@/lib/auth";
import { profileDemo, LOGIA_ID } from "@/lib/data/seed";
import { DEMO_MODE } from "@/lib/config";
import type { Rol } from "@/lib/types";

describe("auth — MODO DEMO activo", () => {
  it("los tests corren en MODO DEMO (sin backend)", () => {
    // Pre-condición: el resto del archivo asume el perfil admin de demo.
    expect(DEMO_MODE).toBe(true);
  });
});

describe("getProfile()", () => {
  it("devuelve el perfil admin de demo", async () => {
    const p = await getProfile();
    expect(p).not.toBeNull();
    expect(p).toEqual(profileDemo);
  });

  it("el perfil de demo es de rol admin y pertenece a la logia demo", async () => {
    const p = await getProfile();
    expect(p?.rol).toBe("admin");
    expect(p?.logia_id).toBe(LOGIA_ID);
  });

  it("es determinista: dos llamadas devuelven el mismo perfil", async () => {
    const a = await getProfile();
    const b = await getProfile();
    expect(a).toEqual(b);
  });
});

describe("currentLogiaId()", () => {
  it("devuelve el id de la logia demo", async () => {
    const id = await currentLogiaId();
    expect(id).toBe(LOGIA_ID);
    expect(id).toBe(profileDemo.logia_id);
  });
});

describe("currentRol()", () => {
  it("devuelve 'admin' en demo", async () => {
    const rol = await currentRol();
    expect(rol).toBe("admin");
  });
});

describe("puedeEscribir() — admin puede escribir todo", () => {
  it("admin puede escribir tesoreria, cuadro y config", async () => {
    expect(await puedeEscribir("tesoreria")).toBe(true);
    expect(await puedeEscribir("cuadro")).toBe(true);
    expect(await puedeEscribir("config")).toBe(true);
  });

  it("admin puede escribir TODAS las secciones conocidas", async () => {
    for (const seccion of SECCIONES) {
      expect(await puedeEscribir(seccion)).toBe(true);
    }
  });
});

/**
 * ── Matriz de permisos ESPERADA ──────────────────────────────────────────────
 *
 * `auth.ts` mantiene PUEDE_ESCRIBIR como constante interna (no exportada), por
 * lo que aquí la replicamos como contrato documentado. Si el código fuente cambia
 * la matriz real, este bloque debe actualizarse en conjunto: sirve de "golden"
 * de la política de escritura por sección.
 *
 * Regla de fondo: la LECTURA es para toda la logia; la ESCRITURA está acotada
 * por rol. `admin` y `venerable` pueden escribir en (casi) todo; los demás roles
 * solo en su competencia. Un `hermano` NO escribe en ninguna sección.
 */
const MATRIZ_ESPERADA = {
  cuadro: ["admin", "venerable", "secretario"],
  tenidas: ["admin", "venerable", "secretario"],
  asistencias: ["admin", "venerable", "secretario"],
  actas: ["admin", "venerable", "secretario"],
  certificados: ["admin", "venerable", "secretario"],
  tesoreria: ["admin", "venerable", "tesorero"],
  beneficencia: ["admin", "venerable", "tesorero", "hospitalario"],
  trabajos: ["admin", "venerable", "orador", "secretario"],
  blog: ["admin", "venerable", "secretario"],
  recordatorios: ["admin", "venerable", "secretario", "tesorero"],
  config: ["admin", "venerable"],
} as const satisfies Record<string, readonly Rol[]>;

type Seccion = keyof typeof MATRIZ_ESPERADA;
const SECCIONES = Object.keys(MATRIZ_ESPERADA) as Seccion[];
const TODOS_LOS_ROLES: Rol[] = [
  "admin",
  "venerable",
  "secretario",
  "tesorero",
  "orador",
  "hospitalario",
  "hermano",
];

/**
 * Chequeo puro de la matriz documentada (equivalente a la lógica de
 * `puedeEscribir`: rol ∈ MATRIZ_ESPERADA[seccion]). Permite testear la política
 * para roles distintos del admin de demo sin tocar el código fuente.
 */
function puedeEscribirEsperado(rol: Rol | null, seccion: Seccion): boolean {
  if (!rol) return false;
  return (MATRIZ_ESPERADA[seccion] as readonly Rol[]).includes(rol);
}

describe("matriz de permisos — coherencia documentada", () => {
  it("admin y venerable pueden escribir en TODA sección", () => {
    for (const seccion of SECCIONES) {
      expect(puedeEscribirEsperado("admin", seccion)).toBe(true);
      expect(puedeEscribirEsperado("venerable", seccion)).toBe(true);
    }
  });

  it("un 'hermano' NO puede escribir en ninguna sección", () => {
    for (const seccion of SECCIONES) {
      expect(puedeEscribirEsperado("hermano", seccion)).toBe(false);
    }
  });

  it("'hermano' explícitamente no escribe tesorería ni config", () => {
    expect(puedeEscribirEsperado("hermano", "tesoreria")).toBe(false);
    expect(puedeEscribirEsperado("hermano", "config")).toBe(false);
    expect(puedeEscribirEsperado("hermano", "cuadro")).toBe(false);
  });

  it("tesorero escribe tesorería pero NO cuadro ni config", () => {
    expect(puedeEscribirEsperado("tesorero", "tesoreria")).toBe(true);
    expect(puedeEscribirEsperado("tesorero", "cuadro")).toBe(false);
    expect(puedeEscribirEsperado("tesorero", "config")).toBe(false);
  });

  it("secretario escribe cuadro/actas pero NO tesorería ni config", () => {
    expect(puedeEscribirEsperado("secretario", "cuadro")).toBe(true);
    expect(puedeEscribirEsperado("secretario", "actas")).toBe(true);
    expect(puedeEscribirEsperado("secretario", "tesoreria")).toBe(false);
    expect(puedeEscribirEsperado("secretario", "config")).toBe(false);
  });

  it("orador escribe trabajos pero NO tesorería ni cuadro", () => {
    expect(puedeEscribirEsperado("orador", "trabajos")).toBe(true);
    expect(puedeEscribirEsperado("orador", "tesoreria")).toBe(false);
    expect(puedeEscribirEsperado("orador", "cuadro")).toBe(false);
  });

  it("hospitalario escribe beneficencia pero NO tesorería general", () => {
    expect(puedeEscribirEsperado("hospitalario", "beneficencia")).toBe(true);
    expect(puedeEscribirEsperado("hospitalario", "tesoreria")).toBe(false);
  });

  it("solo admin y venerable escriben config", () => {
    const permitidos = TODOS_LOS_ROLES.filter((r) => puedeEscribirEsperado(r, "config"));
    expect(permitidos.sort()).toEqual(["admin", "venerable"]);
  });

  it("sin rol (null) nunca puede escribir", () => {
    for (const seccion of SECCIONES) {
      expect(puedeEscribirEsperado(null, seccion)).toBe(false);
    }
  });

  it("la matriz esperada coincide con puedeEscribir() real para el admin de demo", async () => {
    // El admin de demo es el único rol observable vía la función real en este
    // entorno; verificamos que la matriz documentada concuerda con ella.
    for (const seccion of SECCIONES) {
      expect(await puedeEscribir(seccion)).toBe(puedeEscribirEsperado("admin", seccion));
    }
  });
});
