"use client";

/**
 * Filtros del cuadro (búsqueda + grado + cuerpo + estado + orden) que navegan
 * vía searchParams, más el botón de exportación a CSV (que reusa los mismos
 * filtros). En el escocismo el grado abarca IV–XXXIII y se añade el filtro por
 * Cuerpo del Supremo Consejo.
 */
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Download, X } from "lucide-react";
import { Select, Input, ButtonLink, Button } from "@/components/ui";
import { ESTADO_MIEMBRO_LABEL } from "@/lib/types";
import { gradoAbrev, gradoLabel } from "@/lib/format";

const ESTADO_KEYS = Object.keys(ESTADO_MIEMBRO_LABEL) as (keyof typeof ESTADO_MIEMBRO_LABEL)[];

/**
 * Grados ofrecidos en el filtro: simbolismo (1–3) y los grados del escocismo
 * que un miembro efectivamente ostenta (IV–XXXIII).
 */
const GRADOS_FILTRO = [1, 2, 3, 4, 9, 14, 18, 24, 28, 30, 31, 32, 33] as const;

/** Cuerpo del escocismo para el select (id + etiqueta corta). */
export interface OpcionCuerpo {
  id: string;
  etiqueta: string;
}

export function CuadroFiltros({ cuerpos = [] }: { cuerpos?: OpcionCuerpo[] }) {
  const router = useRouter();
  const params = useSearchParams();

  const grado = params.get("grado") ?? "";
  const cuerpo = params.get("cuerpo") ?? "";
  const estado = params.get("estado") ?? "";
  const qActual = params.get("q") ?? "";

  // Búsqueda con debounce para no navegar en cada tecla.
  const [q, setQ] = useState(qActual);
  useEffect(() => {
    setQ(qActual);
  }, [qActual]);

  function buildQuery(overrides: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(overrides)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }

  function setParam(key: string, value: string) {
    const next = buildQuery({ [key]: value });
    router.replace(`/cuadro${next.toString() ? `?${next.toString()}` : ""}`);
  }

  useEffect(() => {
    if (q === qActual) return;
    const t = setTimeout(() => {
      const next = buildQuery({ q });
      router.replace(`/cuadro${next.toString() ? `?${next.toString()}` : ""}`);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hayFiltros = Boolean(grado || cuerpo || estado || qActual);
  const exportHref = `/cuadro/export${params.toString() ? `?${params.toString()}` : ""}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <Search
          size={15}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <Input
          aria-label="Buscar hermano por nombre o código masónico"
          placeholder="Buscar por nombre o código…"
          className="h-9 w-52 pl-8"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <Select
        aria-label="Filtrar por grado"
        className="h-9 w-auto"
        value={grado}
        onChange={(e) => setParam("grado", e.target.value)}
      >
        <option value="">Todos los grados</option>
        {GRADOS_FILTRO.map((g) => (
          <option key={g} value={g}>
            {gradoAbrev(g)} — {gradoLabel(g)}
          </option>
        ))}
      </Select>

      {cuerpos.length > 0 ? (
        <Select
          aria-label="Filtrar por cuerpo"
          className="h-9 w-auto"
          value={cuerpo}
          onChange={(e) => setParam("cuerpo", e.target.value)}
        >
          <option value="">Todos los cuerpos</option>
          {cuerpos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.etiqueta}
            </option>
          ))}
        </Select>
      ) : null}

      <Select
        aria-label="Filtrar por estado"
        className="h-9 w-auto"
        value={estado}
        onChange={(e) => setParam("estado", e.target.value)}
      >
        <option value="">Todos los estados</option>
        {ESTADO_KEYS.map((e) => (
          <option key={e} value={e}>
            {ESTADO_MIEMBRO_LABEL[e]}
          </option>
        ))}
      </Select>

      {hayFiltros ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.replace("/cuadro")}
          aria-label="Limpiar filtros"
        >
          <X size={15} />
          Limpiar
        </Button>
      ) : null}

      <ButtonLink href={exportHref} variant="secondary" size="sm" prefetch={false}>
        <Download size={15} />
        Exportar cuadro (CSV)
      </ButtonLink>
    </div>
  );
}
