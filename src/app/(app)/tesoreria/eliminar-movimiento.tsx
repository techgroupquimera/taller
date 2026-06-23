"use client";

/**
 * Botón para eliminar un movimiento de tesorería, con confirmación.
 * Cliente: invoca la Server Action eliminarMovimiento y refresca la vista.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button, Dialog } from "@/components/ui";
import { eliminarMovimiento } from "./actions";

export function EliminarMovimiento({
  id,
  descripcion,
}: {
  id: string;
  descripcion: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function confirmar() {
    setError(null);
    startTransition(async () => {
      const res = await eliminarMovimiento(id);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.error ?? "No se pudo eliminar el movimiento.");
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Eliminar movimiento"
        aria-label="Eliminar movimiento"
        className="text-muted hover:text-danger"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" />
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Eliminar movimiento"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="danger" disabled={pending} onClick={confirmar}>
              {pending ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-foreground">
          ¿Confirma eliminar el movimiento{" "}
          <span className="font-medium">«{descripcion}»</span>? Esta acción no se
          puede deshacer.
        </p>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Dialog>
    </>
  );
}
