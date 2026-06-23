"use client";

/**
 * Formulario de edición de los datos de la Resp∴ Log∴ con vista previa del
 * branding (color institucional + nombre) en tiempo real.
 * Solo se renderiza editable si el usuario tiene atribuciones en "config".
 */
import { useActionState, useState } from "react";
import { Save, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  Button,
  Input,
  Field,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";
import type { Logia } from "@/lib/types";
import { actualizarLogia, type FormState } from "./actions";
import {
  COLOR_POR_DEFECTO,
  colorEfectivo,
  esColorHexValido,
  inicialesLogia,
  nombreLogiaCompleto,
  textoSobre,
  validarLogia,
} from "./logic";

export function LogiaForm({ logia, puede }: { logia: Logia; puede: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(actualizarLogia, {
    ok: false,
  });

  // Estado local solo para alimentar la vista previa en vivo.
  const [nombre, setNombre] = useState(logia.nombre ?? "");
  const [numero, setNumero] = useState(logia.numero != null ? String(logia.numero) : "");
  const [color, setColor] = useState(logia.color_primario ?? COLOR_POR_DEFECTO);
  const [lema, setLema] = useState(logia.lema ?? "");

  const colorOk = esColorHexValido(color);
  const colorFondo = colorEfectivo(color);
  const colorTexto = textoSobre(colorFondo);
  const nombreCompleto = nombreLogiaCompleto({
    nombre: nombre.trim() || "Logia",
    numero: numero.trim() ? Number(numero) : null,
  });
  const monograma = inicialesLogia(nombre || "L") || "L";

  // Validación cliente en vivo (espejo de la del servidor, pura).
  const valid = validarLogia({ nombre, numero, oriente: "ok", rito: "ok", color_primario: color });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la Logia</CardTitle>
        <CardDescription>
          Identidad de la Resp∴ Log∴ — figura en certificados, planchas y el portal público.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* ── Vista previa del branding ── */}
        <div
          className="mb-5 flex items-center gap-4 rounded-[var(--radius)] border border-border p-4"
          style={{ backgroundColor: colorFondo, color: colorTexto }}
        >
          <span
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold ring-2"
            style={{
              backgroundColor: colorTexto === "#ffffff" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
              color: colorTexto,
              boxShadow: `0 0 0 2px ${colorTexto === "#ffffff" ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.15)"}`,
            }}
          >
            {monograma}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest opacity-80">Resp∴ Log∴</p>
            <p className="truncate text-lg font-semibold">{nombreCompleto}</p>
            {lema.trim() ? (
              <p className="truncate text-sm italic opacity-90">«{lema.trim()}»</p>
            ) : (
              <p className="text-sm opacity-70">Vista previa del branding</p>
            )}
          </div>
        </div>

        <form action={action}>
          <fieldset disabled={!puede} className="space-y-0">
            <div className="grid gap-x-5 sm:grid-cols-2">
              <Field label="Nombre" className="sm:col-span-2">
                <Input
                  name="nombre"
                  defaultValue={logia.nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Luz del Oriente"
                  required
                  minLength={2}
                />
              </Field>

              <Field label="Número">
                <Input
                  name="numero"
                  type="number"
                  min={0}
                  defaultValue={logia.numero ?? ""}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="7"
                />
              </Field>

              <Field label="Rito">
                <Input name="rito" defaultValue={logia.rito} placeholder="REAA" required minLength={2} />
              </Field>

              <Field label="Oriente">
                <Input
                  name="oriente"
                  defaultValue={logia.oriente}
                  placeholder="Santa Cruz de la Sierra"
                  required
                  minLength={2}
                />
              </Field>

              <Field label="Valle">
                <Input name="valle" defaultValue={logia.valle ?? ""} placeholder="Santa Cruz" />
              </Field>

              <Field label="Potencia" className="sm:col-span-2">
                <Input
                  name="potencia"
                  defaultValue={logia.potencia ?? ""}
                  placeholder="Gran Logia de Bolivia"
                />
              </Field>

              <Field label="Fundación" hint="Fecha de fundación de la Logia.">
                <Input name="fundacion" type="date" defaultValue={logia.fundacion ?? ""} />
              </Field>

              <Field
                label="Color primario"
                hint={
                  colorOk
                    ? "Color institucional (#RRGGBB)."
                    : "Formato inválido: use #RRGGBB."
                }
              >
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Selector de color"
                    name="color_primario"
                    value={colorOk ? color : COLOR_POR_DEFECTO}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-[var(--radius)] border border-border bg-surface p-1"
                  />
                  <Input
                    aria-label="Código hexadecimal del color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder={COLOR_POR_DEFECTO}
                    className={`w-32 font-mono ${colorOk ? "" : "border-danger"}`}
                  />
                </div>
              </Field>

              <Field label="Lema" className="sm:col-span-2" hint="Divisa de la Logia.">
                <Input
                  name="lema"
                  defaultValue={logia.lema ?? ""}
                  onChange={(e) => setLema(e.target.value)}
                  placeholder="Ciencia, Justicia, Trabajo"
                />
              </Field>
            </div>

            {!valid.ok ? (
              <p className="mb-3 flex items-center gap-1.5 text-sm text-warning">
                <AlertTriangle size={15} />
                {valid.error}
              </p>
            ) : null}
            {state.error ? <p className="mb-3 text-sm text-danger">{state.error}</p> : null}
            {state.ok && state.mensaje ? (
              <p className="mb-3 flex items-center gap-1.5 text-sm text-success">
                <CheckCircle2 size={15} />
                {state.mensaje}
              </p>
            ) : null}

            {puede ? (
              <div className="flex justify-end">
                <Button type="submit" variant="gold" disabled={pending || !valid.ok}>
                  <Save size={16} />
                  {pending ? "Guardando…" : "Guardar cambios"}
                </Button>
              </div>
            ) : null}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}
