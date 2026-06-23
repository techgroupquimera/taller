/**
 * Recordatorios WhatsApp — avisos fraternales a los HH∴
 *
 * Server Component async: lee del repo, ofrece dos generadores (óbolos en mora
 * y citación a tenida) y lista los recordatorios con su estado, mensaje y
 * programación. Cada recordatorio puede enviarse al instante por WhatsApp
 * (Meta Cloud API / Twilio / simulación en demo) o cancelarse.
 */
import {
  MessageCircle,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Send,
  History,
} from "lucide-react";
import {
  PageHeader,
  Card,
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
  nombreCompleto,
  gradoAbrev,
  formatFechaHora,
  formatFecha,
} from "@/lib/format";
import { TIPO_TENIDA_LABEL } from "@/lib/types";
import type { Recordatorio, Miembro, Obolo, Tenida } from "@/lib/types";
import { proveedorActivo, proveedorLabel } from "@/lib/whatsapp/send";
import { EstadoRecordatorioBadge, TipoRecordatorioBadge } from "./_ui";
import {
  GeneradorObolos,
  GeneradorCitacion,
  AccionesRecordatorio,
  ExportarHistorial,
} from "./controles";
import {
  ordenarRecordatorios,
  contarPorEstado,
  historialEnviados,
  porcentajeEntrega,
  plantillasPorTipo,
} from "./logic";

export const dynamic = "force-dynamic";

export default async function RecordatoriosPage() {
  const [recordatorios, miembros, obolos, tenidas, escribir] = await Promise.all([
    repo.list<Recordatorio>("recordatorio"),
    repo.list<Miembro>("miembro"),
    repo.list<Obolo>("obolo", { estado: "mora" }),
    repo.list<Tenida>("tenida", { estado: "programada" }),
    puedeEscribir("recordatorios"),
  ]);

  const porMiembro = new Map(miembros.map((m) => [m.id, m]));
  const proveedor = proveedorActivo();

  // Orden, conteos, historial y porcentaje de entrega vía lógica pura (logic.ts).
  const lista = ordenarRecordatorios(recordatorios);
  const conteo = contarPorEstado(recordatorios);
  const totalPendientes = conteo.pendiente;
  const totalEnviados = conteo.enviado;
  const totalError = conteo.error;
  const entrega = porcentajeEntrega(recordatorios);
  const enviados = historialEnviados(recordatorios);

  // Plantillas disponibles para cada generador.
  const plantillasObolo = plantillasPorTipo("obolo").map((p) => ({
    id: p.id,
    nombre: p.nombre,
  }));
  const plantillasCitacion = plantillasPorTipo("citacion").map((p) => ({
    id: p.id,
    nombre: p.nombre,
  }));

  // Opciones de tenidas programadas para el generador de citación.
  const opcionesTenidas = tenidas
    .slice()
    .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
    .map((t) => ({
      id: t.id,
      etiqueta: `${TIPO_TENIDA_LABEL[t.tipo]} · ${formatFecha(t.fecha)}${
        t.lugar ? ` · ${t.lugar}` : ""
      }`,
    }));

  return (
    <>
      <PageHeader
        title="Recordatorios"
        subtitle="Avisos fraternales por WhatsApp a los HH∴ del Taller"
      >
        <Badge tone={proveedor === "demo" ? "neutral" : "success"}>
          <ShieldCheck className="mr-1 size-3.5" />
          {proveedorLabel(proveedor)}
        </Badge>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Pendientes"
          value={totalPendientes}
          tone="warning"
          hint="Por enviar"
          icon={<Clock className="size-5" />}
        />
        <StatCard
          label="Enviados"
          value={totalEnviados}
          tone="success"
          hint="Entregados por WhatsApp"
          icon={<CheckCircle2 className="size-5" />}
        />
        <StatCard
          label="Con error"
          value={totalError}
          tone="danger"
          hint="Requieren reintento"
          icon={<XCircle className="size-5" />}
        />
        <StatCard
          label="Tasa de entrega"
          value={`${entrega}%`}
          tone="info"
          hint="Enviados sobre activos"
          icon={<Send className="size-5" />}
        />
      </div>

      {escribir ? (
        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GeneradorObolos enMora={obolos.length} plantillas={plantillasObolo} />
          <GeneradorCitacion tenidas={opcionesTenidas} plantillas={plantillasCitacion} />
        </div>
      ) : (
        <Card className="mb-8 p-4">
          <p className="text-sm text-muted">
            Solo Secretaría, Tesorería o el V∴M∴ pueden generar y enviar
            recordatorios.
          </p>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Recordatorios
        </h2>
        <Card className="overflow-hidden">
          {lista.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Destinatario</TH>
                  <TH>Tipo</TH>
                  <TH>Mensaje</TH>
                  <TH>Programado</TH>
                  <TH>Estado</TH>
                  {escribir ? <TH className="text-right">Acciones</TH> : null}
                </TR>
              </THead>
              <TBody>
                {lista.map((r) => {
                  const m = r.miembro_id ? porMiembro.get(r.miembro_id) : null;
                  const nombre = m ? nombreCompleto(m) : "Todos los HH∴";
                  return (
                    <TR key={r.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={nombre} src={m?.foto_url} size={32} />
                          <div className="leading-tight">
                            <p className="font-medium text-midnight">{nombre}</p>
                            <p className="text-xs text-muted">
                              {m ? gradoAbrev(m.grado) : "Citación general"}
                            </p>
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <TipoRecordatorioBadge tipo={r.tipo} />
                      </TD>
                      <TD className="max-w-sm">
                        <p className="line-clamp-2 whitespace-pre-line text-sm text-foreground">
                          {r.mensaje}
                        </p>
                      </TD>
                      <TD className="whitespace-nowrap text-muted">
                        <span className="inline-flex flex-col leading-tight">
                          <span>{formatFechaHora(r.programado_para)}</span>
                          {r.enviado_at ? (
                            <span className="text-xs text-success">
                              Enviado {formatFechaHora(r.enviado_at)}
                            </span>
                          ) : null}
                        </span>
                      </TD>
                      <TD>
                        <EstadoRecordatorioBadge estado={r.estado} />
                      </TD>
                      {escribir ? (
                        <TD className="text-right">
                          <AccionesRecordatorio id={r.id} estado={r.estado} />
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
                icon={<MessageCircle className="size-8" />}
                title="Sin recordatorios"
                description={
                  escribir
                    ? "Genere recordatorios de óbolos en mora o una citación a tenida para comenzar."
                    : "Aún no se han generado recordatorios en el Taller."
                }
              />
            </div>
          )}
        </Card>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
            <History className="size-4" />
            Historial de enviados
          </h2>
          {escribir ? <ExportarHistorial disabled={enviados.length === 0} /> : null}
        </div>
        <Card>
          {enviados.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Destinatario</TH>
                  <TH>Tipo</TH>
                  <TH>Mensaje</TH>
                  <TH>Enviado</TH>
                </TR>
              </THead>
              <TBody>
                {enviados.map((r) => {
                  const m = r.miembro_id ? porMiembro.get(r.miembro_id) : null;
                  const nombre = m ? nombreCompleto(m) : "Todos los HH∴";
                  return (
                    <TR key={r.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={nombre} src={m?.foto_url} size={32} />
                          <div className="leading-tight">
                            <p className="font-medium text-midnight">{nombre}</p>
                            <p className="text-xs text-muted">
                              {m ? gradoAbrev(m.grado) : "Citación general"}
                            </p>
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <TipoRecordatorioBadge tipo={r.tipo} />
                      </TD>
                      <TD className="max-w-sm">
                        <p className="line-clamp-2 whitespace-pre-line text-sm text-foreground">
                          {r.mensaje}
                        </p>
                      </TD>
                      <TD className="whitespace-nowrap text-success">
                        {formatFechaHora(r.enviado_at)}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<History className="size-8" />}
                title="Sin envíos todavía"
                description="Cuando envíe recordatorios por WhatsApp, quedarán registrados aquí."
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
