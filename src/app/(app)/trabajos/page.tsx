/**
 * Trabajos / Planchas — archivo de los trabajos de arquitectura del Taller.
 * Server Component async: lee del repo, aplica filtros (searchParams) y
 * renderiza la agenda de presentaciones y el archivo en tabla.
 */
import { ScrollText, FilePlus2, CalendarClock, CheckCircle2, FileStack, Search, Lock } from "lucide-react";
import {
  PageHeader,
  ButtonLink,
  Card,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  EmptyState,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFecha, formatFechaHora, gradoAbrev, gradoLabel, nombreCompleto } from "@/lib/format";
import { visiblePorGrado, ocultosPorGrado } from "@/lib/grados";
import { gradoUsuario } from "@/lib/grados-server";
import {
  ESTADO_PLANCHA_LABEL,
  type Plancha,
  type Miembro,
  type Tenida,
  type Cuerpo,
  type EstadoPlancha,
} from "@/lib/types";
import { EstadoPlanchaBadge } from "./_ui";
import {
  ESTADOS_PLANCHA,
  GRADOS_PLANCHA,
  filtrarPlanchas,
  hayFiltroActivo,
  ordenarPorFechaDesc,
  agendaPresentaciones,
  calcularMetricas,
  contarPorGrado,
  temasDisponibles,
  type FiltroPlanchas,
} from "./logic";

export const dynamic = "force-dynamic";

type Filtros = {
  q?: string;
  autor?: string;
  grado?: string;
  estado?: string;
  tema?: string;
};

export default async function TrabajosPage({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  const sp = await searchParams;
  const [planchasTodas, miembros, tenidas, cuerpos, escribir, gradoMax] = await Promise.all([
    repo.list<Plancha>("plancha"),
    repo.list<Miembro>("miembro"),
    repo.list<Tenida>("tenida"),
    repo.list<Cuerpo>("cuerpo"),
    puedeEscribir("trabajos"),
    gradoUsuario(),
  ]);

  // Acceso por grado: un HH∴ ve sólo planchas de grado ≤ su grado.
  const planchas = visiblePorGrado(planchasTodas, gradoMax);
  const ocultas = ocultosPorGrado(planchasTodas, gradoMax);

  const miembroById = new Map(miembros.map((m) => [m.id, m]));
  const tenidaById = new Map(tenidas.map((t) => [t.id, t]));
  const cuerpoById = new Map(cuerpos.map((c) => [c.id, c]));

  // Nombre corto del cuerpo de una plancha (si tiene cuerpo asignado).
  const nombreCuerpo = (p: Plancha): string | null => {
    const c = p.cuerpo_id ? cuerpoById.get(p.cuerpo_id) : null;
    return c ? c.abreviatura ?? c.nombre : null;
  };

  const autor = (p: Plancha) => {
    const m = p.autor_id ? miembroById.get(p.autor_id) : null;
    return m ? `Q∴H∴ ${nombreCompleto(m)}` : "Sin asignar";
  };

  // Temas disponibles para el filtro (vía logic pura).
  const temas = temasDisponibles(planchas);

  // Autores que efectivamente firman alguna plancha (para el filtro).
  const autoresConPlancha = Array.from(
    new Set(planchas.map((p) => p.autor_id).filter((id): id is string => Boolean(id)))
  )
    .map((id) => ({ id, nombre: miembroById.get(id) ? nombreCompleto(miembroById.get(id)!) : "—" }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  // ── Filtros desde searchParams (normalizados al tipo de logic) ──
  const filtro: FiltroPlanchas = {
    q: sp.q && sp.q.length ? sp.q : null,
    autor: sp.autor && sp.autor.length ? sp.autor : null,
    grado: sp.grado ? Number(sp.grado) : null,
    estado:
      sp.estado && ESTADOS_PLANCHA.includes(sp.estado as EstadoPlancha)
        ? (sp.estado as EstadoPlancha)
        : null,
    tema: sp.tema && sp.tema.length ? sp.tema : null,
  };
  const hayFiltro = hayFiltroActivo(filtro);

  // Archivo filtrado y ordenado (más recientes primero), vía logic pura.
  const archivo = ordenarPorFechaDesc(filtrarPlanchas(planchas, filtro));

  // Agenda sobre el total (no el filtro).
  const agenda = agendaPresentaciones(planchas);

  // Métricas y contador por grado (sobre el total).
  const { total, presentadas, aprobadas, enAgenda } = calcularMetricas(planchas);
  const porGrado = contarPorGrado(planchas);

  return (
    <>
      <PageHeader
        title="Trabajos · Planchas"
        subtitle="Archivo de planchas de arquitectura presentadas en logia."
      >
        {escribir ? (
          <ButtonLink href="/trabajos/nueva" variant="gold">
            <FilePlus2 className="size-4" />
            Subir plancha
          </ButtonLink>
        ) : null}
      </PageHeader>

      {ocultas > 0 ? (
        <div className="mb-6 flex items-start gap-2 rounded-[var(--radius)] border border-gold/30 bg-gold/10 p-3 text-sm text-midnight">
          <Lock className="mt-0.5 size-4 shrink-0 text-gold" />
          <span>
            {ocultas}{" "}
            {ocultas === 1
              ? "plancha de grados superiores no es visible"
              : "planchas de grados superiores no son visibles"}{" "}
            para su grado.
          </span>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="En el archivo"
          value={total}
          tone="gold"
          hint="Total de planchas"
          icon={<FileStack className="size-5" />}
        />
        <StatCard
          label="En agenda"
          value={enAgenda}
          tone="info"
          hint="Borrador o presentadas"
          icon={<CalendarClock className="size-5" />}
        />
        <StatCard
          label="Presentadas"
          value={presentadas}
          tone="info"
          hint="Leídas en tenida"
        />
        <StatCard
          label="Aprobadas"
          value={aprobadas}
          tone="success"
          hint="Visadas por el Taller"
          icon={<CheckCircle2 className="size-5" />}
        />
      </div>

      {/* ── Contador por grado ── */}
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Planchas por grado:
        </span>
        {GRADOS_PLANCHA.map((g) => (
          <a
            key={g}
            href={`/trabajos?grado=${g}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs hover:border-gold/50 hover:bg-surface-2/60"
          >
            <span className="font-medium text-midnight">{gradoLabel(g)}</span>
            <Badge tone={g === 3 ? "gold" : "neutral"}>{porGrado[g] ?? 0}</Badge>
          </a>
        ))}
      </div>

      {/* ── Agenda de presentaciones ── */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Agenda de presentaciones
        </h2>
        <Card>
          {agenda.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Plancha</TH>
                  <TH>Autor</TH>
                  <TH className="text-center">Grado</TH>
                  <TH>Tenida</TH>
                  <TH>Estado</TH>
                </TR>
              </THead>
              <TBody>
                {agenda.map((p) => {
                  const ten = p.tenida_id ? tenidaById.get(p.tenida_id) : null;
                  return (
                    <TR key={p.id}>
                      <TD>
                        <a
                          href={`/trabajos/${p.id}`}
                          className="font-medium text-midnight hover:text-gold hover:underline"
                        >
                          {p.titulo}
                        </a>
                        {p.tema ? (
                          <span className="ml-2 text-xs text-muted">· {p.tema}</span>
                        ) : null}
                      </TD>
                      <TD className="text-muted">{autor(p)}</TD>
                      <TD className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Badge tone="gold">{gradoAbrev(p.grado)}</Badge>
                          {nombreCuerpo(p) ? (
                            <span className="text-xs text-muted">{nombreCuerpo(p)}</span>
                          ) : null}
                        </div>
                      </TD>
                      <TD className="text-muted">
                        {ten ? (
                          <a
                            href={`/tenidas/${ten.id}`}
                            className="inline-flex items-center gap-1 hover:text-gold hover:underline"
                          >
                            <CalendarClock className="size-3.5 text-gold" />
                            {formatFechaHora(ten.fecha)}
                          </a>
                        ) : (
                          <span className="italic text-muted/70">Sin programar</span>
                        )}
                      </TD>
                      <TD>
                        <EstadoPlanchaBadge estado={p.estado} />
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<CalendarClock className="size-8" />}
                title="Sin trabajos en agenda"
                description="No hay planchas en borrador ni pendientes de presentar."
              />
            </div>
          )}
        </Card>
      </section>

      {/* ── Filtros del archivo ── */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Archivo de planchas
          </h2>
          <span className="text-xs text-muted">
            {archivo.length === total
              ? `${total} ${total === 1 ? "plancha" : "planchas"}`
              : `${archivo.length} de ${total}`}
          </span>
        </div>

        <Card className="mb-4 p-4">
          <form className="flex flex-wrap items-end gap-3" method="get">
            <div className="min-w-56 flex-1">
              <label className="mb-1 block text-xs font-medium text-muted">Buscar</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  name="q"
                  defaultValue={filtro.q ?? ""}
                  placeholder="Título o tema…"
                  className="h-9 w-full rounded-[var(--radius)] border border-border bg-surface pl-8 pr-3 text-sm"
                />
              </div>
            </div>

            <div className="min-w-44">
              <label className="mb-1 block text-xs font-medium text-muted">Autor</label>
              <select
                name="autor"
                defaultValue={filtro.autor ?? ""}
                className="h-9 w-full rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
              >
                <option value="">Todos</option>
                {autoresConPlancha.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-36">
              <label className="mb-1 block text-xs font-medium text-muted">Grado</label>
              <select
                name="grado"
                defaultValue={filtro.grado ? String(filtro.grado) : ""}
                className="h-9 w-full rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
              >
                <option value="">Todos</option>
                {GRADOS_PLANCHA.map((g) => (
                  <option key={g} value={g}>
                    {gradoAbrev(g)}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-40">
              <label className="mb-1 block text-xs font-medium text-muted">Estado</label>
              <select
                name="estado"
                defaultValue={filtro.estado ?? ""}
                className="h-9 w-full rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
              >
                <option value="">Todos</option>
                {ESTADOS_PLANCHA.map((s) => (
                  <option key={s} value={s}>
                    {ESTADO_PLANCHA_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-44">
              <label className="mb-1 block text-xs font-medium text-muted">Tema</label>
              <select
                name="tema"
                defaultValue={filtro.tema ?? ""}
                className="h-9 w-full rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
              >
                <option value="">Todos</option>
                {temas.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] bg-midnight px-4 text-sm font-medium text-white hover:bg-midnight-600"
              >
                Filtrar
              </button>
              {hayFiltro ? (
                <a
                  href="/trabajos"
                  className="inline-flex h-9 items-center rounded-[var(--radius)] border border-border px-3 text-sm text-muted hover:bg-surface-2"
                >
                  Limpiar
                </a>
              ) : null}
            </div>
          </form>
        </Card>

        <Card>
          {archivo.length ? (
            <Table>
              <THead>
                <TR>
                  <TH>Título</TH>
                  <TH>Autor</TH>
                  <TH className="text-center">Grado</TH>
                  <TH>Tema</TH>
                  <TH>Estado</TH>
                  <TH>Fecha</TH>
                </TR>
              </THead>
              <TBody>
                {archivo.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <a
                        href={`/trabajos/${p.id}`}
                        className="font-medium text-midnight hover:text-gold hover:underline"
                      >
                        {p.titulo}
                      </a>
                    </TD>
                    <TD className="text-muted">{autor(p)}</TD>
                    <TD className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Badge tone="gold">{gradoAbrev(p.grado)}</Badge>
                        {nombreCuerpo(p) ? (
                          <span className="text-xs text-muted">{nombreCuerpo(p)}</span>
                        ) : null}
                      </div>
                    </TD>
                    <TD className="text-muted">{p.tema ?? "—"}</TD>
                    <TD>
                      <EstadoPlanchaBadge estado={p.estado} />
                    </TD>
                    <TD className="text-muted">{formatFecha(p.fecha)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<ScrollText className="size-8" />}
                title={hayFiltro ? "Sin planchas con esos filtros" : "Aún no hay planchas"}
                description={
                  hayFiltro
                    ? "Ajuste o limpie los filtros para ver más trabajos del archivo."
                    : "Cuando un HH∴ suba su trabajo de arquitectura, aparecerá aquí."
                }
                action={
                  !hayFiltro && escribir ? (
                    <ButtonLink href="/trabajos/nueva" variant="gold" size="sm">
                      <FilePlus2 className="size-4" />
                      Subir plancha
                    </ButtonLink>
                  ) : hayFiltro ? (
                    <ButtonLink href="/trabajos" variant="secondary" size="sm">
                      Limpiar filtros
                    </ButtonLink>
                  ) : undefined
                }
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
