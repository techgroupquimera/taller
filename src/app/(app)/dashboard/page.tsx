import { repo } from "@/lib/data/repo";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  ButtonLink,
  StatCard,
  EmptyState,
  Avatar,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
} from "@/components/ui";
import {
  formatBs,
  formatFecha,
  formatFechaHora,
  formatPeriodo,
  gradoLabel,
  gradoAbrev,
  nombreCompleto,
} from "@/lib/format";
import {
  GRADO_LABEL,
  TIPO_TENIDA_LABEL,
  type Miembro,
  type Tenida,
  type Asistencia,
  type Obolo,
  type Movimiento,
  type Plancha,
  type Acta,
} from "@/lib/types";
import {
  Users,
  CalendarClock,
  Coins,
  Landmark,
  HeartHandshake,
  Activity,
  TriangleAlert,
  Compass,
  ListChecks,
  ArrowRight,
  BellRing,
  CircleCheck,
  TrendingUp,
} from "lucide-react";
import {
  periodoActual,
  resolverPeriodo,
  periodosDisponibles,
  miembrosActivos,
  totalCuadro as calcTotalCuadro,
  distribucionPorGrado,
  proximaTenida,
  parseOrdenDelDia,
  tendenciaAsistencia,
  tenidasRealizadasDesc,
  resumenAsistencia,
  resumenObolos,
  morosos,
  resumenTesoreria,
  indiceSalud,
  construirAlertas,
  type SeveridadAlerta,
} from "./logic";
import { PeriodoSelector } from "./periodo-selector";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string | string[] }>;
}) {
  // ── Carga de datos (solo lectura, vía repo) ──────────────────────────────
  const [miembros, tenidas, asistencias, obolos, movimientos, planchas, actas] =
    await Promise.all([
      repo.list<Miembro>("miembro"),
      repo.list<Tenida>("tenida"),
      repo.list<Asistencia>("asistencia"),
      repo.list<Obolo>("obolo"),
      repo.list<Movimiento>("movimiento"),
      repo.list<Plancha>("plancha"),
      repo.list<Acta>("acta"),
    ]);

  // ── Periodo (vía searchParams ?periodo=AAAA-MM) ──────────────────────────
  const { periodo: periodoRaw } = await searchParams;
  const actual = periodoActual();
  const periodo = resolverPeriodo(periodoRaw, actual);
  const periodos = periodosDisponibles(obolos, actual);

  // ── Cálculos puros (ver ./logic.ts) ──────────────────────────────────────
  const activos = miembrosActivos(miembros);
  const cuadro = calcTotalCuadro(miembros);

  const realizadas = tenidasRealizadasDesc(tenidas);
  const ultimaRealizada = realizadas[0] ?? null;
  const asisUltima = ultimaRealizada
    ? resumenAsistencia(ultimaRealizada, asistencias)
    : null;
  const pctAsistencia = asisUltima?.pct ?? 0;

  const tendencia = tendenciaAsistencia(tenidas, asistencias, 6);
  const promedioAsistencia =
    tendencia.length > 0
      ? Math.round(tendencia.reduce((s, t) => s + t.pct, 0) / tendencia.length)
      : 0;
  const maxTendencia = Math.max(1, ...tendencia.map((t) => t.pct));

  const ob = resumenObolos(obolos, periodo);
  const tes = resumenTesoreria(movimientos);

  const salud = indiceSalud({
    activos: activos.length,
    totalCuadro: cuadro,
    pctAsistencia,
    pctCobranza: ob.pctCobranza,
  });

  const proxima = proximaTenida(tenidas);
  const ordenDelDia = parseOrdenDelDia(proxima?.orden_del_dia);

  const moraConHermano = morosos(obolos, miembros, periodo, 5);
  const distribucion = distribucionPorGrado(activos);
  const maxGrado = Math.max(1, ...distribucion.map((d) => d.count));

  const alertas = construirAlertas({ obolos, planchas, tenidas, actas, periodo });

  const esPeriodoActual = periodo === actual;

  return (
    <>
      <PageHeader
        title="Tablero del Taller"
        subtitle="Resp∴ Log∴ Luz del Oriente N° 7 · Oriente de Santa Cruz de la Sierra"
      >
        <PeriodoSelector periodos={periodos} value={periodo} />
        <ButtonLink href="/tenidas" variant="primary" size="sm">
          <CalendarClock size={16} /> Tenidas
        </ButtonLink>
        <ButtonLink href="/obolos" variant="secondary" size="sm">
          <Coins size={16} /> Óbolos
        </ButtonLink>
      </PageHeader>

      {/* Panel de alertas accionables */}
      <Card className="mb-4">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BellRing size={18} className="text-gold" />
            <CardTitle>Llamados de atención</CardTitle>
          </div>
          <CardDescription>
            Asuntos del Taller que requieren acción · {formatPeriodo(periodo)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {alertas.length > 0 ? (
            <ul className="space-y-2.5">
              {alertas.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-surface-2/40 p-3"
                >
                  <div className="flex items-start gap-3">
                    <span className={"mt-0.5 " + alertaIconColor(a.severidad)}>
                      <TriangleAlert size={18} />
                    </span>
                    <div className="leading-tight">
                      <p className="flex items-center gap-2 font-medium text-foreground">
                        {a.titulo}
                        <Badge tone={alertaTone(a.severidad)}>
                          {alertaEtiqueta(a.severidad)}
                        </Badge>
                      </p>
                      <p className="mt-0.5 text-sm text-muted">{a.detalle}</p>
                    </div>
                  </div>
                  <ButtonLink href={a.href} variant="outline" size="sm">
                    {a.cta} <ArrowRight size={15} />
                  </ButtonLink>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<CircleCheck size={28} />}
              title="Sin llamados pendientes"
              description="No hay óbolos en mora, planchas en borrador ni actas por redactar en este periodo. El Taller está en orden."
            />
          )}
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="HH∴ activos"
          value={activos.length}
          hint={`${cuadro} en el cuadro lógico`}
          icon={<Users size={22} />}
        />
        <StatCard
          label="Asistencia última tenida"
          value={`${pctAsistencia}%`}
          tone={pctAsistencia >= 70 ? "success" : pctAsistencia >= 50 ? "warning" : "danger"}
          hint={
            ultimaRealizada && asisUltima
              ? `${asisUltima.presentes}/${asisUltima.convocados} HH∴ · ${formatFecha(ultimaRealizada.fecha)}`
              : "Sin tenidas realizadas"
          }
          icon={<Activity size={22} />}
        />
        <StatCard
          label={`Recaudado · ${formatPeriodo(periodo)}`}
          value={formatBs(ob.recaudado)}
          tone="success"
          hint={`${ob.pctCobranza}% de capitaciones al día`}
          icon={<Coins size={22} />}
        />
        <StatCard
          label="En mora / pendiente"
          value={formatBs(ob.enMora)}
          tone={ob.enMora > 0 ? "danger" : "success"}
          hint={`${ob.mora.length} en mora · ${ob.pendientes.length} pendientes`}
          icon={<TriangleAlert size={22} />}
        />
        <StatCard
          label="Saldo de Tesorería"
          value={formatBs(tes.saldo)}
          tone={tes.saldo >= 0 ? "neutral" : "danger"}
          hint={`Ingresos ${formatBs(tes.ingresos)} · Egresos ${formatBs(tes.egresos)}`}
          icon={<Landmark size={22} />}
        />
        <StatCard
          label="Tronco de Beneficencia"
          value={formatBs(tes.saldoBeneficencia)}
          tone="gold"
          hint="Tronco de la Viuda"
          icon={<HeartHandshake size={22} />}
        />
      </div>

      {/* Índice de salud + Mini-tendencia de asistencia */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Compass size={18} className="text-gold" />
              <CardTitle>Índice de salud del Taller</CardTitle>
            </div>
            <CardDescription>Membresía, asistencia y finanzas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <span
                className={
                  "text-5xl font-bold " +
                  (salud.tone === "success"
                    ? "text-success"
                    : salud.tone === "warning"
                      ? "text-warning"
                      : "text-danger")
                }
              >
                {salud.salud}
                <span className="text-2xl">%</span>
              </span>
              <Badge tone={salud.tone} className="mb-2">
                {salud.label}
              </Badge>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-black/5">
              <div
                className={
                  "h-full rounded-full " +
                  (salud.tone === "success"
                    ? "bg-success"
                    : salud.tone === "warning"
                      ? "bg-warning"
                      : "bg-danger")
                }
                style={{ width: `${salud.salud}%` }}
              />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <EjeSalud label="Membresía activa" pct={salud.ejeMembresia} />
              <EjeSalud label="Asistencia" pct={salud.ejeAsistencia} />
              <EjeSalud label="Cobranza de óbolos" pct={salud.ejeFinanzas} />
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-gold" />
              <CardTitle>Tendencia de asistencia</CardTitle>
            </div>
            <CardDescription>
              {tendencia.length > 0
                ? `Últimas ${tendencia.length} tenidas realizadas · promedio ${promedioAsistencia}%`
                : "Aún no hay tenidas realizadas"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {tendencia.length > 0 ? (
              <div className="flex items-end justify-between gap-2 sm:gap-3">
                {tendencia.map((t) => {
                  const tone =
                    t.pct >= 70 ? "success" : t.pct >= 50 ? "warning" : "danger";
                  return (
                    <div
                      key={t.tenida.id}
                      className="flex min-w-0 flex-1 flex-col items-center"
                    >
                      <span className="mb-1 text-xs font-medium tabular-nums text-muted">
                        {t.pct}%
                      </span>
                      <div className="flex h-32 w-full items-end justify-center">
                        <div
                          className={
                            "w-7 rounded-t-md sm:w-9 " +
                            (tone === "success"
                              ? "bg-success"
                              : tone === "warning"
                                ? "bg-warning"
                                : "bg-danger")
                          }
                          style={{
                            height: `${Math.max(6, (t.pct / maxTendencia) * 100)}%`,
                          }}
                          title={`${t.presentes}/${t.convocados} HH∴`}
                        />
                      </div>
                      <span className="mt-1.5 truncate text-center text-[11px] leading-tight text-muted">
                        {formatFecha(t.tenida.fecha)
                          .replace(" de ", " ")
                          .replace(/ de \d{4}$/, "")}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide text-muted/70">
                        {gradoAbrev(t.tenida.grado)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={<Activity size={28} />}
                title="Sin datos de asistencia"
                description="La tendencia aparecerá a medida que se registren tenidas realizadas con su lista de presentes."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Distribución por grado */}
      <div className="mt-4 grid grid-cols-1 gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users size={18} className="text-gold" />
              <CardTitle>Distribución de HH∴ por grado</CardTitle>
            </div>
            <CardDescription>
              Sobre {activos.length} hermanos activos del Taller
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {distribucion.map((d) => (
                <div key={d.grado}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {gradoAbrev(d.grado)}{" "}
                      <span className="text-muted">· {GRADO_LABEL[d.grado]}</span>
                    </span>
                    <span className="tabular-nums text-muted">
                      {d.count} {d.count === 1 ? "hermano" : "hermanos"}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-black/5">
                    <div
                      className="h-full rounded-full bg-midnight"
                      style={{ width: `${(d.count / maxGrado) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Próxima tenida + Óbolos en mora */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarClock size={18} className="text-gold" />
              <CardTitle>Próxima tenida</CardTitle>
            </div>
            <CardDescription>Sesión programada más cercana</CardDescription>
          </CardHeader>
          <CardContent>
            {proxima ? (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="gold">{TIPO_TENIDA_LABEL[proxima.tipo]}</Badge>
                  <Badge tone="info">{gradoLabel(proxima.grado)}</Badge>
                  {proxima.lugar ? (
                    <span className="text-xs text-muted">{proxima.lugar}</span>
                  ) : null}
                </div>
                <p className="mt-3 text-lg font-semibold text-midnight">
                  {formatFechaHora(proxima.fecha)}
                </p>
                {ordenDelDia.length > 0 ? (
                  <div className="mt-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                      <ListChecks size={14} /> Orden del día
                    </p>
                    <ul className="space-y-1.5">
                      {ordenDelDia.map((item, i) => (
                        <li key={i} className="flex gap-2 text-sm text-foreground">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="mt-5">
                  <ButtonLink href="/tenidas" variant="outline" size="sm">
                    Ver tenidas <ArrowRight size={15} />
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<CalendarClock size={28} />}
                title="No hay tenidas programadas"
                description="Cuando se convoque una nueva tenida, aparecerá aquí con su orden del día."
                action={
                  <ButtonLink href="/tenidas" variant="primary" size="sm">
                    Convocar tenida
                  </ButtonLink>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TriangleAlert size={18} className="text-gold" />
              <CardTitle>Óbolos en mora</CardTitle>
            </div>
            <CardDescription>
              Capitaciones pendientes de cobro · {formatPeriodo(periodo)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {moraConHermano.length > 0 ? (
              <Table>
                <THead>
                  <TR>
                    <TH>Hermano</TH>
                    <TH>Periodo</TH>
                    <TH className="text-right">Monto</TH>
                    <TH className="text-right">Estado</TH>
                  </TR>
                </THead>
                <TBody>
                  {moraConHermano.map(({ obolo, miembro }) => (
                    <TR key={obolo.id}>
                      <TD>
                        <div className="flex items-center gap-2">
                          <Avatar
                            nombre={miembro ? nombreCompleto(miembro) : "?"}
                            size={28}
                          />
                          <div className="leading-tight">
                            <p className="font-medium text-foreground">
                              {miembro ? nombreCompleto(miembro) : "Hermano desconocido"}
                            </p>
                            {miembro ? (
                              <p className="text-xs text-muted">{gradoAbrev(miembro.grado)}</p>
                            ) : null}
                          </div>
                        </div>
                      </TD>
                      <TD className="text-muted">{formatPeriodo(obolo.periodo)}</TD>
                      <TD className="text-right font-medium tabular-nums">
                        {formatBs(obolo.monto)}
                      </TD>
                      <TD className="text-right">
                        <Badge tone={obolo.estado === "mora" ? "danger" : "warning"}>
                          {obolo.estado === "mora" ? "En mora" : "Pendiente"}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            ) : (
              <EmptyState
                icon={<Coins size={28} />}
                title="Sin óbolos en mora"
                description="Todas las capitaciones del periodo están al día. ¡Tesorería en orden!"
              />
            )}
            <div className="mt-4">
              <ButtonLink href="/obolos" variant="outline" size="sm">
                Ir a Tesorería de óbolos <ArrowRight size={15} />
              </ButtonLink>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Atajos */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ButtonLink href="/cuadro" variant="secondary" className="h-auto justify-start py-4">
          <Users size={20} className="text-gold" />
          <span className="flex flex-col items-start text-left">
            <span className="font-semibold">Cuadro lógico</span>
            <span className="text-xs text-muted">Registro de HH∴ del Taller</span>
          </span>
        </ButtonLink>
        <ButtonLink href="/tenidas" variant="secondary" className="h-auto justify-start py-4">
          <CalendarClock size={20} className="text-gold" />
          <span className="flex flex-col items-start text-left">
            <span className="font-semibold">Tenidas</span>
            <span className="text-xs text-muted">Convocar y registrar sesiones</span>
          </span>
        </ButtonLink>
        <ButtonLink href="/obolos" variant="secondary" className="h-auto justify-start py-4">
          <Coins size={20} className="text-gold" />
          <span className="flex flex-col items-start text-left">
            <span className="font-semibold">Óbolos</span>
            <span className="text-xs text-muted">Capitaciones y cobranza</span>
          </span>
        </ButtonLink>
      </div>

      {!esPeriodoActual ? (
        <p className="mt-6 text-center text-xs text-muted">
          Mostrando el periodo {formatPeriodo(periodo)}.{" "}
          <a href="/dashboard" className="underline hover:text-foreground">
            Volver al periodo actual ({formatPeriodo(actual)})
          </a>
          .
        </p>
      ) : asisUltima && asisUltima.visitantes > 0 && ultimaRealizada ? (
        <p className="mt-6 text-center text-xs text-muted">
          En la última tenida ({formatFecha(ultimaRealizada.fecha)}) nos visitaron{" "}
          {asisUltima.visitantes} {asisUltima.visitantes === 1 ? "Q∴H∴" : "QQ∴HH∴"} de otros
          Orientes.
        </p>
      ) : null}
    </>
  );
}

function alertaTone(s: SeveridadAlerta): "danger" | "warning" | "info" {
  return s;
}
function alertaIconColor(s: SeveridadAlerta): string {
  return s === "danger" ? "text-danger" : s === "warning" ? "text-warning" : "text-midnight";
}
function alertaEtiqueta(s: SeveridadAlerta): string {
  return s === "danger" ? "Urgente" : s === "warning" ? "Atención" : "Aviso";
}

function EjeSalud({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="flex items-center gap-2">
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/5">
          <div className="h-full rounded-full bg-midnight" style={{ width: `${pct}%` }} />
        </div>
        <span className="w-9 text-right tabular-nums font-medium text-foreground">{pct}%</span>
      </dd>
    </div>
  );
}
