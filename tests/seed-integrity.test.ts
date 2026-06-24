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

describe("seed — escocismo (Supremo Consejo)", () => {
  const cuerpoIds = new Set(seed.cuerpos.map((c) => c.id));
  const tallerIds = new Set(seed.talleres.map((t) => t.id));

  it("todo taller.cuerpo_id existe en cuerpos", () => {
    for (const t of seed.talleres) {
      expect(cuerpoIds, `taller ${t.id} → cuerpo ${t.cuerpo_id}`).toContain(t.cuerpo_id);
    }
  });

  it("todo cargo_cuerpo.cuerpo_id existe en cuerpos", () => {
    for (const c of seed.cargosCuerpo) {
      expect(cuerpoIds, `cargo ${c.id} → cuerpo ${c.cuerpo_id}`).toContain(c.cuerpo_id);
    }
  });

  it("miembro_taller referencia miembro y taller existentes", () => {
    for (const mt of seed.miembroTalleres) {
      expect(miembroIds, `mt ${mt.id} → miembro`).toContain(mt.miembro_id);
      expect(tallerIds, `mt ${mt.id} → taller`).toContain(mt.taller_id);
    }
  });

  it("toda colección hija de miembro referencia un miembro existente", () => {
    const hijas = [
      ...seed.fichas, ...seed.hijos, ...seed.estudios, ...seed.registrosSimbolismo,
      ...seed.cargosSimbolismo, ...seed.registrosYork, ...seed.cargosYork,
      ...seed.registrosEscocismo, ...seed.cargosEscocismo, ...seed.balaustradas,
    ];
    for (const fila of hijas) {
      expect(miembroIds, `fila ${fila.id} → miembro ${fila.miembro_id}`).toContain(fila.miembro_id);
    }
  });

  it("cuestionario referencia una tenida existente", () => {
    for (const q of seed.cuestionarios) {
      expect(tenidaIds, `cuestionario ${q.id} → tenida`).toContain(q.tenida_id);
    }
  });

  it("todo miembro tiene código masónico único", () => {
    const codigos = seed.miembros.map((m) => m.codigo_masonico).filter(Boolean) as string[];
    expect(codigos.length).toBe(seed.miembros.length);
    expect(duplicados(codigos)).toEqual([]);
  });

  it("ids únicos en colecciones del escocismo", () => {
    expect(duplicados(seed.cuerpos.map((c) => c.id)), "cuerpos").toEqual([]);
    expect(duplicados(seed.talleres.map((t) => t.id)), "talleres").toEqual([]);
    expect(duplicados(seed.cargosCuerpo.map((c) => c.id)), "cargosCuerpo").toEqual([]);
    expect(duplicados(seed.miembroTalleres.map((m) => m.id)), "miembroTalleres").toEqual([]);
    expect(duplicados(seed.registrosEscocismo.map((r) => r.id)), "registrosEscocismo").toEqual([]);
    expect(duplicados(seed.balaustradas.map((b) => b.id)), "balaustradas").toEqual([]);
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
