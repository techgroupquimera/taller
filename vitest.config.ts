import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Config de tests (Vitest). Entorno Node para probar lógica pura, helpers de
 * formato/dominio y el repo en MODO DEMO (datos en memoria).
 *
 * Alias importantes:
 *  - "@/..."     → src/ (mismo alias que la app)
 *  - "server-only" → stub vacío (permite importar el repo fuera de Next sin que
 *    el paquete server-only lance al cargarse en el entorno de test)
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    // El MODO DEMO se fuerza en tests: sin keys de Supabase, el repo usa memoria.
    env: { NEXT_PUBLIC_DEMO: "true" },
  },
});
