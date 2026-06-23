"use client";

/**
 * Botón "Duplicar tenida": invoca la Server Action duplicarTenida, que crea
 * una nueva tenida programada con el mismo orden del día y redirige a su
 * detalle. Pensado para el detalle de una tenida existente.
 */
import { useState, useTransition } from "react";
import { CopyPlus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { duplicarTenida } from "./actions";

export function DuplicarBoton({
  id,
  variant = "outline",
  className,
}: {
  id: string;
  variant?: "outline" | "secondary" | "ghost";
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function duplicar() {
    setError(null);
    startTransition(async () => {
      // En éxito la acción redirige (lanza), así que no retorna aquí.
      const res = await duplicarTenida(id);
      if (res && !res.ok && res.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-stretch gap-1">
      <Button
        type="button"
        variant={variant}
        size="sm"
        disabled={pending}
        onClick={duplicar}
        className={className}
      >
        <CopyPlus className="size-4" />
        {pending ? "Duplicando…" : "Duplicar tenida"}
      </Button>
      {error ? (
        <p className="inline-flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="size-3.5" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
