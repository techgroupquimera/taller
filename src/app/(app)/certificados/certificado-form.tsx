"use client";

/**
 * Formulario de emisión de certificados. Cliente, dentro de un Dialog.
 * Usa useActionState con la Server Action emitirCertificado.
 */
import { useState } from "react";
import { useActionState } from "react";
import { AlertCircle, FileBadge, ScrollText } from "lucide-react";
import { Button, Dialog, Field, Input, Select, Textarea } from "@/components/ui";
import { nombreCompleto, gradoAbrev, formatFechaHora } from "@/lib/format";
import { TIPO_TENIDA_LABEL } from "@/lib/types";
import type { Miembro, Tenida } from "@/lib/types";
import { emitirCertificado, type CertificadoFormState } from "./actions";
import { TIPO_CERTIFICADO_LABEL } from "./_ui";

const TIPOS = ["presencia", "grado", "aniversario"] as const;

function ErrorMsg({ msgs }: { msgs?: string[] }) {
  if (!msgs?.length) return null;
  return <p className="mt-1 text-xs text-danger">{msgs[0]}</p>;
}

export function EmitirCertificadoButton({
  miembros,
  tenidas,
}: {
  miembros: Miembro[];
  tenidas: Tenida[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<CertificadoFormState, FormData>(
    emitirCertificado,
    { ok: false }
  );

  const e = state.errores;

  return (
    <>
      <Button variant="gold" onClick={() => setOpen(true)}>
        <FileBadge className="size-4" />
        Emitir certificado
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Emitir certificado"
      >
        <p className="-mt-2 mb-4 text-sm text-muted">
          Se generará un código de verificación único y un diploma digno con el
          escudo del Taller, listo para descargar en PDF.
        </p>

        <form action={formAction} className="space-y-1">
          {state.error ? (
            <div className="mb-4 flex items-start gap-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          ) : null}

          <Field label="Hermano">
            <Select name="miembro_id" defaultValue="" required>
              <option value="" disabled>
                Seleccione al hermano…
              </option>
              {miembros.map((m) => (
                <option key={m.id} value={m.id}>
                  {nombreCompleto(m)} · {gradoAbrev(m.grado)}
                </option>
              ))}
            </Select>
            <ErrorMsg msgs={e?.miembro_id} />
          </Field>

          <Field label="Tipo de certificado">
            <Select name="tipo" defaultValue="presencia">
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {TIPO_CERTIFICADO_LABEL[t]}
                </option>
              ))}
            </Select>
            <ErrorMsg msgs={e?.tipo} />
          </Field>

          <Field
            label="Tenida (opcional)"
            hint="Vincula el certificado a una sesión concreta."
          >
            <Select name="tenida_id" defaultValue="">
              <option value="">— Sin tenida —</option>
              {tenidas.map((t) => (
                <option key={t.id} value={t.id}>
                  {formatFechaHora(t.fecha)} · {TIPO_TENIDA_LABEL[t.tipo]}
                </option>
              ))}
            </Select>
            <ErrorMsg msgs={e?.tenida_id} />
          </Field>

          <Field label="Título">
            <Input
              type="text"
              name="titulo"
              required
              placeholder="Certificado de presencia"
            />
            <ErrorMsg msgs={e?.titulo} />
          </Field>

          <Field
            label="Descripción"
            hint="Texto que aparecerá en el cuerpo del diploma."
          >
            <Textarea
              name="descripcion"
              rows={3}
              placeholder="Tenida ordinaria del 04 de junio de 2026, en el Oriente de Santa Cruz."
            />
            <ErrorMsg msgs={e?.descripcion} />
          </Field>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="gold" disabled={pending}>
              <ScrollText className="size-4" />
              {pending ? "Emitiendo…" : "Emitir certificado"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
