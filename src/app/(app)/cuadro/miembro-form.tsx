"use client";

/**
 * Formulario compartido para alta y edición de un hermano del cuadro.
 * Usa useActionState con la Server Action que se le pase (crear o actualizar).
 */
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  Field,
  Input,
  Select,
  Textarea,
  Button,
  Label,
} from "@/components/ui";
import {
  ESTADO_MIEMBRO_LABEL,
  GRADO_LABEL,
  CARGOS,
  type Miembro,
  type Oficio,
} from "@/lib/types";
import type { FormState } from "./actions";

const ESTADO_KEYS = Object.keys(ESTADO_MIEMBRO_LABEL) as (keyof typeof ESTADO_MIEMBRO_LABEL)[];

export function MiembroForm({
  action,
  miembro,
  oficioActivo,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  miembro?: Miembro;
  oficioActivo?: Oficio | null;
  submitLabel: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, { ok: false });

  return (
    <form action={formAction}>
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Identidad */}
        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              Datos del hermano
            </h3>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Nombres">
                <Input
                  name="nombres"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={miembro?.nombres ?? ""}
                  placeholder="Carlos Andrés"
                />
              </Field>
              <Field label="Apellidos">
                <Input
                  name="apellidos"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={miembro?.apellidos ?? ""}
                  placeholder="Ramírez Áñez"
                />
              </Field>
              <Field label="Cédula de identidad">
                <Input name="ci" defaultValue={miembro?.ci ?? ""} placeholder="0000000 SC" />
              </Field>
              <Field label="Matrícula nacional">
                <Input name="matricula" defaultValue={miembro?.matricula ?? ""} placeholder="GLB-0000" />
              </Field>
              <Field label="Profesión">
                <Input name="profesion" defaultValue={miembro?.profesion ?? ""} placeholder="Ingeniero Civil" />
              </Field>
              <Field label="Fecha de nacimiento">
                <Input type="date" name="fecha_nacimiento" defaultValue={miembro?.fecha_nacimiento ?? ""} />
              </Field>
              <Field label="Teléfono / WhatsApp" hint="Solo dígitos, opcionalmente con +.">
                <Input
                  name="telefono"
                  inputMode="tel"
                  pattern="\+?[\d\s-]{7,20}"
                  title="Use solo dígitos, espacios o el signo +."
                  defaultValue={miembro?.telefono ?? ""}
                  placeholder="+59170000000"
                />
              </Field>
              <Field label="Correo electrónico">
                <Input type="email" name="email" defaultValue={miembro?.email ?? ""} placeholder="hh@correo.bo" />
              </Field>
              <Field label="Dirección" className="sm:col-span-2">
                <Input name="direccion" defaultValue={miembro?.direccion ?? ""} placeholder="Av. ... , Santa Cruz" />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* Estado masónico */}
        <div className="flex flex-col gap-5">
          <Card>
            <CardContent className="pt-5">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
                Situación en el Taller
              </h3>
              <Field label="Grado">
                <Select name="grado" defaultValue={String(miembro?.grado ?? 1)}>
                  {[1, 2, 3].map((g) => (
                    <option key={g} value={g}>
                      {g}° — {GRADO_LABEL[g]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Estado">
                <Select name="estado" defaultValue={miembro?.estado ?? "activo"}>
                  {ESTADO_KEYS.map((e) => (
                    <option key={e} value={e}>
                      {ESTADO_MIEMBRO_LABEL[e]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Oficio / dignidad" hint="Se asigna como oficio activo del periodo.">
                <Select name="cargo" defaultValue={oficioActivo?.cargo ?? ""}>
                  <option value="">— Sin oficio —</option>
                  {CARGOS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Periodo del oficio" hint="Formato AAAA-AAAA.">
                <Input
                  name="periodo"
                  pattern="\d{4}-\d{4}"
                  title="Use el formato AAAA-AAAA, p.ej. 2025-2026."
                  defaultValue={oficioActivo?.periodo ?? "2025-2026"}
                  placeholder="2025-2026"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
                Fechas de grados
              </h3>
              <Field label="Iniciación (Aprendiz)">
                <Input type="date" name="fecha_iniciacion" defaultValue={miembro?.fecha_iniciacion ?? ""} />
              </Field>
              <Field label="Aumento de salario (Compañero)">
                <Input type="date" name="fecha_companero" defaultValue={miembro?.fecha_companero ?? ""} />
              </Field>
              <Field label="Exaltación (Maestro)">
                <Input type="date" name="fecha_maestro" defaultValue={miembro?.fecha_maestro ?? ""} />
              </Field>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardContent className="pt-5">
          <Label>Notas</Label>
          <Textarea name="notas" defaultValue={miembro?.notas ?? ""} placeholder="Observaciones reservadas del Secretario…" />
        </CardContent>
      </Card>

      {state.error ? (
        <p className="mt-4 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <div className="mt-6 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" variant="gold" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
