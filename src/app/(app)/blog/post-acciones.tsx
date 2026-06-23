"use client";

/**
 * Acciones rápidas por fila en el listado del blog: conmutar publicado/borrador
 * y eliminar una entrada. Envuelve las Server Actions con useTransition para
 * dar realimentación y confirmación.
 */
import { useState, useTransition } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { Button, Dialog } from "@/components/ui";
import { togglePublicado, eliminarPost } from "./actions";

export function PostAcciones({
  id,
  titulo,
  publicado,
}: {
  id: string;
  titulo: string;
  publicado: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onToggle() {
    setError(null);
    startTransition(async () => {
      const r = await togglePublicado(id);
      if (!r.ok && r.error) setError(r.error);
    });
  }

  function onEliminar() {
    setError(null);
    startTransition(async () => {
      const r = await eliminarPost(id);
      // eliminarPost redirige en caso de éxito; si vuelve, hubo error.
      if (!r.ok && r.error) {
        setError(r.error);
        setConfirmar(false);
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onToggle}
        disabled={pending}
        title={publicado ? "Pasar a borrador" : "Publicar"}
      >
        {publicado ? <EyeOff size={16} /> : <Eye size={16} />}
        <span className="hidden sm:inline">{publicado ? "Despublicar" : "Publicar"}</span>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setConfirmar(true)}
        disabled={pending}
        title="Eliminar entrada"
        className="text-danger hover:bg-danger/10"
      >
        <Trash2 size={16} />
      </Button>

      <Dialog
        open={confirmar}
        onClose={() => setConfirmar(false)}
        title="Eliminar entrada"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmar(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={onEliminar} disabled={pending}>
              {pending ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-foreground">
          ¿Desea eliminar definitivamente la entrada{" "}
          <span className="font-semibold text-midnight">«{titulo}»</span>? Esta acción no se
          puede deshacer.
        </p>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Dialog>

      {error && !confirmar ? (
        <span className="ml-1 text-xs text-danger">{error}</span>
      ) : null}
    </div>
  );
}
