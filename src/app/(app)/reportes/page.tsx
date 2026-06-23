/**
 * Reportes y exportes — Resp∴ Log∴ "Luz del Oriente" N° 7.
 *
 * Server Component async. Muestra un panel con los reportes disponibles y,
 * cuando se selecciona uno (?ver=…), renderiza su vista imprimible con
 * encabezado de la Logia, datos reales del repo, botón de impresión y enlace
 * "Exportar CSV" que apunta al Route Handler correspondiente.
 *
 * Los estilos de impresión se incluyen acotados a este módulo (no se edita
 * globals.css): al imprimir solo se ve la hoja del reporte.
 */
import {
  BarChart3,
  CalendarCheck2,
  Coins,
  Download,
  FileSpreadsheet,
  Gavel,
  ScrollText,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  ButtonLink,
  Button,
  Badge,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Input,
  Select,
  Label,
  EmptyState,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { logia as logiaDemo } from "@/lib/data/seed";
import {
  formatBs,
  formatFecha,
  formatPeriodo,
  gradoLabel,
  nombreCompleto,
} from "@/lib/format";
import {
  ESTADO_MIEMBRO_LABEL,
  ESTADO_OBOLO_LABEL,
  ESTADO_PLANCHA_LABEL,
  TIPO_TENIDA_LABEL,
  type Logia,
} from "@/lib/types";
import {
  ASIS_TEXTO,
  getCuadroAsistencia,
  getCuadroOficiales,
  getEstadoTesoreria,
  getMorosos,
  getResumenMembresia,
  getResumenPlanchas,
  simboloAsistencia,
} from "./_lib";
import {
  esFechaValida,
  esPeriodoValido,
  pct,
  type RangoFechas,
} from "./logic";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

type Vista =
  | "asistencia"
  | "tesoreria"
  | "morosos"
  | "membresia"
  | "planchas"
  | "oficiales";

const VISTAS: Vista[] = [
  "asistencia",
  "tesoreria",
  "morosos",
  "membresia",
  "planchas",
  "oficiales",
];

type Search = {
  ver?: string;
  periodo?: string;
  desde?: string;
  hasta?: string;
};

/** Lee un rango de fechas saneado desde los searchParams. */
function leerRango(sp: Search): RangoFechas {
  return {
    desde: esFechaValida(sp.desde) ? sp.desde : null,
    hasta: esFechaValida(sp.hasta) ? sp.hasta : null,
  };
}

/* ───────────────────────── Encabezado de hoja ───────────────────────── */

async function getLogia(): Promise<Logia> {
  const ls = await repo.list<Logia>("logia");
  return ls[0] ?? logiaDemo;
}

function HojaHeader({
  logia,
  titulo,
  subtitulo,
}: {
  logia: Logia;
  titulo: string;
  subtitulo?: string;
}) {
  return (
    <header className="mb-5 border-b border-border pb-4">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">
        Resp∴ Log∴ Simb∴ {logia.rito}
      </p>
      <h2 className="mt-1 text-xl font-bold text-midnight">
        {logia.nombre}
        {logia.numero ? ` N° ${logia.numero}` : ""}
      </h2>
      <p className="text-sm text-muted">
        Or∴ de {logia.oriente}
        {logia.potencia ? ` · ${logia.potencia}` : ""}
      </p>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-midnight">{titulo}</h3>
        <p className="text-xs text-muted">
          Emitido el {formatFecha(new Date())}
        </p>
      </div>
      {subtitulo ? <p className="mt-0.5 text-sm text-muted">{subtitulo}</p> : null}
    </header>
  );
}

function BarraVista({
  csvHref,
  volverActivo = true,
}: {
  csvHref?: string;
  volverActivo?: boolean;
}) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2">
      {volverActivo ? (
        <ButtonLink href="/reportes" variant="ghost" size="sm">
          ← Volver a reportes
        </ButtonLink>
      ) : null}
      <div className="ml-auto flex items-center gap-2">
        {csvHref ? (
          <ButtonLink href={csvHref} variant="secondary" size="sm" prefetch={false}>
            <Download className="size-4" />
            Exportar CSV
          </ButtonLink>
        ) : null}
        <PrintButton />
      </div>
    </div>
  );
}

/* ───────────────────── Filtros (forms GET, sin JS) ───────────────────── */

/** Construye un querystring conservando `ver` y los parámetros dados. */
function qs(params: Record<string, string | undefined>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) u.set(k, v);
  const s = u.toString();
  return s ? `?${s}` : "";
}

/** Filtro por rango de fechas (asistencia, planchas). */
function FiltroRango({
  ver,
  rango,
}: {
  ver: Vista;
  rango: RangoFechas;
}) {
  return (
    <form
      method="get"
      action="/reportes"
      className="no-print mb-4 flex flex-wrap items-end gap-3 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3"
    >
      <input type="hidden" name="ver" value={ver} />
      <div>
        <Label htmlFor="desde">Desde</Label>
        <Input
          id="desde"
          type="date"
          name="desde"
          defaultValue={rango.desde ?? ""}
          className="h-9"
        />
      </div>
      <div>
        <Label htmlFor="hasta">Hasta</Label>
        <Input
          id="hasta"
          type="date"
          name="hasta"
          defaultValue={rango.hasta ?? ""}
          className="h-9"
        />
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Aplicar filtro
      </Button>
      {rango.desde || rango.hasta ? (
        <ButtonLink href={`/reportes?ver=${ver}`} variant="ghost" size="sm">
          Limpiar
        </ButtonLink>
      ) : null}
    </form>
  );
}

/** Filtro por periodo mensual "YYYY-MM" (tesorería). */
function FiltroPeriodoMes({
  ver,
  periodo,
}: {
  ver: Vista;
  periodo: string;
}) {
  return (
    <form
      method="get"
      action="/reportes"
      className="no-print mb-4 flex flex-wrap items-end gap-3 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3"
    >
      <input type="hidden" name="ver" value={ver} />
      <div>
        <Label htmlFor="periodo">Periodo (mes)</Label>
        <Input
          id="periodo"
          type="month"
          name="periodo"
          defaultValue={periodo}
          className="h-9"
        />
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Ver periodo
      </Button>
    </form>
  );
}

/** Filtro por periodo de gestión (oficiales). */
function FiltroPeriodoGestion({
  ver,
  periodos,
  seleccion,
}: {
  ver: Vista;
  periodos: string[];
  seleccion: string;
}) {
  return (
    <form
      method="get"
      action="/reportes"
      className="no-print mb-4 flex flex-wrap items-end gap-3 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3"
    >
      <input type="hidden" name="ver" value={ver} />
      <div>
        <Label htmlFor="periodo">Periodo de gestión</Label>
        <Select
          id="periodo"
          name="periodo"
          defaultValue={seleccion}
          className="h-9"
        >
          <option value="todos">Todos los periodos</option>
          {periodos.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Ver gestión
      </Button>
    </form>
  );
}

/* ───────────── Vista: Cuadro de asistencia ───────────── */

async function VistaAsistencia({
  logia,
  rango,
}: {
  logia: Logia;
  rango: RangoFechas;
}) {
  const c = await getCuadroAsistencia(rango);
  const csvHref = `/reportes/asistencia${qs({
    desde: rango.desde ?? undefined,
    hasta: rango.hasta ?? undefined,
  })}`;

  return (
    <>
      <BarraVista csvHref={csvHref} />
      <FiltroRango ver="asistencia" rango={rango} />
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Cuadro de asistencia a tenidas"
          subtitulo="Matriz de HH∴ por tenidas realizadas · • presente · j justificado · — ausente"
        />
        {c.tenidas.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck2 className="size-8" />}
            title="Aún no hay tenidas realizadas"
            description="El cuadro de asistencia se construye con las tenidas marcadas como realizadas."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="sticky left-0 bg-surface">Hermano</TH>
                <TH>Grado</TH>
                {c.tenidas.map((t) => (
                  <TH key={t.id} className="text-center whitespace-nowrap">
                    <span className="block">{formatFecha(t.fecha)}</span>
                    <span className="block text-[10px] font-normal normal-case text-muted">
                      {TIPO_TENIDA_LABEL[t.tipo]} · {gradoLabel(t.grado)}
                    </span>
                  </TH>
                ))}
                <TH className="text-center">Pres.</TH>
              </TR>
            </THead>
            <TBody>
              {c.miembros.map((m) => {
                const fila = c.matriz.get(m.id);
                const pres = c.totalPorMiembro.get(m.id) ?? 0;
                return (
                  <TR key={m.id}>
                    <TD className="sticky left-0 bg-surface font-medium text-midnight">
                      {nombreCompleto(m)}
                    </TD>
                    <TD className="text-muted">{gradoLabel(m.grado)}</TD>
                    {c.tenidas.map((t) => {
                      const est = fila?.get(t.id);
                      const cls =
                        est === "presente"
                          ? "text-success"
                          : est === "justificado"
                          ? "text-warning"
                          : est === "ausente"
                          ? "text-danger"
                          : "text-muted/50";
                      return (
                        <TD
                          key={t.id}
                          className={`text-center ${cls}`}
                          title={est ? ASIS_TEXTO[est] : "Sin registro"}
                        >
                          {simboloAsistencia(est)}
                        </TD>
                      );
                    })}
                    <TD className="text-center font-semibold text-midnight">
                      {pres}/{c.tenidas.length}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
            <tfoot>
              <TR className="border-t-2 border-border font-medium">
                <TD className="sticky left-0 bg-surface text-muted">
                  Presentes por tenida
                </TD>
                <TD />
                {c.tenidas.map((t) => (
                  <TD key={t.id} className="text-center text-midnight">
                    {c.totalPorTenida.get(t.id) ?? 0}
                  </TD>
                ))}
                <TD className="text-center">—</TD>
              </TR>
            </tfoot>
          </Table>
        )}
        <PieHoja />
      </Card>
    </>
  );
}

/* ───────────── Vista: Estado de tesorería ───────────── */

async function VistaTesoreria({
  logia,
  periodo,
}: {
  logia: Logia;
  periodo?: string;
}) {
  const e = await getEstadoTesoreria(periodo);
  const csvHref = `/reportes/tesoreria${qs({ periodo: e.periodo })}`;

  return (
    <>
      <BarraVista csvHref={csvHref} />
      <FiltroPeriodoMes ver="tesoreria" periodo={e.periodo} />
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Estado de tesorería por categoría"
          subtitulo={`Periodo de ${formatPeriodo(e.periodo)} · montos en Bs`}
        />

        <div className="no-print mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Ingresos del periodo"
            value={formatBs(e.totalIngresos)}
            tone="success"
          />
          <StatCard
            label="Egresos del periodo"
            value={formatBs(e.totalEgresos)}
            tone="danger"
          />
          <StatCard
            label="Saldo del periodo"
            value={formatBs(e.saldo)}
            tone={e.saldo >= 0 ? "gold" : "danger"}
          />
        </div>

        {e.lineas.length === 0 ? (
          <EmptyState
            icon={<Coins className="size-8" />}
            title="Sin movimientos en el periodo"
            description="No se registraron ingresos ni egresos para este periodo."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Categoría</TH>
                <TH className="text-right">Ingresos</TH>
                <TH className="text-right">Egresos</TH>
                <TH className="text-right">Neto</TH>
              </TR>
            </THead>
            <TBody>
              {e.lineas.map((l) => (
                <TR key={l.categoria}>
                  <TD className="font-medium text-midnight">{l.categoria}</TD>
                  <TD className="text-right text-success">
                    {l.ingresos ? formatBs(l.ingresos) : "—"}
                  </TD>
                  <TD className="text-right text-danger">
                    {l.egresos ? formatBs(l.egresos) : "—"}
                  </TD>
                  <TD
                    className={`text-right font-medium ${
                      l.neto >= 0 ? "text-midnight" : "text-danger"
                    }`}
                  >
                    {formatBs(l.neto)}
                  </TD>
                </TR>
              ))}
            </TBody>
            <tfoot>
              <TR className="border-t-2 border-border font-semibold">
                <TD className="text-midnight">Total general</TD>
                <TD className="text-right text-success">
                  {formatBs(e.totalIngresos)}
                </TD>
                <TD className="text-right text-danger">
                  {formatBs(e.totalEgresos)}
                </TD>
                <TD
                  className={`text-right ${
                    e.saldo >= 0 ? "text-midnight" : "text-danger"
                  }`}
                >
                  {formatBs(e.saldo)}
                </TD>
              </TR>
            </tfoot>
          </Table>
        )}

        {e.beneficenciaIngresos || e.beneficenciaEgresos ? (
          <p className="mt-4 text-xs text-muted">
            Incluye Tronco de Beneficencia: recaudado {formatBs(e.beneficenciaIngresos)},
            entregado en ayudas {formatBs(e.beneficenciaEgresos)}.
          </p>
        ) : null}
        <PieHoja firma="V°B° del Tesorero" />
      </Card>
    </>
  );
}

/* ───────────── Vista: Hermanos en mora ───────────── */

async function VistaMorosos({ logia }: { logia: Logia }) {
  const r = await getMorosos();

  return (
    <>
      <BarraVista csvHref="/reportes/morosos" />
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Hermanos en mora de capitación"
          subtitulo="Óbolos en mora o pendientes vencidos · montos en Bs"
        />

        {r.lineas.length === 0 ? (
          <EmptyState
            icon={<Coins className="size-8" />}
            title="No hay HH∴ en mora"
            description="Todos los hermanos se encuentran al día con sus óbolos. ¡Enhorabuena!"
          />
        ) : (
          <>
            <div className="no-print mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatCard
                label="Hermanos en mora"
                value={r.hermanosEnMora}
                tone="warning"
              />
              <StatCard
                label="Total adeudado"
                value={formatBs(r.totalAdeudado)}
                tone="danger"
              />
            </div>
            <Table>
              <THead>
                <TR>
                  <TH>Hermano</TH>
                  <TH>Grado</TH>
                  <TH>Periodos en deuda</TH>
                  <TH className="text-right">Total adeudado</TH>
                </TR>
              </THead>
              <TBody>
                {r.lineas.map((l) => (
                  <TR key={l.miembro.id}>
                    <TD className="font-medium text-midnight">
                      {nombreCompleto(l.miembro)}
                      {l.miembro.telefono ? (
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          {l.miembro.telefono}
                        </span>
                      ) : null}
                    </TD>
                    <TD className="text-muted">{gradoLabel(l.miembro.grado)}</TD>
                    <TD>
                      <span className="flex flex-wrap gap-1">
                        {l.obolos.map((o) => (
                          <Badge
                            key={o.id}
                            tone={o.estado === "mora" ? "danger" : "warning"}
                          >
                            {formatPeriodo(o.periodo)} ·{" "}
                            {ESTADO_OBOLO_LABEL[o.estado]}
                          </Badge>
                        ))}
                      </span>
                    </TD>
                    <TD className="text-right font-semibold text-danger">
                      {formatBs(l.total)}
                    </TD>
                  </TR>
                ))}
              </TBody>
              <tfoot>
                <TR className="border-t-2 border-border font-semibold">
                  <TD className="text-midnight" colSpan={3}>
                    Total adeudado al Taller
                  </TD>
                  <TD className="text-right text-danger">
                    {formatBs(r.totalAdeudado)}
                  </TD>
                </TR>
              </tfoot>
            </Table>
          </>
        )}
        <PieHoja firma="V°B° del Tesorero" />
      </Card>
    </>
  );
}

/* ───────────── Vista: Resumen de membresía ───────────── */

async function VistaMembresia({ logia }: { logia: Logia }) {
  const r = await getResumenMembresia();

  return (
    <>
      <BarraVista csvHref="/reportes/membresia" />
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Resumen de membresía"
          subtitulo="Cuadro lógico por grado y estado"
        />

        <div className="no-print mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total en el cuadro" value={r.total} tone="info" />
          <StatCard label="Activos" value={r.activos} tone="success" />
          {r.porGrado.map((g) => (
            <StatCard
              key={g.grado}
              label={g.label}
              value={g.total}
              tone="neutral"
            />
          ))}
        </div>

        {r.total === 0 ? (
          <EmptyState
            icon={<Users className="size-8" />}
            title="Aún no hay HH∴ registrados"
            description="El resumen de membresía se construye con el cuadro de la Logia."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Grado</TH>
                {r.estados.map((e) => (
                  <TH key={e} className="text-center">
                    {ESTADO_MIEMBRO_LABEL[e]}
                  </TH>
                ))}
                <TH className="text-center">Total</TH>
              </TR>
            </THead>
            <TBody>
              {r.grados.map((g) => {
                const fila = r.cruce.get(g);
                const total = r.estados.reduce(
                  (s, e) => s + (fila?.get(e) ?? 0),
                  0
                );
                return (
                  <TR key={g}>
                    <TD className="font-medium text-midnight">
                      {gradoLabel(g)}
                    </TD>
                    {r.estados.map((e) => {
                      const v = fila?.get(e) ?? 0;
                      return (
                        <TD
                          key={e}
                          className={`text-center ${
                            v ? "text-foreground" : "text-muted/40"
                          }`}
                        >
                          {v || "—"}
                        </TD>
                      );
                    })}
                    <TD className="text-center font-semibold text-midnight">
                      {total}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
            <tfoot>
              <TR className="border-t-2 border-border font-semibold">
                <TD className="text-midnight">Total</TD>
                {r.estados.map((e) => {
                  let s = 0;
                  for (const g of r.grados) s += r.cruce.get(g)?.get(e) ?? 0;
                  return (
                    <TD key={e} className="text-center text-midnight">
                      {s}
                    </TD>
                  );
                })}
                <TD className="text-center text-midnight">{r.total}</TD>
              </TR>
            </tfoot>
          </Table>
        )}
        <PieHoja firma="V°B° del Secretario" />
      </Card>
    </>
  );
}

/* ───────────── Vista: Registro de planchas / trabajos ───────────── */

async function VistaPlanchas({
  logia,
  rango,
}: {
  logia: Logia;
  rango: RangoFechas;
}) {
  const r = await getResumenPlanchas(rango);
  const csvHref = `/reportes/planchas${qs({
    desde: rango.desde ?? undefined,
    hasta: rango.hasta ?? undefined,
  })}`;

  return (
    <>
      <BarraVista csvHref={csvHref} />
      <FiltroRango ver="planchas" rango={rango} />
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Registro de planchas y trabajos"
          subtitulo="Trabajos de arquitectura por estado, grado y autor"
        />

        {r.total === 0 ? (
          <EmptyState
            icon={<ScrollText className="size-8" />}
            title="No hay planchas en el rango"
            description="Aún no se registran trabajos de arquitectura para el periodo seleccionado."
          />
        ) : (
          <>
            <div className="no-print mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard label="Total de planchas" value={r.total} tone="info" />
              {r.porEstado.map((e) => (
                <StatCard
                  key={e.estado}
                  label={e.label}
                  value={e.total}
                  tone={
                    e.estado === "aprobada"
                      ? "success"
                      : e.estado === "presentada"
                      ? "gold"
                      : "neutral"
                  }
                />
              ))}
            </div>
            <Table>
              <THead>
                <TR>
                  <TH>Título</TH>
                  <TH>Autor</TH>
                  <TH>Grado</TH>
                  <TH>Tema</TH>
                  <TH>Estado</TH>
                  <TH>Fecha</TH>
                </TR>
              </THead>
              <TBody>
                {r.lineas.map((l) => (
                  <TR key={l.plancha.id}>
                    <TD className="font-medium text-midnight">
                      {l.plancha.titulo}
                      {l.plancha.resumen ? (
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          {l.plancha.resumen}
                        </span>
                      ) : null}
                    </TD>
                    <TD>{l.autor}</TD>
                    <TD className="text-muted">{gradoLabel(l.plancha.grado)}</TD>
                    <TD className="text-muted">{l.plancha.tema ?? "—"}</TD>
                    <TD>
                      <Badge
                        tone={
                          l.plancha.estado === "aprobada"
                            ? "success"
                            : l.plancha.estado === "presentada"
                            ? "gold"
                            : l.plancha.estado === "archivada"
                            ? "neutral"
                            : "warning"
                        }
                      >
                        {ESTADO_PLANCHA_LABEL[l.plancha.estado]}
                      </Badge>
                    </TD>
                    <TD className="whitespace-nowrap text-muted">
                      {l.plancha.fecha ? formatFecha(l.plancha.fecha) : "—"}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </>
        )}
        <PieHoja firma="V°B° del Orador" />
      </Card>
    </>
  );
}

/* ───────────── Vista: Cuadro de oficiales ───────────── */

async function VistaOficiales({
  logia,
  periodo,
}: {
  logia: Logia;
  periodo?: string | null;
}) {
  const c = await getCuadroOficiales(periodo);
  const seleccion = c.periodo ?? "todos";
  const csvHref = `/reportes/oficiales${qs({ periodo: seleccion })}`;

  return (
    <>
      <BarraVista csvHref={csvHref} />
      {c.periodos.length > 0 ? (
        <FiltroPeriodoGestion
          ver="oficiales"
          periodos={c.periodos}
          seleccion={seleccion}
        />
      ) : null}
      <Card className="hoja p-6">
        <HojaHeader
          logia={logia}
          titulo="Cuadro de oficiales y dignidades"
          subtitulo={
            c.periodo
              ? `Gestión ${c.periodo}`
              : "Todas las gestiones registradas"
          }
        />

        {c.totalCargos === 0 ? (
          <EmptyState
            icon={<Gavel className="size-8" />}
            title="Sin oficiales registrados"
            description="Aún no se ha registrado el cuadro de oficiales para esta gestión."
          />
        ) : (
          <>
            <div className="no-print mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatCard label="Cargos" value={c.totalCargos} tone="info" />
              <StatCard
                label="HH∴ con cargo"
                value={c.totalHermanos}
                tone="gold"
              />
              <StatCard
                label="Cobertura"
                value={`${pct(c.totalHermanos, c.totalCargos)}%`}
                hint="HH∴ distintos sobre cargos"
                tone="neutral"
              />
            </div>
            <Table>
              <THead>
                <TR>
                  <TH>Cargo</TH>
                  <TH>Hermano</TH>
                  <TH>Grado</TH>
                  <TH>Periodo</TH>
                  <TH className="text-center">Vigente</TH>
                </TR>
              </THead>
              <TBody>
                {c.lineas.map((l) => (
                  <TR key={l.oficio.id}>
                    <TD className="font-medium text-midnight">
                      {l.oficio.cargo}
                    </TD>
                    <TD>{l.miembro ? nombreCompleto(l.miembro) : "—"}</TD>
                    <TD className="text-muted">
                      {l.miembro ? gradoLabel(l.miembro.grado) : "—"}
                    </TD>
                    <TD className="text-muted">{l.oficio.periodo}</TD>
                    <TD className="text-center">
                      {l.oficio.activo ? (
                        <Badge tone="success">Vigente</Badge>
                      ) : (
                        <Badge tone="neutral">Concluido</Badge>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </>
        )}
        <PieHoja firma="V°B° del Secretario" />
      </Card>
    </>
  );
}

/* ───────────── Pie de hoja imprimible ───────────── */

function PieHoja({ firma }: { firma?: string }) {
  return (
    <div className="mt-10 hidden items-end justify-between gap-8 print:flex">
      <div className="text-xs text-muted">
        <p>Documento generado por Taller — gestión del Or∴</p>
        <p>S∴F∴U∴</p>
      </div>
      {firma ? (
        <div className="text-center">
          <div className="mb-1 h-px w-48 border-b border-foreground" />
          <p className="text-xs text-muted">{firma}</p>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────── Panel de tarjetas ───────────── */

const TARJETAS: {
  ver: Vista;
  titulo: string;
  descripcion: string;
  csv: string;
  icon: React.ReactNode;
}[] = [
  {
    ver: "asistencia",
    titulo: "Cuadro de asistencia",
    descripcion:
      "Matriz de HH∴ por tenidas realizadas, con presencias, justificaciones y ausencias.",
    csv: "/reportes/asistencia",
    icon: <CalendarCheck2 className="size-6" />,
  },
  {
    ver: "tesoreria",
    titulo: "Estado de tesorería",
    descripcion:
      "Ingresos y egresos por categoría del periodo, con saldo y Tronco de Beneficencia.",
    csv: "/reportes/tesoreria",
    icon: <Coins className="size-6" />,
  },
  {
    ver: "morosos",
    titulo: "Hermanos en mora",
    descripcion:
      "HH∴ con óbolos en mora o pendientes vencidos y el total adeudado al Taller.",
    csv: "/reportes/morosos",
    icon: <TriangleAlert className="size-6" />,
  },
  {
    ver: "membresia",
    titulo: "Resumen de membresía",
    descripcion:
      "Cuadro cruzado de los HH∴ por grado y estado, con activos y totales.",
    csv: "/reportes/membresia",
    icon: <Users className="size-6" />,
  },
  {
    ver: "planchas",
    titulo: "Registro de planchas",
    descripcion:
      "Trabajos de arquitectura por estado, grado y autor, con filtro por rango de fechas.",
    csv: "/reportes/planchas",
    icon: <ScrollText className="size-6" />,
  },
  {
    ver: "oficiales",
    titulo: "Cuadro de oficiales",
    descripcion:
      "Dignidades y oficios del Taller por gestión, con los HH∴ que ocupan cada cargo.",
    csv: "/reportes/oficiales",
    icon: <Gavel className="size-6" />,
  },
];

function Panel() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {TARJETAS.map((t) => (
        <Card key={t.ver} className="flex flex-col">
          <CardHeader className="flex-row items-start gap-3">
            <span className="mt-0.5 text-gold">{t.icon}</span>
            <div>
              <CardTitle>{t.titulo}</CardTitle>
              <CardDescription>{t.descripcion}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex-1" />
          <CardFooter className="gap-2">
            <ButtonLink href={`/reportes?ver=${t.ver}`} variant="primary" size="sm">
              <FileSpreadsheet className="size-4" />
              Ver e imprimir
            </ButtonLink>
            <ButtonLink href={t.csv} variant="secondary" size="sm" prefetch={false}>
              <Download className="size-4" />
              Exportar CSV
            </ButtonLink>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

/* ───────────────────────── Página ───────────────────────── */

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const ver = VISTAS.includes(sp.ver as Vista) ? (sp.ver as Vista) : null;
  const logia = await getLogia();

  const rango = leerRango(sp);
  const periodoMes = esPeriodoValido(sp.periodo) ? sp.periodo : undefined;
  // Oficiales: "todos" → null (todas las gestiones); valor → ese periodo;
  // ausente → undefined (la más reciente por defecto).
  const periodoGestion =
    sp.periodo === "todos" ? null : sp.periodo ? sp.periodo : undefined;

  return (
    <>
      {/* Estilos de impresión acotados al módulo (no se edita globals.css). */}
      <style>{`
        @media print {
          body { background: #fff; }
          .no-print { display: none !important; }
          /* Oculta el chrome de la app (sidebar/topbar) al imprimir, sin tocar
             el encabezado de la propia hoja (.hoja header). */
          aside.bg-templo,
          header.sticky { display: none !important; }
          main { padding: 0 !important; }
          .hoja {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          .hoja table { font-size: 11px; }
        }
        @page { margin: 16mm; }
      `}</style>

      <div className="no-print">
        <PageHeader
          title="Reportes"
          subtitle="Vistas imprimibles y exportes CSV de la marcha del Taller"
        >
          <Badge tone="gold" className="gap-1">
            <BarChart3 className="size-3.5" />
            {logia.nombre}
            {logia.numero ? ` N° ${logia.numero}` : ""}
          </Badge>
        </PageHeader>
      </div>

      {ver === "asistencia" ? (
        <VistaAsistencia logia={logia} rango={rango} />
      ) : ver === "tesoreria" ? (
        <VistaTesoreria logia={logia} periodo={periodoMes} />
      ) : ver === "morosos" ? (
        <VistaMorosos logia={logia} />
      ) : ver === "membresia" ? (
        <VistaMembresia logia={logia} />
      ) : ver === "planchas" ? (
        <VistaPlanchas logia={logia} rango={rango} />
      ) : ver === "oficiales" ? (
        <VistaOficiales logia={logia} periodo={periodoGestion} />
      ) : (
        <Panel />
      )}
    </>
  );
}
