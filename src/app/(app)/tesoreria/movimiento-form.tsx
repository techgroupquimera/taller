"use client";

/**
 * Botón + diálogo para registrar un movimiento de tesorería.
 * Cliente: usa useActionState sobre la Server Action registrarMovimiento.
 * Al confirmarse el registro (ok), cierra el diálogo y refresca la vista.
 */
import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, PlusCircle, Save } from "lucide-react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { registrarMovimiento } from "./actions";
import type { MovimientoFormState } from "./actions";
import { CATEGORIAS } from "./constants";

/** Fecha de hoy en formato YYYY-MM-DD para el valor por defecto. */
function hoyISO(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

function ErrorMsg({ msgs }: { msgs?: string[] }) {
  if (!msgs?.length) return null;
  return <p className="mt-1 text-xs text-danger">{msgs[0]}</p>;
}

export function RegistrarMovimiento({
  defaultBeneficencia = false,
  label = "Registrar movimiento",
}: {
  defaultBeneficencia?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState<MovimientoFormState, FormData>(
    registrarMovimiento,
    { ok: false }
  );

  // Tras un registro exitoso: cerrar diálogo, limpiar y refrescar datos.
  useEffect(() => {
    if (state.ok && open) {
      setOpen(false);
      formRef.current?.reset();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  const e = state.errores;

  return (
    <>
      <Button type="button" variant="gold" onClick={() => setOpen(true)}>
        <PlusCircle className="size-4" />
        {label}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar movimiento"
      >
        <form ref={formRef} action={formAction} className="space-y-1">
          {state.error ? (
            <div className="mb-4 flex items-start gap-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
            <Field label="Tipo">
              <Select name="tipo" defaultValue="ingreso">
                <option value="ingreso">Ingreso</option>
                <option value="egreso">Egreso</option>
              </Select>
              <ErrorMsg msgs={e?.tipo} />
            </Field>

            <Field label="Categoría">
              <Select name="categoria" defaultValue={CATEGORIAS[0]}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <ErrorMsg msgs={e?.categoria} />
            </Field>

            <Field label="Monto (Bs)">
              <Input
                type="number"
                name="monto"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0,00"
                required
              />
              <ErrorMsg msgs={e?.monto} />
            </Field>

            <Field label="Fecha">
              <Input type="date" name="fecha" required defaultValue={hoyISO()} />
              <ErrorMsg msgs={e?.fecha} />
            </Field>
          </div>

          <Field label="Descripción" hint="Detalle del movimiento (opcional).">
            <Textarea
              name="descripcion"
              rows={3}
              placeholder="Capitaciones junio (6 HH∴) · Ayuda al Q∴H∴ … · Alquiler del templo…"
            />
            <ErrorMsg msgs={e?.descripcion} />
          </Field>

          <label className="mb-2 flex items-start gap-2 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3 text-sm">
            <input
              type="checkbox"
              name="es_beneficencia"
              value="1"
              defaultChecked={defaultBeneficencia}
              className="mt-0.5 size-4 accent-gold"
            />
            <span>
              <span className="font-medium text-foreground">
                Pertenece al Tronco de Beneficencia
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                Recaudaciones y ayudas fraternales del Tronco de la Viuda.
              </span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="gold" disabled={pending}>
              <Save className="size-4" />
              {pending ? "Guardando…" : "Registrar"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
