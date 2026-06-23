"use client";

/**
 * Capitación: monto por defecto del óbolo y periodicidad, con vista previa de
 * la proyección por periodicidad y la recaudación anual estimada.
 */
import { useActionState, useState } from "react";
import { Save, CheckCircle2, Coins, AlertTriangle, TrendingUp } from "lucide-react";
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
} from "@/components/ui";
import type { Miembro } from "@/lib/types";
import { formatBs } from "@/lib/format";
import { actualizarCapitacion, type FormState } from "./actions";
import {
  PERIODICIDADES,
  PERIODICIDAD_LABEL,
  montoSegunPeriodicidad,
  recaudacionAnualEstimada,
  validarCapitacion,
  type Periodicidad,
} from "./logic";

export function CapitacionForm({
  montoActual,
  miembros,
  puede,
}: {
  montoActual: number;
  miembros: Pick<Miembro, "estado">[];
  puede: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(actualizarCapitacion, {
    ok: false,
  });

  const [monto, setMonto] = useState(String(montoActual));
  const [periodicidad, setPeriodicidad] = useState<Periodicidad>("mensual");

  const montoNum = Number(monto);
  const valid = validarCapitacion({ monto, periodicidad });
  const activos = miembros.filter((m) => m.estado === "activo").length;
  const montoMostrado = Number.isFinite(montoNum) ? montoNum : 0;
  const porPeriodo = montoSegunPeriodicidad(montoMostrado, periodicidad);
  const anual = recaudacionAnualEstimada(montoMostrado, miembros);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Capitación</CardTitle>
        <CardDescription>
          Óbolo por defecto que se aplica al generar la capitación de los HH∴ desde Tesorería.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface-2/50 p-4">
            <div className="text-gold">
              <Coins size={26} />
            </div>
            <div>
              <p className="text-sm text-muted">
                Óbolo por hermano ({PERIODICIDAD_LABEL[periodicidad].toLowerCase()})
              </p>
              <p className="text-xl font-bold text-midnight">{formatBs(porPeriodo)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface-2/50 p-4">
            <div className="text-gold">
              <TrendingUp size={26} />
            </div>
            <div>
              <p className="text-sm text-muted">Recaudación anual estimada</p>
              <p className="text-xl font-bold text-midnight">{formatBs(anual)}</p>
              <p className="text-xs text-muted">
                {activos} {activos === 1 ? "hermano activo" : "hermanos activos"} × 12 meses
              </p>
            </div>
          </div>
        </div>

        <form action={action}>
          <fieldset disabled={!puede}>
            <div className="grid gap-x-5 sm:grid-cols-2">
              <Field label="Monto por defecto (Bs)" hint="Óbolo mensual base por hermano.">
                <Input
                  name="monto"
                  type="number"
                  min={0}
                  step="0.01"
                  defaultValue={montoActual}
                  onChange={(e) => setMonto(e.target.value)}
                  placeholder="150"
                  required
                />
              </Field>
              <Field label="Periodicidad">
                <Select
                  name="periodicidad"
                  defaultValue="mensual"
                  onChange={(e) => setPeriodicidad(e.target.value as Periodicidad)}
                >
                  {PERIODICIDADES.map((v) => (
                    <option key={v} value={v}>
                      {PERIODICIDAD_LABEL[v]}
                    </option>
                  ))}
                </Select>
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
                  {pending ? "Guardando…" : "Guardar capitación"}
                </Button>
              </div>
            ) : null}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}
