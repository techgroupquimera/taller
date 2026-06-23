import { describe, it, expect } from "vitest";
import { repo } from "@/lib/data/repo";
import type { Miembro, Plancha } from "@/lib/types";

/**
 * Tests de núcleo del repo genérico en MODO DEMO (datos en memoria).
 *
 * El store demo es un singleton sobre globalThis: las mutaciones persisten
 * durante toda la corrida del archivo. Por eso cada prueba que escribe limpia
 * lo que insertó (repo.remove) y verifica contra baselines tomados al vuelo,
 * no contra constantes absolutas. Así el seed original no queda contaminado
 * de forma cruzada entre llamadas.
 *
 * No duplica tests/repo.smoke.test.ts: amplía con casos de filtro, get
 * inexistente, mezcla de patch, error al actualizar inexistente y aislamiento.
 */
describe("repo demo (núcleo)", () => {
  describe("list", () => {
    it("sin filtro devuelve todas las filas de la tabla", async () => {
      const miembros = await repo.list<Miembro>("miembro");
      expect(Array.isArray(miembros)).toBe(true);
      expect(miembros.length).toBeGreaterThan(0);
    });

    it("con filtro devuelve solo las filas que coinciden por igualdad estricta", async () => {
      const todos = await repo.list<Miembro>("miembro");
      const activos = await repo.list<Miembro>("miembro", { estado: "activo" });

      // Todo lo devuelto debe cumplir el filtro.
      expect(activos.every((m) => m.estado === "activo")).toBe(true);
      // El subconjunto filtrado nunca es mayor que el total.
      expect(activos.length).toBeLessThanOrEqual(todos.length);
      // Y coincide con el conteo manual sobre el total.
      const esperados = todos.filter((m) => m.estado === "activo").length;
      expect(activos.length).toBe(esperados);
    });

    it("un filtro sin coincidencias devuelve lista vacía", async () => {
      const ninguno = await repo.list<Miembro>("miembro", {
        estado: "valor-que-no-existe",
      });
      expect(ninguno).toEqual([]);
    });
  });

  describe("get", () => {
    it("devuelve la fila cuando el id existe", async () => {
      const [primero] = await repo.list<Miembro>("miembro");
      expect(primero).toBeTruthy();

      const encontrado = await repo.get<Miembro>("miembro", primero.id);
      expect(encontrado).not.toBeNull();
      expect(encontrado?.id).toBe(primero.id);
    });

    it("devuelve null cuando el id no existe", async () => {
      const nada = await repo.get("miembro", "miembro_id_inexistente_xyz");
      expect(nada).toBeNull();
    });
  });

  describe("insert", () => {
    it("genera id y created_at, y deja la fila primera en la lista", async () => {
      const creado = await repo.insert<Plancha>("plancha", {
        titulo: "El simbolismo del cincel",
        grado: 1,
      });

      try {
        // id generado, no vacío.
        expect(typeof creado.id).toBe("string");
        expect(creado.id.length).toBeGreaterThan(0);
        // created_at presente y con forma ISO.
        expect(typeof creado.created_at).toBe("string");
        expect(Number.isNaN(new Date(creado.created_at).getTime())).toBe(false);
        // Los valores provistos se conservan.
        expect(creado.titulo).toBe("El simbolismo del cincel");
        expect(creado.grado).toBe(1);

        // Queda primera (unshift) en la colección.
        const lista = await repo.list<Plancha>("plancha");
        expect(lista[0]?.id).toBe(creado.id);
      } finally {
        await repo.remove("plancha", creado.id);
      }
    });

    it("respeta un id provisto explícitamente", async () => {
      const idFijo = "plancha_test_fijo_001";
      const creado = await repo.insert<Plancha>("plancha", {
        id: idFijo,
        titulo: "Plancha con id fijo",
        grado: 2,
      });
      try {
        expect(creado.id).toBe(idFijo);
        const got = await repo.get<Plancha>("plancha", idFijo);
        expect(got?.id).toBe(idFijo);
      } finally {
        await repo.remove("plancha", idFijo);
      }
    });
  });

  describe("update", () => {
    it("mezcla el patch sobre la fila existente sin perder otros campos", async () => {
      const creado = await repo.insert<Plancha>("plancha", {
        titulo: "Borrador a revisar",
        grado: 1,
        estado: "borrador",
      });

      try {
        const actualizado = await repo.update<Plancha>("plancha", creado.id, {
          estado: "presentada",
        });

        // El campo del patch cambió.
        expect(actualizado.estado).toBe("presentada");
        // Los campos no tocados se conservan (mezcla, no reemplazo).
        expect(actualizado.titulo).toBe("Borrador a revisar");
        expect(actualizado.grado).toBe(1);
        expect(actualizado.id).toBe(creado.id);

        // Persiste en el store.
        const releido = await repo.get<Plancha>("plancha", creado.id);
        expect(releido?.estado).toBe("presentada");
      } finally {
        await repo.remove("plancha", creado.id);
      }
    });

    it("lanza si la fila a actualizar no existe", async () => {
      await expect(
        repo.update("plancha", "plancha_inexistente_zzz", { estado: "aprobada" }),
      ).rejects.toThrow();
    });
  });

  describe("remove", () => {
    it("elimina la fila y deja de ser recuperable", async () => {
      const creado = await repo.insert<Plancha>("plancha", {
        titulo: "Plancha efímera",
        grado: 1,
      });

      // Existe tras insertar.
      expect(await repo.get("plancha", creado.id)).not.toBeNull();

      await repo.remove("plancha", creado.id);

      // Ya no existe tras remover.
      expect(await repo.get("plancha", creado.id)).toBeNull();
      const lista = await repo.list<Plancha>("plancha");
      expect(lista.some((p) => p.id === creado.id)).toBe(false);
    });

    it("es idempotente: remover un id inexistente no lanza", async () => {
      await expect(
        repo.remove("plancha", "plancha_nunca_existio_000"),
      ).resolves.toBeUndefined();
    });
  });

  describe("aislamiento del seed entre llamadas básicas", () => {
    it("insertar/actualizar/remover en una tabla no altera otra tabla del seed", async () => {
      // Baseline de una tabla ajena a la operación.
      const miembrosAntes = await repo.list<Miembro>("miembro");
      const baselineLen = miembrosAntes.length;
      const baselineIds = miembrosAntes.map((m) => m.id).sort();

      // Operación de escritura completa sobre OTRA tabla.
      const tmp = await repo.insert<Plancha>("plancha", {
        titulo: "Temporal de aislamiento",
        grado: 1,
      });
      await repo.update<Plancha>("plancha", tmp.id, { estado: "presentada" });
      await repo.remove("plancha", tmp.id);

      // La tabla ajena quedó intacta en cantidad e identidades.
      const miembrosDespues = await repo.list<Miembro>("miembro");
      expect(miembrosDespues.length).toBe(baselineLen);
      expect(miembrosDespues.map((m) => m.id).sort()).toEqual(baselineIds);
    });

    it("el conteo de la tabla vuelve a su baseline tras insertar y remover", async () => {
      const antes = (await repo.list<Plancha>("plancha")).length;

      const tmp = await repo.insert<Plancha>("plancha", {
        titulo: "Va y viene",
        grado: 1,
      });
      expect((await repo.list<Plancha>("plancha")).length).toBe(antes + 1);

      await repo.remove("plancha", tmp.id);
      expect((await repo.list<Plancha>("plancha")).length).toBe(antes);
    });
  });
});
