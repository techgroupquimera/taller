"use client";

/**
 * Filtros del listado de tenidas (tipo / grado / estado) que navegan vía
 * searchParams, sin recargar la página. Patrón espejo de cuadro-filtros.
 */
import { useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui";
import { TIPO_TENIDA_LABEL, GRADO_LABEL } from "@/lib/types";

const TIPO_KEYS = Object.keys(TIPO_TENIDA_LABEL) as (keyof typeof TIPO_TENIDA_LABEL)[];

const ESTADOS: { value: string; label: string }[] = [
  { value: "programada", label: "Programada" },
  { value: "realizada", label: "Realizada" },
  { value: "suspendida", label: "Suspendida" },
];

export function TenidasFiltros() {
  const router = useRouter();
  const params = useSearchParams();

  const tipo = params.get("tipo") ?? "";
  const grado = params.get("grado") ?? "";
  const estado = params.get("estado") ?? "";

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/tenidas${next.toString() ? `?${next.toString()}` : ""}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label="Filtrar por tipo"
        className="h-9 w-auto"
        value={tipo}
        onChange={(e) => setParam("tipo", e.target.value)}
      >
        <option value="">Todos los tipos</option>
        {TIPO_KEYS.map((t) => (
          <option key={t} value={t}>
            {TIPO_TENIDA_LABEL[t]}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Filtrar por grado"
        className="h-9 w-auto"
        value={grado}
        onChange={(e) => setParam("grado", e.target.value)}
      >
        <option value="">Todos los grados</option>
        {[1, 2, 3].map((g) => (
          <option key={g} value={g}>
            {g}° — {GRADO_LABEL[g]}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Filtrar por estado"
        className="h-9 w-auto"
        value={estado}
        onChange={(e) => setParam("estado", e.target.value)}
      >
        <option value="">Todos los estados</option>
        {ESTADOS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
