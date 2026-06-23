import { describe, it, expect } from "vitest";
import * as seed from "@/lib/data/seed";

/**
 * Integridad referencial del seed (MODO DEMO).
 *
 * El seed es el núcleo de la demostración: si una clave foránea apunta a un id
 * inexistente, los módulos muestran datos rotos. Estos tests garantizan que las
 * colecciones de `@/lib/data/seed` sean internamente coherentes y deterministas.
 *
 * Alcance acotado al contrato del test de núcleo:
 *   oficio.miembro_id, obolo.miembro_id, asistencia.miembro_id (no visitante),
 *   plancha.autor_id (no null), acta.tenida_id, certificado.miembro_id.
 */

const miembroIds = new Set(seed.miembros.map((m) => m.id));
const tenidaIds = new Set(seed.tenidas.map((t) => t.id));

/** Devuelve los ids duplicados de una colección (vacío = todos únicos). */
function duplicados(ids: string[]): string[] {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const id of ids) {
    if (vistos.has(id)) repetidos.add(id);
    vistos.add(id);
  }
  return [...repetidos];
}

describe("seed — integridad referencial", () => {
  it("todo oficio.miembro_id existe en miembros", () => {
    for (const of of seed.oficios) {
      expect(miembroIds, `oficio ${of.id} → miembro ${of.miembro_id}`).toContain(
        of.miembro_id,
      );
    }
  });

  it("todo obolo.miembro_id existe en miembros", () => {
    for (const ob of seed.obolos) {
      expect(miembroIds, `obolo ${ob.id} → miembro ${ob.miembro_id}`).toContain(
        ob.miembro_id,
      );
    }
  });

  it("toda asistencia (no visitante) referencia un miembro existente", () => {
    for (const as of seed.asistencias) {
      if (as.es_visitante) continue;
      expect(as.miembro_id, `asistencia ${as.id} de hermano sin miembro_id`).not.toBeNull();
      expect(miembroIds, `asistencia ${as.id} → miembro ${as.miembro_id}`).toContain(
        as.miembro_id,
      );
    }
  });

  it("toda plancha tiene autor_id no nulo y existente", () => {
    for (const pl of seed.planchas) {
      expect(pl.autor_id, `plancha ${pl.id} sin autor_id`).not.toBeNull();
      expect(miembroIds, `plancha ${pl.id} → autor ${pl.autor_id}`).toContain(pl.autor_id);
    }
  });

  it("toda acta.tenida_id existe en tenidas", () => {
    for (const ac of seed.actas) {
      expect(tenidaIds, `acta ${ac.id} → tenida ${ac.tenida_id}`).toContain(ac.tenida_id);
    }
  });

  it("todo certificado.miembro_id existe en miembros", () => {
    for (const ce of seed.certificados) {
      expect(miembroIds, `certificado ${ce.id} → miembro ${ce.miembro_id}`).toContain(
        ce.miembro_id,
      );
    }
  });
});

describe("seed — unicidad de ids", () => {
  it("ids únicos por colección", () => {
    expect(duplicados(seed.miembros.map((m) => m.id)), "miembros").toEqual([]);
    expect(duplicados(seed.oficios.map((o) => o.id)), "oficios").toEqual([]);
    expect(duplicados(seed.tenidas.map((t) => t.id)), "tenidas").toEqual([]);
    expect(duplicados(seed.asistencias.map((a) => a.id)), "asistencias").toEqual([]);
    expect(duplicados(seed.obolos.map((o) => o.id)), "obolos").toEqual([]);
    expect(duplicados(seed.movimientos.map((m) => m.id)), "movimientos").toEqual([]);
    expect(duplicados(seed.planchas.map((p) => p.id)), "planchas").toEqual([]);
    expect(duplicados(seed.actas.map((a) => a.id)), "actas").toEqual([]);
    expect(duplicados(seed.certificados.map((c) => c.id)), "certificados").toEqual([]);
    expect(duplicados(seed.posts.map((p) => p.id)), "posts").toEqual([]);
    expect(duplicados(seed.recordatorios.map((r) => r.id)), "recordatorios").toEqual([]);
  });
});

describe("seed — invariantes de dominio", () => {
  it("todo óbolo tiene monto > 0", () => {
    for (const ob of seed.obolos) {
      expect(ob.monto, `obolo ${ob.id}`).toBeGreaterThan(0);
    }
  });

  it("todo periodo de óbolo tiene formato AAAA-MM", () => {
    for (const ob of seed.obolos) {
      expect(ob.periodo, `obolo ${ob.id}`).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    }
  });

  it("la logia tiene slug definido", () => {
    expect(seed.logia.slug, "logia.slug").toBeTruthy();
    expect(typeof seed.logia.slug).toBe("string");
  });
});
