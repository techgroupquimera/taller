import { describe, it, expect } from "vitest";
import { repo } from "@/lib/data/repo";

describe("repo demo (smoke)", () => {
  it("lista miembros del seed", async () => {
    const m = await repo.list("miembro");
    expect(m.length).toBeGreaterThan(5);
  });
  it("inserta y recupera", async () => {
    const x = await repo.insert("plancha", { titulo: "Prueba", grado: 1 });
    const got = await repo.get("plancha", x.id);
    expect(got).toBeTruthy();
  });
});
