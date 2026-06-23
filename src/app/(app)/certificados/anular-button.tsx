"use client";

/**
 * Botón para anular (eliminar) un certificado emitido, con confirmación.
 */
import { useState, useTransition } from "react";
import { Trash2, AlertCircle } from "lucide-react";
import { Button, Dialog } from "@/components/ui";
import { anularCertificado } from "./actions";

export function AnularCertificadoButton({
  id,
  codigo,
}: {
  id: string;
  codigo: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmar() {
    setError(null);
    startTransition(async () => {
      const res = await anularCertificado(id);
      if (res.ok) {
        setOpen(false);
      } else {
        setError(res.error ?? "No se pudo anular el certificado.");
      }
    });
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        title="Anular certificado"
        aria-label="Anular certificado"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4 text-danger" />
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Anular certificado"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              Conservar
            </Button>
            <Button variant="danger" onClick={confirmar} disabled={pending}>
              {pending ? "Anulando…" : "Anular"}
            </Button>
          </>
        }
      >
        {error ? (
          <div className="mb-4 flex items-start gap-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
        <p className="text-sm text-muted">
          ¿Está seguro de anular el certificado con código{" "}
          <span className="font-mono font-semibold text-midnight">{codigo}</span>?
          La verificación pública dejará de reconocerlo como auténtico. Esta acción
          no puede deshacerse.
        </p>
      </Dialog>
    </>
  );
}
