/**
 * Detalle de una tenida: datos, orden del día, asistencia con quórum,
 * planchas asociadas y enlace al acta. Server Component async.
 */
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Users,
  ScrollText,
  FileText,
  ClipboardCheck,
  Pencil,
  UserCheck,
  CircleSlash,
} from "lucide-react";
import {
  PageHeader,
  ButtonLink,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  EmptyState,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFechaHora, gradoLabel, gradoAbrev, nombreCompleto } from "@/lib/format";
import {
  ESTADO_PLANCHA_LABEL,
  type Tenida,
  type Asistencia,
  type Miembro,
  type Plancha,
  type Acta,
} from "@/lib/types";
import { EstadoBadge, TipoBadge, ESTADO_TENIDA_LABEL } from "../_ui";
import { EstadoAcciones } from "./estado-acciones";
import { DuplicarBoton } from "../duplicar-boton";
import { parsearOrdenDelDia, resumenAsistencia, QUORUM_MIN } from "../logic";

export const dynamic = "force-dynamic";

const ASIS_LABEL: Record<Asistencia["estado"], string> = {
  presente: "Presente",
  ausente: "Ausente",
  justificado: "Justificado",
};
const ASIS_TONE: Record<Asistencia["estado"], "success" | "danger" | "warning"> = {
  presente: "success",
  ausente: "danger",
  justificado: "warning",
};

export default async function TenidaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const tenida = await repo.get<Tenida>("tenida", id);
  if (!tenida) notFound();

  const [asistencias, miembros, planchasTodas, actas, escribir] = await Promise.all([
    repo.list<Asistencia>("asistencia", { tenida_id: id }),
    repo.list<Miembro>("miembro"),
    repo.list<Plancha>("plancha"),
    repo.list<Acta>("acta", { tenida_id: id }),
    puedeEscribir("tenidas"),
  ]);

  const miembroPorId = new Map(miembros.map((m) => [m.id, m]));
  const planchas = planchasTodas.filter((p) => p.tenida_id === id);
  const acta = actas[0] ?? null;

  // Resumen de asistencia y quórum (cálculo puro en ../logic).
  const resumen = resumenAsistencia(asistencias);
  const {
    presentes,
    justificados,
    ausentes,
    total: totalRegistros,
    presentesHermanos,
    visitantes,
    hayQuorum,
    porcentajePresentes,
  } = resumen;

  // Orden del día en puntos.
  const puntos = parsearOrdenDelDia(tenida.orden_del_dia);

  return (
    <>
      <div className="mb-3">
        <ButtonLink href="/tenidas" variant="ghost" size="sm">
          <ArrowLeft className="size-4" />
          Volver a tenidas
        </ButtonLink>
      </div>

      <PageHeader
        title={`Tenida ${TipoLabel(tenida)} · ${gradoAbrev(tenida.grado)}`}
        subtitle={formatFechaHora(tenida.fecha)}
      >
        <div className="flex flex-wrap items-center gap-2">
          <TipoBadge tipo={tenida.tipo} />
          <EstadoBadge estado={tenida.estado} />
          {escribir ? (
            <>
              <ButtonLink href={`/tenidas/${tenida.id}/editar`} variant="secondary" size="sm">
                <Pencil className="size-4" />
                Editar
              </ButtonLink>
              <DuplicarBoton id={tenida.id} variant="outline" />
            </>
          ) : null}
        </div>
      </PageHeader>

      {/* Datos rápidos */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Presentes"
          value={presentes}
          tone="success"
          icon={<UserCheck className="size-5" />}
        />
        <StatCard label="Justificados" value={justificados} tone="warning" />
        <StatCard label="Ausentes" value={ausentes} tone="danger" />
        <StatCard
          label="Quórum"
          value={hayQuorum ? "Sí" : "No"}
          tone={hayQuorum ? "success" : "danger"}
          hint={`${presentesHermanos}/${QUORUM_MIN} HH∴ requeridos`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Columna principal */}
        <div className="space-y-6 lg:col-span-2">
          {/* Orden del día */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="size-5 text-gold" />
                Orden del día
              </CardTitle>
            </CardHeader>
            <CardContent>
              {puntos.length ? (
                <ol className="space-y-2">
                  {puntos.map((p, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-midnight/10 text-xs font-semibold text-midnight">
                        {i + 1}
                      </span>
                      <span className="text-foreground">{p}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted">No se registró orden del día.</p>
              )}
            </CardContent>
          </Card>

          {/* Asistencia */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="size-5 text-gold" />
                Asistencia
              </CardTitle>
              <ButtonLink href={`/asistencias?tenida=${tenida.id}`} variant="outline" size="sm">
                <ClipboardCheck className="size-4" />
                Gestionar asistencia
              </ButtonLink>
            </CardHeader>
            <CardContent>
              {asistencias.length ? (
                <Table>
                  <THead>
                    <TR>
                      <TH>Hermano / Visitante</TH>
                      <TH>Grado</TH>
                      <TH>Estado</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {asistencias.map((a) => {
                      const m = a.miembro_id ? miembroPorId.get(a.miembro_id) : null;
                      const nombre = a.es_visitante
                        ? a.visitante_nombre ?? "Visitante"
                        : m
                          ? nombreCompleto(m)
                          : "—";
                      return (
                        <TR key={a.id}>
                          <TD>
                            <div className="flex items-center gap-2">
                              <Avatar nombre={nombre} size={28} />
                              <div className="leading-tight">
                                <p className="font-medium text-foreground">{nombre}</p>
                                {a.es_visitante ? (
                                  <p className="text-xs text-muted">
                                    Visitante · {a.visitante_logia ?? "logia no indicada"}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </TD>
                          <TD className="text-muted">
                            {a.es_visitante ? (
                              <Badge tone="info">Visitante</Badge>
                            ) : m ? (
                              gradoLabel(m.grado)
                            ) : (
                              "—"
                            )}
                          </TD>
                          <TD>
                            <Badge tone={ASIS_TONE[a.estado]}>{ASIS_LABEL[a.estado]}</Badge>
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              ) : (
                <EmptyState
                  icon={<Users className="size-7" />}
                  title="Sin registro de asistencia"
                  description="Aún no se ha pasado lista para esta tenida."
                  action={
                    <ButtonLink
                      href={`/asistencias?tenida=${tenida.id}`}
                      variant="outline"
                      size="sm"
                    >
                      <ClipboardCheck className="size-4" />
                      Pasar lista
                    </ButtonLink>
                  }
                />
              )}
            </CardContent>
          </Card>

          {/* Planchas asociadas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollText className="size-5 text-gold" />
                Planchas presentadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {planchas.length ? (
                <ul className="divide-y divide-border">
                  {planchas.map((p) => {
                    const autor = p.autor_id ? miembroPorId.get(p.autor_id) : null;
                    return (
                      <li key={p.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <a
                            href={`/trabajos/${p.id}`}
                            className="font-medium text-midnight hover:text-gold hover:underline"
                          >
                            {p.titulo}
                          </a>
                          <p className="mt-0.5 text-xs text-muted">
                            {autor ? nombreCompleto(autor) : "Autor no indicado"}
                            {p.tema ? ` · ${p.tema}` : ""} · {gradoAbrev(p.grado)}
                          </p>
                        </div>
                        <Badge tone="neutral">{ESTADO_PLANCHA_LABEL[p.estado]}</Badge>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">
                  No hay planchas asociadas a esta tenida.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Columna lateral */}
        <div className="space-y-6">
          {/* Datos de la tenida */}
          <Card>
            <CardHeader>
              <CardTitle>Datos de la tenida</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Dato icon={<CalendarDays className="size-4" />} label="Fecha y hora">
                {formatFechaHora(tenida.fecha)}
              </Dato>
              <Dato icon={<MapPin className="size-4" />} label="Lugar">
                {tenida.lugar ?? "—"}
              </Dato>
              <Dato icon={<CircleSlash className="size-4" />} label="Grado">
                {gradoLabel(tenida.grado)} ({gradoAbrev(tenida.grado)})
              </Dato>
              <div className="flex items-center justify-between">
                <span className="text-muted">Estado</span>
                <EstadoBadge estado={tenida.estado} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Asistentes presentes</span>
                <span className="font-medium text-foreground">
                  {presentes} de {totalRegistros}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Resumen de asistencia */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="size-5 text-gold" />
                Resumen de asistencia
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Barra de presencia */}
              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-muted">Presencia</span>
                  <span className="font-semibold text-foreground">
                    {porcentajePresentes}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/5">
                  <div
                    className="h-full rounded-full bg-success"
                    style={{ width: `${porcentajePresentes}%` }}
                  />
                </div>
              </div>

              <ul className="space-y-2 text-sm">
                <ResumenFila label="Presentes" valor={presentes} tone="success" />
                <ResumenFila label="Justificados" valor={justificados} tone="warning" />
                <ResumenFila label="Ausentes" valor={ausentes} tone="danger" />
                <ResumenFila label="Visitantes" valor={visitantes} tone="info" />
              </ul>

              <div className="flex items-center justify-between rounded-[var(--radius)] border border-border bg-surface-2/40 px-3 py-2 text-sm">
                <span className="text-muted">
                  Quórum ({presentesHermanos}/{QUORUM_MIN} HH∴)
                </span>
                <Badge tone={hayQuorum ? "success" : "danger"}>
                  {hayQuorum ? "Constituido" : "Sin quórum"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Cambiar estado */}
          {escribir ? (
            <Card>
              <CardHeader>
                <CardTitle>Cambiar estado</CardTitle>
              </CardHeader>
              <CardContent>
                <EstadoAcciones id={tenida.id} estado={tenida.estado} />
                <p className="mt-3 text-xs text-muted">
                  Estado actual:{" "}
                  <span className="font-medium text-foreground">
                    {ESTADO_TENIDA_LABEL[tenida.estado]}
                  </span>
                </p>
              </CardContent>
            </Card>
          ) : null}

          {/* Acta */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-5 text-gold" />
                Acta de la tenida
              </CardTitle>
            </CardHeader>
            <CardContent>
              {acta ? (
                <div className="space-y-3">
                  <Badge tone={acta.estado === "aprobada" ? "success" : "warning"}>
                    {acta.estado === "aprobada"
                      ? "Acta aprobada"
                      : acta.estado === "revision"
                        ? "En revisión"
                        : "Borrador"}
                  </Badge>
                  <ButtonLink href={`/actas/${acta.id}`} variant="outline" size="sm" className="w-full">
                    <FileText className="size-4" />
                    Ver acta
                  </ButtonLink>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted">Esta tenida aún no tiene acta.</p>
                  {escribir ? (
                    <ButtonLink
                      href={`/actas/nueva?tenida=${tenida.id}`}
                      variant="outline"
                      size="sm"
                      className="w-full"
                    >
                      <FileText className="size-4" />
                      Redactar acta
                    </ButtonLink>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function TipoLabel(t: Tenida): string {
  const labels: Record<Tenida["tipo"], string> = {
    ordinaria: "Ordinaria",
    extraordinaria: "Extraordinaria",
    blanca: "Blanca",
    magna: "Magna",
    funebre: "Fúnebre",
    aniversario: "de Aniversario",
  };
  return labels[t.tipo];
}

function ResumenFila({
  label,
  valor,
  tone,
}: {
  label: string;
  valor: number;
  tone: "success" | "warning" | "danger" | "info";
}) {
  const dot: Record<typeof tone, string> = {
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    info: "bg-midnight",
  };
  return (
    <li className="flex items-center justify-between">
      <span className="inline-flex items-center gap-2 text-muted">
        <span className={`inline-block size-2 rounded-full ${dot[tone]}`} />
        {label}
      </span>
      <span className="font-medium text-foreground">{valor}</span>
    </li>
  );
}

function Dato({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-1.5 text-muted">
        <span className="text-gold">{icon}</span>
        {label}
      </span>
      <span className="text-right font-medium text-foreground">{children}</span>
    </div>
  );
}
