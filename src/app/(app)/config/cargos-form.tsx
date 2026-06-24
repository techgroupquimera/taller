"use client";

/**
 * Oficialidad por cuerpo: seleccionar un cuerpo, ver sus cargos y agregar/quitar
 * cargos (nombre). Solo es editable con atribuciones en "config".
 */
import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2, CheckCircle2, AlertTriangle, Award } from "lucide-react";
import {
  Button,
  Input,
  Select,
  Field,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  EmptyState,
} from "@/components/ui";
import type { CargoCuerpo, Cuerpo } from "@/lib/types";
import {
  agregarCargoCuerpo,
  quitarCargoCuerpo,
  type FormState,
} from "./actions";
import { ordenarCargos, ordenarCuerpos, validarCargoCuerpo } from "./logic";

export function CargosForm({
  cuerpos,
  cargos,
  puede,
}: {
  cuerpos: Cuerpo[];
  cargos: CargoCuerpo[];
  puede: boolean;
}) {
  const ordenados = useMemo(() => ordenarCuerpos(cuerpos), [cuerpos]);
  const primerCuerpo = ordenados[0]?.id ?? "";

  const [cuerpoSel, setCuerpoSel] = useState(primerCuerpo);
  const [nombre, setNombre] = useState("");

  const [agregarState, agregarAction, agregarPending] = useActionState<FormState, FormData>(
    agregarCargoCuerpo,
    { ok: false },
  );
  const [quitarState, quitarAction, quitarPending] = useActionState<FormState, FormData>(
    quitarCargoCuerpo,
    { ok: false },
  );

  const cargosCuerpo = useMemo(
    () => ordenarCargos(cargos.filter((c) => c.cuerpo_id === cuerpoSel)),
    [cargos, cuerpoSel],
  );
  const cuerpoActual = ordenados.find((c) => c.id === cuerpoSel);

  const valid = validarCargoCuerpo({ nombre, cuerpo_id: cuerpoSel });

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Oficialidad por cuerpo</CardTitle>
          <CardDescription>
            Seleccione un cuerpo para administrar los cargos de su oficialidad.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Field label="Cuerpo" className="mb-5">
            <Select value={cuerpoSel} onChange={(e) => setCuerpoSel(e.target.value)}>
              {ordenados.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </Field>

          {cargosCuerpo.length === 0 ? (
            <EmptyState
              icon={<Award size={28} />}
              title="Sin cargos definidos"
              description={`El cuerpo ${cuerpoActual?.nombre ?? ""} aún no tiene oficialidad cargada.`}
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH className="w-12">N°</TH>
                  <TH>Cargo</TH>
                  {puede ? <TH className="w-20 text-right">Acción</TH> : null}
                </TR>
              </THead>
              <TBody>
                {cargosCuerpo.map((c, i) => (
                  <TR key={c.id}>
                    <TD className="text-muted">{i + 1}</TD>
                    <TD className="font-medium text-midnight">{c.nombre}</TD>
                    {puede ? (
                      <TD className="text-right">
                        <form action={quitarAction} className="inline">
                          <input type="hidden" name="cargo_id" value={c.id} />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="sm"
                            disabled={quitarPending}
                            aria-label={`Quitar ${c.nombre}`}
                          >
                            <Trash2 size={15} className="text-danger" />
                          </Button>
                        </form>
                      </TD>
                    ) : null}
                  </TR>
                ))}
              </TBody>
            </Table>
          )}

          {quitarState.error ? (
            <p className="mt-3 text-sm text-danger">{quitarState.error}</p>
          ) : null}
          {quitarState.ok && quitarState.mensaje ? (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 size={15} />
              {quitarState.mensaje}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* ── Agregar cargo ── */}
      <Card>
        <CardHeader>
          <CardTitle>Agregar cargo</CardTitle>
          <CardDescription>
            Sume un cargo a la oficialidad del cuerpo seleccionado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={agregarAction}>
            <fieldset disabled={!puede}>
              <input type="hidden" name="cuerpo_id" value={cuerpoSel} />
              <Field label="Nombre del cargo">
                <Input
                  name="nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Inspector Litúrgico XIV"
                  required
                  minLength={2}
                />
              </Field>

              {!valid.ok ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-warning">
                  <AlertTriangle size={15} />
                  {valid.error}
                </p>
              ) : null}
              {agregarState.error ? (
                <p className="mb-3 text-sm text-danger">{agregarState.error}</p>
              ) : null}
              {agregarState.ok && agregarState.mensaje ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-success">
                  <CheckCircle2 size={15} />
                  {agregarState.mensaje}
                </p>
              ) : null}

              {puede ? (
                <div className="flex justify-end">
                  <Button type="submit" variant="gold" disabled={agregarPending || !valid.ok}>
                    <Plus size={16} />
                    {agregarPending ? "Agregando…" : "Agregar cargo"}
                  </Button>
                </div>
              ) : null}
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
