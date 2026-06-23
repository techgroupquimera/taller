"use client";

/**
 * Formulario para que el hermano edite SUS PROPIOS datos de contacto.
 * Se despliega en un Dialog desde la ficha de perfil.
 */
import { useActionState, useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import {
  Dialog,
  Button,
  Field,
  Input,
} from "@/components/ui";
import type { Miembro } from "@/lib/types";
import { actualizarMiContacto, type FormState } from "./actions";

export function ContactoForm({ miembro }: { miembro: Miembro }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    actualizarMiContacto,
    { ok: false },
  );

  // Al guardar con éxito, cierra el diálogo.
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state.ok]);

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Pencil size={15} />
        Editar contacto
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Editar mis datos de contacto"
      >
        <form action={formAction} className="space-y-1">
          <p className="mb-4 text-sm text-muted">
            Mantenga actualizados sus datos para las citaciones y comunicaciones
            fraternales del Taller.
          </p>

          <Field label="Teléfono / WhatsApp" hint="Formato internacional, p. ej. +59170000000.">
            <Input
              name="telefono"
              defaultValue={miembro.telefono ?? ""}
              placeholder="+59170000000"
              inputMode="tel"
            />
          </Field>
          <Field label="Correo electrónico">
            <Input
              type="email"
              name="email"
              defaultValue={miembro.email ?? ""}
              placeholder="hermano@correo.bo"
            />
          </Field>
          <Field label="Profesión">
            <Input
              name="profesion"
              defaultValue={miembro.profesion ?? ""}
              placeholder="Ingeniero Civil"
            />
          </Field>
          <Field label="Dirección">
            <Input
              name="direccion"
              defaultValue={miembro.direccion ?? ""}
              placeholder="Av. … , Santa Cruz de la Sierra"
            />
          </Field>

          {state.error ? (
            <p className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">
              {state.error}
            </p>
          ) : null}

          <div className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="gold" disabled={pending}>
              {pending ? "Guardando…" : "Guardar cambios"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
