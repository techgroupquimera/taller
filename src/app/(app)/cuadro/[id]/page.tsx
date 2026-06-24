import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  IdCard,
  CalendarDays,
  FileText,
} from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Avatar,
  ButtonLink,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  EmptyState,
} from "@/components/ui";
import {
  ESTADO_MIEMBRO_LABEL,
  ESTADO_OBOLO_LABEL,
  GRADO_LABEL,
  type Miembro,
  type Oficio,
  type Obolo,
  type Asistencia,
  type Tenida,
  type EstadoMiembro,
  type EstadoObolo,
} from "@/lib/types";
import {
  formatFecha,
  formatBs,
  formatPeriodo,
  gradoLabel,
  nombreCompleto,
} from "@/lib/format";
import { ESTADO_TONE } from "../estado-meta";
import { MiembroAcciones } from "../miembro-acciones";
import { antiguedadLabel, porcentaje } from "../logic";

const OBOLO_TONE: Record<EstadoObolo, "success" | "warning" | "danger" | "neutral"> = {
  pagado: "success",
  pendiente: "warning",
  mora: "danger",
  exento: "neutral",
};

export default async function FichaMiembroPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const miembro = await repo.get<Miembro>("miembro", id);
  if (!miembro) notFound();

  const [oficios, obolos, asistencias, tenidas, escribir] = await Promise.all([
    repo.list<Oficio>("oficio", { miembro_id: id }),
    repo.list<Obolo>("obolo", { miembro_id: id }),
    repo.list<Asistencia>("asistencia", { miembro_id: id }),
    repo.list<Tenida>("tenida"),
    puedeEscribir("cuadro"),
  ]);

  const oficiosOrden = [...oficios].sort(
    (a, b) => (b.activo ? 1 : 0) - (a.activo ? 1 : 0) || b.periodo.localeCompare(a.periodo),
  );
  const oficioActivo = oficios.find((o) => o.activo) ?? null;

  const obolosOrden = [...obolos]
    .sort((a, b) => b.periodo.localeCompare(a.periodo))
    .slice(0, 6);

  // % asistencia sobre tenidas ya realizadas.
  const tenidasRealizadas = new Set(
    tenidas.filter((t) => t.estado === "realizada").map((t) => t.id),
  );
  const asisRealizadas = asistencias.filter((a) => tenidasRealizadas.has(a.tenida_id));
  const presentes = asisRealizadas.filter(
    (a) => a.estado === "presente" || a.estado === "justificado",
  ).length;
  const pctAsistencia =
    asisRealizadas.length > 0 ? porcentaje(presentes, asisRealizadas.length) : null;

  const nombre = nombreCompleto(miembro);
  const estado = miembro.estado as EstadoMiembro;

  return (
    <>
      <PageHeader title="Ficha del hermano" subtitle="Cuadro lógico">
        <ButtonLink href="/cuadro" variant="ghost">
          <ArrowLeft size={16} />
          Volver al cuadro
        </ButtonLink>
        <ButtonLink href={`/cuadro/${id}/hoja-de-vida`} variant="secondary">
          <FileText size={16} />
          Hoja de Vida
        </ButtonLink>
        {escribir ? (
          <ButtonLink href={`/cuadro/${id}/editar`} variant="secondary">
            <Pencil size={16} />
            Editar
          </ButtonLink>
        ) : null}
      </PageHeader>

      {/* Encabezado de identidad */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-5 pt-5 sm:flex-row sm:items-center">
          <Avatar nombre={nombre} src={miembro.foto_url} size={72} className="text-lg" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-midnight">{nombre}</h2>
              <Badge tone="gold">{gradoLabel(miembro.grado)}</Badge>
              <Badge tone={ESTADO_TONE[estado]}>{ESTADO_MIEMBRO_LABEL[estado]}</Badge>
            </div>
            {oficioActivo ? (
              <p className="mt-1 text-sm text-muted">
                {oficioActivo.cargo} · periodo {oficioActivo.periodo}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted">Sin oficio vigente</p>
            )}
          </div>
          {escribir ? <MiembroAcciones miembro={miembro} /> : null}
        </CardContent>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Antigüedad"
          value={antiguedadLabel(miembro.fecha_iniciacion)}
          hint={miembro.fecha_iniciacion ? `Desde ${formatFecha(miembro.fecha_iniciacion)}` : undefined}
        />
        <StatCard
          label="Asistencia"
          value={pctAsistencia === null ? "—" : `${pctAsistencia}%`}
          tone={pctAsistencia !== null && pctAsistencia >= 75 ? "success" : "warning"}
          hint={`${presentes}/${asisRealizadas.length} tenidas realizadas`}
        />
        <StatCard label="Oficios servidos" value={oficios.length} tone="gold" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Datos personales */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Datos personales</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Dato icon={<Briefcase size={15} />} label="Profesión" value={miembro.profesion} />
            <Dato icon={<Phone size={15} />} label="Teléfono" value={miembro.telefono} />
            <Dato icon={<Mail size={15} />} label="Correo" value={miembro.email} />
            <Dato icon={<MapPin size={15} />} label="Dirección" value={miembro.direccion} />
            <Dato icon={<IdCard size={15} />} label="C.I." value={miembro.ci} />
            <Dato icon={<IdCard size={15} />} label="Matrícula" value={miembro.matricula} />
            <Dato
              icon={<CalendarDays size={15} />}
              label="Nacimiento"
              value={miembro.fecha_nacimiento ? formatFecha(miembro.fecha_nacimiento) : null}
            />
          </CardContent>
        </Card>

        {/* Trayectoria masónica */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Trayectoria masónica</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <Grado label={GRADO_LABEL[1]} fecha={miembro.fecha_iniciacion} alcanzado={miembro.grado >= 1} />
              <Grado label={GRADO_LABEL[2]} fecha={miembro.fecha_companero} alcanzado={miembro.grado >= 2} />
              <Grado label={GRADO_LABEL[3]} fecha={miembro.fecha_maestro} alcanzado={miembro.grado >= 3} />
            </div>

            <h4 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted">
              Oficios históricos
            </h4>
            {oficiosOrden.length === 0 ? (
              <p className="text-sm text-muted">No ha desempeñado oficios registrados.</p>
            ) : (
              <ul className="divide-y divide-border">
                {oficiosOrden.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-midnight">{o.cargo}</span>
                      {o.activo ? <Badge tone="success">Vigente</Badge> : null}
                    </span>
                    <span className="text-muted">{o.periodo}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Óbolos recientes */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Óbolos recientes</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {obolosOrden.length === 0 ? (
            <EmptyState
              title="Sin óbolos registrados"
              description="Este hermano aún no tiene capitaciones registradas en Tesorería."
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Periodo</TH>
                  <TH>Concepto</TH>
                  <TH>Monto</TH>
                  <TH>Estado</TH>
                  <TH>Pago</TH>
                </TR>
              </THead>
              <TBody>
                {obolosOrden.map((o) => (
                  <TR key={o.id}>
                    <TD className="font-medium text-midnight">{formatPeriodo(o.periodo)}</TD>
                    <TD>{o.concepto}</TD>
                    <TD>{formatBs(o.monto)}</TD>
                    <TD>
                      <Badge tone={OBOLO_TONE[o.estado]}>{ESTADO_OBOLO_LABEL[o.estado]}</Badge>
                    </TD>
                    <TD className="text-muted">{o.fecha_pago ? formatFecha(o.fecha_pago) : "—"}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {miembro.notas ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Notas del Secretario</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-line text-sm text-foreground">
            {miembro.notas}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}

function Dato({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-foreground">{value ?? "—"}</p>
      </div>
    </div>
  );
}

function Grado({
  label,
  fecha,
  alcanzado,
}: {
  label: string;
  fecha: string | null;
  alcanzado: boolean;
}) {
  return (
    <div
      className={
        "rounded-[var(--radius)] border p-3 " +
        (alcanzado ? "border-gold/40 bg-gold/5" : "border-dashed border-border bg-surface-2/40")
      }
    >
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className={"mt-1 text-sm font-medium " + (alcanzado ? "text-midnight" : "text-muted")}>
        {alcanzado ? formatFecha(fecha) : "Pendiente"}
      </p>
    </div>
  );
}
