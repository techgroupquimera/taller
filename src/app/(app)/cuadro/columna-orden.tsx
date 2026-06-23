"use client";

/**
 * Encabezado de columna ordenable. Al hacer clic alterna la dirección de orden
 * vía searchParams (orden/dir), preservando el resto de filtros.
 */
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { siguienteDireccion, type ColumnaOrden, type DireccionOrden } from "./logic";

export function ColumnaOrdenable({
  columna,
  children,
  className,
}: {
  columna: ColumnaOrden;
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  const ordenActual = (params.get("orden") ?? undefined) as ColumnaOrden | undefined;
  const dirActual = (params.get("dir") ?? undefined) as DireccionOrden | undefined;
  const activa = ordenActual === columna;

  function onClick() {
    const dir = siguienteDireccion(ordenActual, dirActual, columna);
    const next = new URLSearchParams(params.toString());
    next.set("orden", columna);
    next.set("dir", dir);
    router.replace(`/cuadro?${next.toString()}`);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 font-medium uppercase tracking-wide transition-colors hover:text-midnight",
        activa ? "text-midnight" : "text-muted",
        className,
      )}
      aria-label={`Ordenar por ${typeof children === "string" ? children : columna}`}
    >
      {children}
      {!activa ? (
        <ChevronsUpDown size={13} className="opacity-50" />
      ) : dirActual === "asc" ? (
        <ChevronUp size={13} />
      ) : (
        <ChevronDown size={13} />
      )}
    </button>
  );
}
