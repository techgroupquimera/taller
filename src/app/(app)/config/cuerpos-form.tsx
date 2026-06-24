"use client";

/**
 * Administración de la estructura del escocismo: cuerpos (con su grado tope) y
 * los talleres que cada cuerpo agrupa. Permite editar el nombre/grado tope de
 * un cuerpo y crear/editar talleres (nombre, número, cuerpo).
 *
 * Solo es editable si el usuario tiene atribuciones en "config".
 */
import { useActionState, useMemo, useState } from "react";
import {
  Save,
  Plus,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  Field,
  Badge,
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
import type { Cuerpo, Taller } from "@/lib/types";
import {
  actualizarCuerpo,
  guardarTaller,
  type FormState,
} from "./actions";
import {
  GRADOS_TOPE,
  gradoTopeLabel,
  nombreTallerCompleto,
  ordenarCuerpos,
  talleresDeCuerpo,
  validarCuerpo,
  validarTaller,
} from "./logic";

export function CuerposForm({
  cuerpos,
  talleres,
  puede,
}: {
  cuerpos: Cuerpo[];
  talleres: Taller[];
  puede: boolean;
}) {
  const ordenados = useMemo(() => ordenarCuerpos(cuerpos), [cuerpos]);
  const primerCuerpo = ordenados[0]?.id ?? "";

  // ── Edición de cuerpo ──
  const [cuerpoState, cuerpoAction, cuerpoPending] = useActionState<FormState, FormData>(
    actualizarCuerpo,
    { ok: false },
  );
  const [cuerpoSel, setCuerpoSel] = useState(primerCuerpo);
  const cuerpoActual = ordenados.find((c) => c.id === cuerpoSel) ?? ordenados[0];
  const [nombreCuerpo, setNombreCuerpo] = useState(cuerpoActual?.nombre ?? "");
  const [gradoTope, setGradoTope] = useState(
    cuerpoActual ? String(cuerpoActual.grado_tope) : "",
  );

  function elegirCuerpo(id: string) {
    setCuerpoSel(id);
    const c = ordenados.find((x) => x.id === id);
    setNombreCuerpo(c?.nombre ?? "");
    setGradoTope(c ? String(c.grado_tope) : "");
  }

  const validCuerpo = validarCuerpo({ nombre: nombreCuerpo, grado_tope: gradoTope });

  // ── Crear / editar taller ──
  const [tallerState, tallerAction, tallerPending] = useActionState<FormState, FormData>(
    guardarTaller,
    { ok: false },
  );
  const [tallerId, setTallerId] = useState<string>("");
  const [tallerNombre, setTallerNombre] = useState("");
  const [tallerNumero, setTallerNumero] = useState("");
  const [tallerCuerpo, setTallerCuerpo] = useState(primerCuerpo);

  function nuevoTaller() {
    setTallerId("");
    setTallerNombre("");
    setTallerNumero("");
    setTallerCuerpo(primerCuerpo);
  }

  function editarTaller(t: Taller) {
    setTallerId(t.id);
    setTallerNombre(t.nombre);
    setTallerNumero(t.numero != null ? String(t.numero) : "");
    setTallerCuerpo(t.cuerpo_id);
  }

  const validTaller = validarTaller({
    nombre: tallerNombre,
    numero: tallerNumero,
    cuerpo_id: tallerCuerpo,
  });

  return (
    <div className="space-y-5">
      {/* ── Cuerpos y sus talleres ── */}
      <Card>
        <CardHeader>
          <CardTitle>Cuerpos del escocismo</CardTitle>
          <CardDescription>
            Los ocho cuerpos del Supremo Consejo (IV–XXXIII) y los talleres que cada uno agrupa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ordenados.length === 0 ? (
            <EmptyState
              icon={<Building2 size={28} />}
              title="No hay cuerpos cargados"
              description="Aún no se ha definido la estructura del escocismo."
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Cuerpo</TH>
                  <TH>Grado tope</TH>
                  <TH>Talleres</TH>
                </TR>
              </THead>
              <TBody>
                {ordenados.map((c) => {
                  const suyos = talleresDeCuerpo(talleres, c.id);
                  return (
                    <TR key={c.id}>
                      <TD>
                        <p className="font-medium text-midnight">{c.nombre}</p>
                        {c.abreviatura ? (
                          <p className="text-xs text-muted">{c.abreviatura}</p>
                        ) : null}
                      </TD>
                      <TD>
                        <Badge tone="gold">{gradoTopeLabel(c.grado_tope)}</Badge>
                      </TD>
                      <TD>
                        {suyos.length === 0 ? (
                          <span className="text-sm text-muted">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {suyos.map((t) => (
                              <span
                                key={t.id}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2/60 px-2.5 py-0.5 text-xs"
                              >
                                {nombreTallerCompleto(t)}
                                {puede ? (
                                  <button
                                    type="button"
                                    onClick={() => editarTaller(t)}
                                    className="text-muted hover:text-gold"
                                    aria-label={`Editar ${t.nombre}`}
                                  >
                                    <Pencil size={12} />
                                  </button>
                                ) : null}
                              </span>
                            ))}
                          </div>
                        )}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* ── Editar cuerpo ── */}
      <Card>
        <CardHeader>
          <CardTitle>Editar cuerpo</CardTitle>
          <CardDescription>
            Ajuste el nombre y el grado tope de un cuerpo del escocismo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={cuerpoAction}>
            <fieldset disabled={!puede}>
              <input type="hidden" name="cuerpo_id" value={cuerpoSel} />
              <div className="grid gap-x-5 sm:grid-cols-2">
                <Field label="Cuerpo" className="sm:col-span-2">
                  <Select value={cuerpoSel} onChange={(e) => elegirCuerpo(e.target.value)}>
                    {ordenados.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Nombre" className="sm:col-span-2">
                  <Input
                    name="nombre"
                    value={nombreCuerpo}
                    onChange={(e) => setNombreCuerpo(e.target.value)}
                    placeholder="Respetable y Augusta Logia de Perfección"
                    required
                    minLength={2}
                  />
                </Field>

                <Field label="Grado tope" hint="Grado máximo que trabaja el cuerpo.">
                  <Select
                    name="grado_tope"
                    value={gradoTope}
                    onChange={(e) => setGradoTope(e.target.value)}
                  >
                    {GRADOS_TOPE.map((g) => (
                      <option key={g} value={g}>
                        {gradoTopeLabel(g)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              {!validCuerpo.ok ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-warning">
                  <AlertTriangle size={15} />
                  {validCuerpo.error}
                </p>
              ) : null}
              {cuerpoState.error ? (
                <p className="mb-3 text-sm text-danger">{cuerpoState.error}</p>
              ) : null}
              {cuerpoState.ok && cuerpoState.mensaje ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-success">
                  <CheckCircle2 size={15} />
                  {cuerpoState.mensaje}
                </p>
              ) : null}

              {puede ? (
                <div className="flex justify-end">
                  <Button type="submit" variant="gold" disabled={cuerpoPending || !validCuerpo.ok}>
                    <Save size={16} />
                    {cuerpoPending ? "Guardando…" : "Guardar cuerpo"}
                  </Button>
                </div>
              ) : null}
            </fieldset>
          </form>
        </CardContent>
      </Card>

      {/* ── Crear / editar taller ── */}
      <Card>
        <CardHeader>
          <CardTitle>{tallerId ? "Editar taller" : "Nuevo taller"}</CardTitle>
          <CardDescription>
            {tallerId
              ? "Modifique los datos del taller seleccionado."
              : "Cree un taller y asígnelo a un cuerpo del escocismo."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={tallerAction}>
            <fieldset disabled={!puede}>
              <input type="hidden" name="taller_id" value={tallerId} />
              <div className="grid gap-x-5 sm:grid-cols-2">
                <Field label="Nombre">
                  <Input
                    name="nombre"
                    value={tallerNombre}
                    onChange={(e) => setTallerNombre(e.target.value)}
                    placeholder="Lealtad"
                    required
                    minLength={2}
                  />
                </Field>

                <Field label="Número" hint="Opcional.">
                  <Input
                    name="numero"
                    type="number"
                    min={0}
                    value={tallerNumero}
                    onChange={(e) => setTallerNumero(e.target.value)}
                    placeholder="1"
                  />
                </Field>

                <Field label="Cuerpo" className="sm:col-span-2">
                  <Select
                    name="cuerpo_id"
                    value={tallerCuerpo}
                    onChange={(e) => setTallerCuerpo(e.target.value)}
                  >
                    {ordenados.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              {!validTaller.ok ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-warning">
                  <AlertTriangle size={15} />
                  {validTaller.error}
                </p>
              ) : null}
              {tallerState.error ? (
                <p className="mb-3 text-sm text-danger">{tallerState.error}</p>
              ) : null}
              {tallerState.ok && tallerState.mensaje ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-success">
                  <CheckCircle2 size={15} />
                  {tallerState.mensaje}
                </p>
              ) : null}

              {puede ? (
                <div className="flex justify-end gap-2">
                  {tallerId ? (
                    <Button type="button" variant="ghost" onClick={nuevoTaller}>
                      <Plus size={16} />
                      Nuevo
                    </Button>
                  ) : null}
                  <Button type="submit" variant="gold" disabled={tallerPending || !validTaller.ok}>
                    <Save size={16} />
                    {tallerPending ? "Guardando…" : tallerId ? "Guardar taller" : "Crear taller"}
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
