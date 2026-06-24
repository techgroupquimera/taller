/**
 * Tenidas — listado de sesiones del Taller.
 * Filtros (tipo/grado/estado), badge de quórum por tenida, y dos secciones:
 * Próximas (programadas) y Realizadas/Suspendidas, con conteo.
 * Server Component async: lee del repo y delega cálculos a ./logic.
 */
import { CalendarDays, CalendarPlus, MapPin, Users, ShieldCheck, Lock } from "lucide-react";
import {
  PageHeader,
  ButtonLink,
  Card,
  Badge,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  EmptyState,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFechaHora, gradoAbrev } from "@/lib/format";
import { visiblePorGrado, ocultosPorGrado } from "@/lib/grados";
import { gradoUsuario } from "@/lib/grados-server";
import type { Tenida, Asistencia } from "@/lib/types";
import { EstadoBadge, TipoBadge } from "./_ui";
import { TenidasFiltros } from "./tenidas-filtros";
import {
  agruparTenidas,
  conteoPresentesPorTenida,
  contarPorEstado,
  filtrarTenidas,
  QUORUM_MIN,
} from "./logic";

export const dynamic = "force-dynamic";

function QuorumBadge({ presentesHermanos }: { presentesHermanos: number }) {
  const hay = presentesHermanos >= QUORUM_MIN;
  return (
    <Badge tone={hay ? "success" : "neutral"}>
      <ShieldCheck className="mr-1 size-3" />
      {hay ? "Quórum" : `${presentesHermanos}/${QUORUM_MIN}`}
    </Badge>
  );
}

function TablaTenidas({
  tenidas,
  conteoPresentes,
  conteoHermanos,
}: {
  tenidas: Tenida[];
  conteoPresentes: Map<string, number>;
  conteoHermanos: Map<string, number>;
}) {
  return (
    <Table>
      <THead>
        <TR>
          <TH>Fecha y hora</TH>
          <TH>Tipo</TH>
          <TH className="text-center">Grado</TH>
          <TH>Lugar</TH>
          <TH>Estado</TH>
          <TH className="text-center">Asistentes</TH>
          <TH className="text-center">Quórum</TH>
        </TR>
      </THead>
      <TBody>
        {tenidas.map((t) => {
          const presentes = conteoPresentes.get(t.id) ?? 0;
          const hermanos = conteoHermanos.get(t.id) ?? 0;
          return (
            <TR key={t.id} className="cursor-default">
              <TD>
                <a
                  href={`/tenidas/${t.id}`}
                  className="font-medium text-midnight hover:text-gold hover:underline"
                >
                  {formatFechaHora(t.fecha)}
                </a>
              </TD>
              <TD>
                <TipoBadge tipo={t.tipo} />
              </TD>
              <TD className="text-center">
                <Badge tone="gold">{gradoAbrev(t.grado)}</Badge>
              </TD>
              <TD className="text-muted">
                {t.lugar ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-gold" />
                    {t.lugar}
                  </span>
                ) : (
                  "—"
                )}
              </TD>
              <TD>
                <EstadoBadge estado={t.estado} />
              </TD>
              <TD className="text-center">
                <span className="inline-flex items-center gap-1 text-muted">
                  <Users className="size-3.5" />
                  {presentes}
                </span>
              </TD>
              <TD className="text-center">
                <QuorumBadge presentesHermanos={hermanos} />
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}

export default async function TenidasPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; grado?: string; estado?: string }>;
}) {
  const { tipo, grado, estado } = await searchParams;

  const [tenidasTodas, asistencias, escribir, gradoMax] = await Promise.all([
    repo.list<Tenida>("tenida"),
    repo.list<Asistencia>("asistencia"),
    puedeEscribir("tenidas"),
    gradoUsuario(),
  ]);

  // Acceso por grado: un HH∴ ve sólo tenidas de grado ≤ su grado.
  const tenidas = visiblePorGrado(tenidasTodas, gradoMax);
  const ocultas = ocultosPorGrado(tenidasTodas, gradoMax);

  // Conteos de asistencia por tenida (total presentes y sólo HH∴ para quórum).
  const conteoPresentes = conteoPresentesPorTenida(asistencias);
  const conteoHermanos = conteoPresentesPorTenida(
    asistencias.filter((a) => !a.es_visitante)
  );

  // Aplica filtros opcionales y agrupa.
  const filtradas = filtrarTenidas(tenidas, { tipo, grado, estado });
  const { proximas, realizadas, conteoProximas, conteoRealizadas } =
    agruparTenidas(filtradas);

  const totalRealizadas = contarPorEstado(tenidas, "realizada");
  const hayFiltro = Boolean(tipo || grado || estado);

  return (
    <>
      <PageHeader
        title="Tenidas"
        subtitle="Sesiones del Taller · convocatorias y trabajos en logia"
      >
        {escribir ? (
          <ButtonLink href="/tenidas/nueva" variant="gold">
            <CalendarPlus className="size-4" />
            Convocar tenida
          </ButtonLink>
        ) : null}
      </PageHeader>

      {ocultas > 0 ? (
        <div className="mb-6 flex items-start gap-2 rounded-[var(--radius)] border border-gold/30 bg-gold/10 p-3 text-sm text-midnight">
          <Lock className="mt-0.5 size-4 shrink-0 text-gold" />
          <span>
            {ocultas}{" "}
            {ocultas === 1
              ? "tenida de grados superiores no es visible"
              : "tenidas de grados superiores no son visibles"}{" "}
            para su grado.
          </span>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Próximas"
          value={contarPorEstado(tenidas, "programada")}
          tone="info"
          hint="Tenidas programadas"
          icon={<CalendarDays className="size-5" />}
        />
        <StatCard
          label="Realizadas"
          value={totalRealizadas}
          tone="success"
          hint="Trabajos celebrados"
        />
        <StatCard
          label="Total convocadas"
          value={tenidas.length}
          tone="gold"
          hint="Histórico del Taller"
        />
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-muted">
            {hayFiltro
              ? `${filtradas.length} ${filtradas.length === 1 ? "tenida coincide" : "tenidas coinciden"} con el filtro`
              : "Filtre por tipo, grado o estado"}
          </p>
          <TenidasFiltros />
        </div>
      </Card>

      <section className="mb-8">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Próximas tenidas
          <Badge tone="info">{conteoProximas}</Badge>
        </h2>
        <Card>
          {proximas.length ? (
            <TablaTenidas
              tenidas={proximas}
              conteoPresentes={conteoPresentes}
              conteoHermanos={conteoHermanos}
            />
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<CalendarDays className="size-8" />}
                title={hayFiltro ? "Sin tenidas próximas que coincidan" : "No hay tenidas programadas"}
                description={
                  hayFiltro
                    ? "Ajuste los filtros para ver más tenidas programadas."
                    : "Convoque la próxima tenida para citar a los HH∴ del Taller."
                }
                action={
                  escribir && !hayFiltro ? (
                    <ButtonLink href="/tenidas/nueva" variant="gold" size="sm">
                      <CalendarPlus className="size-4" />
                      Convocar tenida
                    </ButtonLink>
                  ) : undefined
                }
              />
            </div>
          )}
        </Card>
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Tenidas realizadas
          <Badge tone="neutral">{conteoRealizadas}</Badge>
        </h2>
        <Card>
          {realizadas.length ? (
            <TablaTenidas
              tenidas={realizadas}
              conteoPresentes={conteoPresentes}
              conteoHermanos={conteoHermanos}
            />
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<CalendarDays className="size-8" />}
                title={hayFiltro ? "Sin tenidas realizadas que coincidan" : "Aún no hay tenidas realizadas"}
                description={
                  hayFiltro
                    ? "Ajuste los filtros para ver más tenidas del histórico."
                    : "Cuando una tenida se celebre, aparecerá aquí con su registro de asistencia."
                }
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
