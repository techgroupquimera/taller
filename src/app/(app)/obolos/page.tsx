/**
 * Óbolos (capitación) — control mensual de aportes de los HH∴
 *
 * Server Component async: lee del repo y delega TODO el cálculo (totales,
 * filtros, orden, recargo por mora, resumen anual) a funciones puras de
 * ./logic. El periodo se elige por ?periodo=AAAA-MM (por defecto el mes
 * actual) y el estado por ?estado=mora|pendiente|pagado|exento|todos.
 */
import Link from "next/link";
import {
  Coins,
  CircleCheck,
  Clock,
  AlertTriangle,
  HandCoins,
  CalendarClock,
  Download,
  TrendingUp,
  Percent,
} from "lucide-react";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  Badge,
  EmptyState,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  formatBs,
  formatFecha,
  nombreCompleto,
  gradoAbrev,
  formatPeriodo,
} from "@/lib/format";
import type { Obolo, Miembro } from "@/lib/types";
import { EstadoOboloBadge } from "./_ui";
import {
  SelectorPeriodo,
  FiltroEstadoControl,
  BotonCobrar,
  BotonMarcarMora,
  PanelGenerar,
} from "./controles";
import {
  esPeriodoValido,
  periodoDe,
  anioDePeriodo,
  periodosDisponibles,
  obolosDePeriodo,
  filtrarPorEstado,
  ordenarObolos,
  resumenPeriodo,
  porcentajeCumplimiento,
  medianaMonto,
  diasVencido,
  estaVencido,
  recargoDeObolo,
  resumenAnualPorHermano,
  type FiltroEstado,
  type MiembroLike,
} from "./logic";

export const dynamic = "force-dynamic";

const FILTROS_VALIDOS: FiltroEstado[] = ["todos", "mora", "pendiente", "pagado", "exento"];

export default async function ObolosPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; estado?: string }>;
}) {
  const { periodo: periodoParam, estado: estadoParam } = await searchParams;
  const periodo = esPeriodoValido(periodoParam) ? (periodoParam as string) : periodoDe();
  const filtroEstado: FiltroEstado = FILTROS_VALIDOS.includes(estadoParam as FiltroEstado)
    ? (estadoParam as FiltroEstado)
    : "todos";

  const [todos, miembros, escribir] = await Promise.all([
    repo.list<Obolo>("obolo"),
    repo.list<Miembro>("miembro"),
    puedeEscribir("tesoreria"),
  ]);

  const porMiembro = new Map<string, MiembroLike>(miembros.map((m) => [m.id, m]));

  // Óbolos del periodo (todos) → resumen sobre TODO el periodo, no sobre el filtro.
  const delPeriodo = obolosDePeriodo(todos, periodo);
  const resumen = resumenPeriodo(delPeriodo);
  const cumplimiento = porcentajeCumplimiento(delPeriodo);

  // Lista visible: aplica el filtro de estado y ordena.
  const obolos = ordenarObolos(filtrarPorEstado(delPeriodo, filtroEstado), porMiembro);

  // Selector de periodos y monto sugerido para emitir.
  const periodos = periodosDisponibles(todos, periodo);
  const montoSugerido = medianaMonto(delPeriodo.map((o) => o.monto));

  // Hermanos en mora (panel inferior) — siempre sobre el periodo completo.
  const morosos = delPeriodo
    .filter((o) => o.estado === "mora")
    .map((o) => ({ obolo: o, miembro: porMiembro.get(o.miembro_id) ?? null }));

  // Resumen anual por hermano (del año del periodo seleccionado).
  const anio = anioDePeriodo(periodo) ?? new Date().getFullYear();
  const resumenAnual = resumenAnualPorHermano(todos, anio, porMiembro);

  return (
    <>
      <PageHeader
        title="Óbolos"
        subtitle="Capitación mensual de los HH∴ · aportes ordinarios al Taller"
      >
        <FiltroEstadoControl periodo={periodo} estado={filtroEstado} />
        <SelectorPeriodo periodo={periodo} periodos={periodos} />
        <Link
          href={`/obolos/export?periodo=${periodo}`}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-midnight/30 px-4 text-sm font-medium text-midnight transition-colors hover:bg-midnight/5"
        >
          <Download className="size-4" />
          Exportar CSV
        </Link>
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Recaudado"
          value={formatBs(resumen.recaudado)}
          tone="success"
          hint={`Óbolos pagados de ${formatPeriodo(periodo)}`}
          icon={<CircleCheck className="size-5" />}
        />
        <StatCard
          label="Pendiente"
          value={formatBs(resumen.pendiente)}
          tone="warning"
          hint="Aún por cobrar este periodo"
          icon={<Clock className="size-5" />}
        />
        <StatCard
          label="En mora"
          value={formatBs(resumen.enMora)}
          tone="danger"
          hint={
            resumen.recargos > 0
              ? `+ ${formatBs(resumen.recargos)} de recargo`
              : "Vencidos sin pago"
          }
          icon={<AlertTriangle className="size-5" />}
        />
        <StatCard
          label="Cumplimiento"
          value={`${cumplimiento}%`}
          tone={cumplimiento >= 80 ? "success" : cumplimiento >= 50 ? "warning" : "danger"}
          hint="Pagado sobre lo exigible"
          icon={<Percent className="size-5" />}
        />
      </div>

      {escribir ? (
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <PanelGenerar periodo={periodo} montoSugerido={montoSugerido} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Cobranza</CardTitle>
              <CardDescription>
                Marque en mora los óbolos pendientes cuyo vencimiento ya pasó.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BotonMarcarMora periodo={periodo} />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <section className="mb-8">
        <h2 className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Capitación de {formatPeriodo(periodo)}
          {filtroEstado !== "todos" ? (
            <Badge tone="neutral" className="normal-case">
              Filtro: {ESTADO_FILTRO_LABEL[filtroEstado]} · {obolos.length}
            </Badge>
          ) : null}
        </h2>
        <Card>
          {obolos.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Hermano</TH>
                  <TH>Concepto</TH>
                  <TH className="text-right">Monto</TH>
                  <TH className="text-right">Recargo</TH>
                  <TH>Estado</TH>
                  <TH>Vencimiento</TH>
                  <TH>Pago</TH>
                  {escribir ? <TH className="text-right">Acciones</TH> : null}
                </TR>
              </THead>
              <TBody>
                {obolos.map((o) => {
                  const m = porMiembro.get(o.miembro_id);
                  const nombre = m ? nombreCompleto(m) : "Hermano desconocido";
                  const vencido = estaVencido(o);
                  const dias = vencido ? diasVencido(o.fecha_vencimiento) : 0;
                  const recargo = recargoDeObolo(o);
                  return (
                    <TR key={o.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={nombre} src={m?.foto_url} size={32} />
                          <div className="leading-tight">
                            <p className="font-medium text-midnight">{nombre}</p>
                            {m ? (
                              <p className="text-xs text-muted">{gradoAbrev(m.grado)}</p>
                            ) : null}
                          </div>
                        </div>
                      </TD>
                      <TD className="text-muted">{o.concepto}</TD>
                      <TD className="text-right font-medium tabular-nums">
                        {formatBs(o.monto)}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {recargo > 0 ? (
                          <span className="font-medium text-danger">{formatBs(recargo)}</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD>
                        <EstadoOboloBadge estado={o.estado} />
                      </TD>
                      <TD className="text-muted">
                        <span className={vencido ? "font-medium text-danger" : undefined}>
                          {formatFecha(o.fecha_vencimiento)}
                        </span>
                        {dias > 0 ? (
                          <span className="block text-xs text-danger">
                            {dias} {dias === 1 ? "día" : "días"} de atraso
                          </span>
                        ) : null}
                      </TD>
                      <TD className="text-muted">
                        {o.fecha_pago ? (
                          <span className="inline-flex flex-col leading-tight">
                            <span>{formatFecha(o.fecha_pago)}</span>
                            {o.metodo ? (
                              <span className="text-xs text-muted">{o.metodo}</span>
                            ) : null}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TD>
                      {escribir ? (
                        <TD className="text-right">
                          {o.estado === "pagado" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-success">
                              <CircleCheck className="size-3.5" />
                              Cobrado
                            </span>
                          ) : o.estado === "exento" ? (
                            <span className="text-xs text-muted">Exento</span>
                          ) : (
                            <BotonCobrar oboloId={o.id} />
                          )}
                        </TD>
                      ) : null}
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<Coins className="size-8" />}
                title={
                  filtroEstado !== "todos" && delPeriodo.length
                    ? `Ningún óbolo en estado "${ESTADO_FILTRO_LABEL[filtroEstado]}"`
                    : `Sin óbolos en ${formatPeriodo(periodo)}`
                }
                description={
                  filtroEstado !== "todos" && delPeriodo.length
                    ? "No hay óbolos que coincidan con el filtro seleccionado en este periodo."
                    : escribir
                      ? "Emita la capitación del periodo para generar los óbolos de los HH∴ activos."
                      : "Aún no se ha emitido la capitación de este periodo."
                }
              />
            </div>
          )}
        </Card>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          <HandCoins className="size-4 text-danger" />
          Hermanos en mora
        </h2>
        <Card>
          {morosos.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Hermano</TH>
                  <TH className="text-right">Monto</TH>
                  <TH className="text-right">Recargo</TH>
                  <TH className="text-right">Total</TH>
                  <TH>Venció</TH>
                  {escribir ? <TH className="text-right">Acciones</TH> : null}
                </TR>
              </THead>
              <TBody>
                {morosos.map(({ obolo: o, miembro: m }) => {
                  const nombre = m ? nombreCompleto(m) : "Hermano desconocido";
                  const recargo = recargoDeObolo(o);
                  const dias = diasVencido(o.fecha_vencimiento);
                  return (
                    <TR key={o.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={nombre} src={m?.foto_url} size={32} />
                          <div className="leading-tight">
                            <p className="font-medium text-midnight">{nombre}</p>
                            {m ? (
                              <p className="text-xs text-muted">{gradoAbrev(m.grado)}</p>
                            ) : null}
                          </div>
                        </div>
                      </TD>
                      <TD className="text-right font-medium tabular-nums text-danger">
                        {formatBs(o.monto)}
                      </TD>
                      <TD className="text-right tabular-nums text-danger">
                        {recargo > 0 ? formatBs(recargo) : "—"}
                      </TD>
                      <TD className="text-right font-semibold tabular-nums text-danger">
                        {formatBs(o.monto + recargo)}
                      </TD>
                      <TD className="text-muted">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="size-3.5 text-danger" />
                          {formatFecha(o.fecha_vencimiento)}
                        </span>
                        {dias > 0 ? (
                          <span className="block text-xs text-danger">
                            {dias} {dias === 1 ? "día" : "días"} de atraso
                          </span>
                        ) : null}
                      </TD>
                      {escribir ? (
                        <TD className="text-right">
                          <BotonCobrar oboloId={o.id} />
                        </TD>
                      ) : null}
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<HandCoins className="size-8" />}
                title="Ningún hermano en mora"
                description={`Todos los óbolos vencidos de ${formatPeriodo(
                  periodo,
                )} están al día. El Taller agradece la puntualidad de los HH∴`}
              />
            </div>
          )}
        </Card>
      </section>

      <section>
        <h2 className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          <span className="flex items-center gap-2">
            <TrendingUp className="size-4 text-gold" />
            Resumen anual por hermano · {anio}
          </span>
          <Link
            href={`/obolos/export?anio=${anio}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium normal-case text-midnight transition-colors hover:bg-midnight/5"
          >
            <Download className="size-3.5" />
            CSV anual
          </Link>
        </h2>
        <Card>
          {resumenAnual.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Hermano</TH>
                  <TH className="text-center">Óbolos</TH>
                  <TH className="text-center">Pagados</TH>
                  <TH className="text-center">Pend.</TH>
                  <TH className="text-center">Mora</TH>
                  <TH className="text-right">Aportado</TH>
                  <TH className="text-right">Adeudado</TH>
                  <TH className="text-right">Cumpl.</TH>
                </TR>
              </THead>
              <TBody>
                {resumenAnual.map((f) => (
                  <TR key={f.miembroId}>
                    <TD>
                      <div className="leading-tight">
                        <p className="font-medium text-midnight">{f.nombre}</p>
                        {f.grado ? (
                          <p className="text-xs text-muted">{gradoAbrev(f.grado)}</p>
                        ) : null}
                      </div>
                    </TD>
                    <TD className="text-center tabular-nums text-muted">{f.total}</TD>
                    <TD className="text-center tabular-nums text-success">{f.pagados}</TD>
                    <TD className="text-center tabular-nums text-warning">{f.pendientes}</TD>
                    <TD className="text-center tabular-nums text-danger">{f.enMora}</TD>
                    <TD className="text-right tabular-nums font-medium">
                      {formatBs(f.aportado)}
                    </TD>
                    <TD className="text-right tabular-nums">
                      {f.adeudado > 0 ? (
                        <span className="text-danger">{formatBs(f.adeudado)}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD className="text-right">
                      <Badge
                        tone={
                          f.cumplimiento >= 80
                            ? "success"
                            : f.cumplimiento >= 50
                              ? "warning"
                              : "danger"
                        }
                      >
                        {f.cumplimiento}%
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<TrendingUp className="size-8" />}
                title={`Sin óbolos registrados en ${anio}`}
                description="Cuando se emitan óbolos del año aparecerá aquí el resumen de aportes por hermano."
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}

const ESTADO_FILTRO_LABEL: Record<Exclude<FiltroEstado, "todos">, string> = {
  mora: "En mora",
  pendiente: "Pendiente",
  pagado: "Pagado",
  exento: "Exento",
};
