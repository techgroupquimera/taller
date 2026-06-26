import type { ReactNode } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Briefcase,
  IdCard,
  CalendarDays,
  Hammer,
  ScrollText,
  Award,
  Coins,
  PercentCircle,
  Sparkles,
  ShieldAlert,
} from "lucide-react";
import { repo } from "@/lib/data/repo";
import { getProfile } from "@/lib/auth";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Avatar,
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
  ESTADO_PLANCHA_LABEL,
  ROL_LABEL,
  GRADO_LABEL,
  type Miembro,
  type Oficio,
  type Obolo,
  type Asistencia,
  type Tenida,
  type Plancha,
  type Certificado,
  type EstadoMiembro,
  type EstadoObolo,
  type EstadoPlancha,
  type TipoCertificado,
} from "@/lib/types";
import {
  formatFecha,
  formatBs,
  formatPeriodo,
  gradoLabel,
  gradoAbrev,
  nombreCompleto,
} from "@/lib/format";
import { ContactoForm } from "./contacto-form";
import {
  insigniaAntiguedad,
  hitosGrado,
  oficioVigente,
  ordenarOficios,
  ordenarObolos,
  resumenObolos,
  resumenAsistencia,
  ordenarPlanchas,
  ordenarCertificados,
} from "./logic";

const ESTADO_TONE: Record<EstadoMiembro, "success" | "warning" | "danger" | "neutral" | "gold"> = {
  activo: "success",
  sueno: "warning",
  plancha_quite: "neutral",
  irradiado: "danger",
  honorario: "gold",
  fallecido: "neutral",
};

const OBOLO_TONE: Record<EstadoObolo, "success" | "warning" | "danger" | "neutral"> = {
  pagado: "success",
  pendiente: "warning",
  mora: "danger",
  exento: "neutral",
};

const PLANCHA_TONE: Record<EstadoPlancha, "success" | "warning" | "info" | "neutral"> = {
  borrador: "neutral",
  presentada: "info",
  aprobada: "success",
  archivada: "neutral",
};

const CERTIFICADO_LABEL: Record<TipoCertificado, string> = {
  presencia: "Presencia",
  grado: "Aumento de grado",
  aniversario: "Aniversario",
};

/** Detalle de cada hito de la trayectoria de grados. */
const HITO_DETALLE: Record<number, string> = {
  1: "Iniciación a la Orden",
  2: "Aumento de salario",
  3: "Exaltación a Maestro",
};

export default async function PerfilPage() {
  const profile = await getProfile();

  if (!profile?.miembro_id) {
    return (
      <>
        <PageHeader title="Mi perfil" subtitle="Vista del hermano" />
        <EmptyState
          icon={<ShieldAlert size={32} />}
          title="Sin ficha asociada"
          description="Su sesión no está vinculada a un hermano del cuadro. Solicite al Secretario que asocie su ficha."
        />
      </>
    );
  }

  const miembro = await repo.get<Miembro>("miembro", profile.miembro_id);
  if (!miembro) {
    return (
      <>
        <PageHeader title="Mi perfil" subtitle="Vista del hermano" />
        <EmptyState
          icon={<ShieldAlert size={32} />}
          title="Ficha no encontrada"
          description="No se encontró su ficha en el cuadro lógico."
        />
      </>
    );
  }

  const id = miembro.id;

  const [oficios, obolos, asistencias, tenidas, planchas, certificados] = await Promise.all([
    repo.list<Oficio>("oficio", { miembro_id: id }),
    repo.list<Obolo>("obolo", { miembro_id: id }),
    repo.list<Asistencia>("asistencia", { miembro_id: id }),
    repo.list<Tenida>("tenida"),
    repo.list<Plancha>("plancha", { autor_id: id }),
    repo.list<Certificado>("certificado", { miembro_id: id }),
  ]);

  const oficioActivo = oficioVigente(oficios);
  const oficiosOrden = ordenarOficios(oficios);

  const obolosOrden = ordenarObolos(obolos);
  const obolosResumen = resumenObolos(obolos);
  const totalAdeudado = obolosResumen.totalAdeudado;

  // % de asistencia sobre tenidas ya realizadas.
  const asistenciaResumen = resumenAsistencia(asistencias, tenidas);
  const pctAsistencia = asistenciaResumen.porcentaje;

  const planchasOrden = ordenarPlanchas(planchas);
  const certificadosOrden = ordenarCertificados(certificados);

  // Insignia de antigüedad (años + título honorífico) y trayectoria de grados.
  const insignia = insigniaAntiguedad(miembro.fecha_iniciacion);
  const hitos = hitosGrado(miembro);

  const nombre = nombreCompleto(miembro);
  const estado = miembro.estado as EstadoMiembro;

  return (
    <>
      <PageHeader
        title="Mi perfil"
        subtitle={`${ROL_LABEL[profile.rol]} · Supremo Consejo Masónico de Santa Cruz`}
      >
        <ContactoForm miembro={miembro} />
      </PageHeader>

      {/* Ficha de identidad */}
      <Card className="mb-6 overflow-hidden">
        <div className="h-16 bg-midnight" />
        <CardContent className="flex flex-col gap-5 pt-0 sm:flex-row sm:items-end">
          <Avatar
            nombre={nombre}
            src={miembro.foto_url}
            size={96}
            className="-mt-12 border-4 border-surface text-2xl shadow-lg"
          />
          <div className="flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-midnight">{nombre}</h2>
              <Badge tone="gold">
                {gradoAbrev(miembro.grado)} · {gradoLabel(miembro.grado)}
              </Badge>
              <Badge tone={ESTADO_TONE[estado]}>{ESTADO_MIEMBRO_LABEL[estado]}</Badge>
              {insignia.titulo ? (
                <Badge tone={insignia.tono}>
                  {insignia.titulo}
                  {insignia.anios !== null && insignia.anios >= 1
                    ? ` · ${insignia.texto}`
                    : ""}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              {oficioActivo ? (
                <span className="inline-flex items-center gap-1">
                  <Hammer size={14} className="text-gold" />
                  {oficioActivo.cargo} · periodo {oficioActivo.periodo}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Hammer size={14} /> Sin oficio vigente
                </span>
              )}
              {miembro.profesion ? <span>· {miembro.profesion}</span> : null}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Indicadores */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Antigüedad"
          value={insignia.texto}
          tone={insignia.tono}
          hint={
            insignia.titulo
              ? `${insignia.titulo}${
                  miembro.fecha_iniciacion
                    ? ` · iniciado el ${formatFecha(miembro.fecha_iniciacion)}`
                    : ""
                }`
              : "Sin fecha de iniciación"
          }
          icon={<Sparkles size={22} />}
        />
        <StatCard
          label="Asistencia"
          value={pctAsistencia === null ? "—" : `${pctAsistencia}%`}
          tone={pctAsistencia !== null && pctAsistencia >= 75 ? "success" : "warning"}
          hint={`${asistenciaResumen.presentes}/${asistenciaResumen.realizadas} tenidas realizadas`}
          icon={<PercentCircle size={22} />}
        />
        <StatCard
          label="Óbolos adeudados"
          value={formatBs(totalAdeudado)}
          tone={totalAdeudado > 0 ? "danger" : "success"}
          hint={totalAdeudado > 0 ? "Capitaciones pendientes" : "Al día con Tesorería"}
          icon={<Coins size={22} />}
        />
        <StatCard
          label="Planchas presentadas"
          value={planchas.length}
          tone="gold"
          hint="Trabajos de su autoría"
          icon={<ScrollText size={22} />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Datos de contacto */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Datos de contacto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Dato icon={<Phone size={15} />} label="Teléfono / WhatsApp" value={miembro.telefono} />
            <Dato icon={<Mail size={15} />} label="Correo electrónico" value={miembro.email} />
            <Dato icon={<Briefcase size={15} />} label="Profesión" value={miembro.profesion} />
            <Dato icon={<MapPin size={15} />} label="Dirección" value={miembro.direccion} />
            <Dato icon={<IdCard size={15} />} label="Cédula de identidad" value={miembro.ci} />
            <Dato icon={<IdCard size={15} />} label="Matrícula nacional" value={miembro.matricula} />
            <Dato
              icon={<CalendarDays size={15} />}
              label="Nacimiento"
              value={miembro.fecha_nacimiento ? formatFecha(miembro.fecha_nacimiento) : null}
            />
            <p className="border-t border-border pt-3 text-xs text-muted">
              Puede editar su teléfono, correo, profesión y dirección con el botón
              «Editar contacto». Los demás datos los gestiona el Secretario.
            </p>
          </CardContent>
        </Card>

        {/* Trayectoria de grados */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Trayectoria masónica</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-5 border-l border-border pl-6">
              {hitos.map((h) => (
                <Hito
                  key={h.grado}
                  grado={h.grado}
                  label={GRADO_LABEL[h.grado] ?? `${h.grado}°`}
                  fecha={h.fecha}
                  detalle={HITO_DETALLE[h.grado] ?? "Aumento de grado"}
                  alcanzado={h.alcanzado}
                />
              ))}
            </ol>

            <h4 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-muted">
              Oficios servidos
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

      {/* Mis óbolos */}
      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Mis óbolos</CardTitle>
            {obolosResumen.total > 0 ? (
              <p className="mt-0.5 text-xs text-muted">
                {obolosResumen.pagados} pagados · {obolosResumen.pendientes} pendientes
                {obolosResumen.enMora > 0 ? ` · ${obolosResumen.enMora} en mora` : ""}
                {obolosResumen.exentos > 0 ? ` · ${obolosResumen.exentos} exentos` : ""}
              </p>
            ) : null}
          </div>
          {totalAdeudado > 0 ? (
            <Badge tone="danger">Adeuda {formatBs(totalAdeudado)}</Badge>
          ) : (
            <Badge tone="success">Al día</Badge>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          {obolosOrden.length === 0 ? (
            <EmptyState
              icon={<Coins size={28} />}
              title="Sin óbolos registrados"
              description="Aún no tiene capitaciones registradas en Tesorería."
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Periodo</TH>
                  <TH>Concepto</TH>
                  <TH>Vencimiento</TH>
                  <TH className="text-right">Monto</TH>
                  <TH>Estado</TH>
                  <TH>Pago</TH>
                </TR>
              </THead>
              <TBody>
                {obolosOrden.map((o) => (
                  <TR key={o.id}>
                    <TD className="font-medium text-midnight">{formatPeriodo(o.periodo)}</TD>
                    <TD>{o.concepto}</TD>
                    <TD className="text-muted">{formatFecha(o.fecha_vencimiento)}</TD>
                    <TD className="text-right tabular-nums">{formatBs(o.monto)}</TD>
                    <TD>
                      <Badge tone={OBOLO_TONE[o.estado]}>{ESTADO_OBOLO_LABEL[o.estado]}</Badge>
                    </TD>
                    <TD className="text-muted">
                      {o.fecha_pago ? formatFecha(o.fecha_pago) : "—"}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Mis planchas */}
        <Card>
          <CardHeader>
            <CardTitle>Mis planchas</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {planchasOrden.length === 0 ? (
              <EmptyState
                icon={<ScrollText size={28} />}
                title="Sin planchas registradas"
                description="No ha presentado trabajos de arquitectura aún."
              />
            ) : (
              <ul className="divide-y divide-border">
                {planchasOrden.map((p) => (
                  <li key={p.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-midnight">{p.titulo}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {gradoAbrev(p.grado)}
                          {p.tema ? ` · ${p.tema}` : ""}
                          {p.fecha ? ` · ${formatFecha(p.fecha)}` : ""}
                        </p>
                      </div>
                      <Badge tone={PLANCHA_TONE[p.estado]}>{ESTADO_PLANCHA_LABEL[p.estado]}</Badge>
                    </div>
                    {p.resumen ? (
                      <p className="mt-1 text-sm text-muted">{p.resumen}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Mis certificados */}
        <Card>
          <CardHeader>
            <CardTitle>Mis certificados</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {certificadosOrden.length === 0 ? (
              <EmptyState
                icon={<Award size={28} />}
                title="Sin certificados emitidos"
                description="Aún no se han emitido certificados a su nombre."
              />
            ) : (
              <ul className="divide-y divide-border">
                {certificadosOrden.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 text-gold">
                        <Award size={18} />
                      </span>
                      <div>
                        <p className="font-medium text-midnight">{c.titulo}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {c.descripcion ?? CERTIFICADO_LABEL[c.tipo]} · {formatFecha(c.emitido)}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted">{c.codigo}</p>
                      </div>
                    </div>
                    <Badge tone="gold">{CERTIFICADO_LABEL[c.tipo]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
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

function Hito({
  grado,
  label,
  fecha,
  detalle,
  alcanzado,
}: {
  grado: number;
  label: string;
  fecha: string | null;
  detalle: string;
  alcanzado: boolean;
}) {
  return (
    <li className="relative">
      <span
        className={
          "absolute -left-[1.97rem] flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-4 ring-surface " +
          (alcanzado ? "bg-gold text-accent-foreground" : "bg-border text-muted")
        }
      >
        {grado}°
      </span>
      <p className={"text-sm font-semibold " + (alcanzado ? "text-midnight" : "text-muted")}>
        {label}
      </p>
      <p className="text-xs text-muted">
        {detalle} · {alcanzado ? formatFecha(fecha) : "Pendiente"}
      </p>
    </li>
  );
}
