"use client";

/**
 * Selector de periodo del Tablero. Navega cambiando el searchParam ?periodo.
 * Mantiene el Tablero como Server Component: solo este control es interactivo.
 */
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui";
import { formatPeriodo } from "@/lib/format";

export function PeriodoSelector({
  periodos,
  value,
}: {
  periodos: string[];
  value: string;
}) {
  const router = useRouter();
  return (
    <Select
      aria-label="Periodo del Tablero"
      value={value}
      onChange={(e) => {
        const p = e.target.value;
        router.push(p ? `/dashboard?periodo=${p}` : "/dashboard");
      }}
      className="h-8 w-auto py-0 text-sm"
    >
      {periodos.map((p) => (
        <option key={p} value={p}>
          {formatPeriodo(p)}
        </option>
      ))}
    </Select>
  );
}
