import Link from "next/link";
import { CalendarCheck, ClipboardList, BarChart3, ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  EmptyState,
} from "@/components/ui";
import { formatFechaHora, nombreCompleto, gradoAbrev } from "@/lib/format";
import {
  TIPO_TENIDA_LABEL,
  type Tenida,
  type Asistencia,
  type Miembro,
  type EstadoAsistencia,
} from "@/lib/types";
import { PasarLista } from "./pasar-lista";
import {
  ordenarTenidas,
  resolverTenidaSeleccionada,
  miembrosActivos,
  convocablesPorGrado,
  inicialesPorMiembro,
  visitantesDeTenida,
  tenidasRealizadas,
  rankingOrdenado,
  promedioAsistencia,
  tonoTipoTenida,
  tonoEstadoTenida,
  tonoPorcentaje,
  esCampoRanking,
  esDireccionOrden,
  type CampoRanking,
  type DireccionOrden,
} from "./logic";

const ESTADO_TENIDA_LABEL: Record<Tenida["estado"], string> = {
  realizada: "Realizada",
  suspendida: "Suspendida",
  programada: "Programada",
};

export default async function AsistenciasPage({
  searchParams,
}: {
  searchParams: Promise<{ tenida?: string; orden?: string; dir?: string }>;
}) {
  const { tenida: tenidaParam, orden: ordenParam, dir: dirParam } = await searchParams;

  const [tenidas, miembros, todasAsistencias, puedeEditar] = await Promise.all([
    repo.list<Tenida>("tenida"),
    repo.list<Miembro>("miembro"),
    repo.list<Asistencia>("asistencia"),
    puedeEscribir("asistencias"),
  ]);

  if (tenidas.length === 0) {
    return (
      <>
        <PageHeader title="Asistencias" subtitle="Pase de lista y quórum de las tenidas" />
        <EmptyState
          icon={<CalendarCheck size={32} />}
          title="Aún no hay tenidas"
          description="Programe una tenida en el módulo correspondiente para poder pasar lista."
        />
      </>
    );
  }

  const seleccionada = resolverTenidaSeleccionada(tenidas, tenidaParam)!;
  const ordenadas = ordenarTenidas(tenidas);
  const activos = miembrosActivos(miembros);

  // Convocables a la tenida seleccionada: solo HH∴ de grado ≥ grado de la tenida.
  const convocables = convocablesPorGrado(activos, seleccionada.grado);

  // Estado inicial del pase de lista para la tenida seleccionada.
  const iniciales = inicialesPorMiembro(todasAsistencias, seleccionada.id);
  const visitantesIniciales = visitantesDeTenida(todasAsistencias, seleccionada.id);

  // ── Ranking: % de presencia de cada HH∴ sobre tenidas realizadas ──
  const realizadas = tenidasRealizadas(tenidas);
  const totalRealizadas = realizadas.length;
  const campo: CampoRanking = esCampoRanking(ordenParam) ? ordenParam : "pct";
  const direccion: DireccionOrden = esDireccionOrden(dirParam)
    ? dirParam
    : campo === "nombre"
    ? "asc"
    : "desc";
  const ranking = rankingOrdenado(activos, todasAsistencias, realizadas, campo, direccion);
  const promedio = promedioAsistencia(ranking);

  // Link para alternar orden de una columna del ranking (conserva la tenida).
  const ordenarHref = (col: CampoRanking) => {
    const nextDir: DireccionOrden =
      campo === col ? (direccion === "asc" ? "desc" : "asc") : col === "nombre" ? "asc" : "desc";
    const sp = new URLSearchParams();
    sp.set("tenida", seleccionada.id);
    sp.set("orden", col);
    sp.set("dir", nextDir);
    return `/asistencias?${sp.toString()}`;
  };

  const IconoOrden = ({ col }: { col: CampoRanking }) => {
    if (campo !== col) return <ChevronsUpDown size={13} className="opacity-40" />;
    return direccion === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const miembrosSlim = convocables.map((m) => ({
    id: m.id,
    nombres: m.nombres,
    apellidos: m.apellidos,
    grado: m.grado,
    foto_url: m.foto_url,
  }));

  return (
    <>
      <PageHeader
        title="Asistencias"
        subtitle="Pase de lista, quórum y presencia de los HH∴ del Taller"
      />

      {/* Selector de tenida */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList size={18} className="text-gold" /> Tenida
          </CardTitle>
          <CardDescription>Seleccione la sesión para pasar lista o consultar.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {ordenadas.map((t) => {
              const activa = t.id === seleccionada.id;
              return (
                <Link
                  key={t.id}
                  href={`/asistencias?tenida=${t.id}`}
                  className={`flex flex-col gap-1 rounded-[var(--radius)] border px-4 py-3 text-sm transition-colors ${
                    activa
                      ? "border-gold bg-gold/10"
                      : "border-border bg-surface hover:bg-surface-2/60"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {formatFechaHora(t.fecha)}
                    </span>
                    <Badge tone={tonoTipoTenida(t.tipo)}>{TIPO_TENIDA_LABEL[t.tipo]}</Badge>
                  </span>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    <span>{gradoAbrev(t.grado)}</span>
                    <span>·</span>
                    <Badge tone={tonoEstadoTenida(t.estado)}>
                      {ESTADO_TENIDA_LABEL[t.estado]}
                    </Badge>
                  </span>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Pase de lista en vivo */}
      {activos.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={32} />}
          title="No hay hermanos activos"
          description="Registre hermanos activos en el Cuadro Lógico para pasar lista."
        />
      ) : convocables.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={32} />}
          title="Sin hermanos convocables a este grado"
          description={`A una tenida de ${gradoAbrev(seleccionada.grado)} solo pueden asistir HH∴ de grado igual o superior. Ningún hermano activo cumple ese grado.`}
        />
      ) : (
        <PasarLista
          key={seleccionada.id}
          tenidaId={seleccionada.id}
          miembros={miembrosSlim}
          iniciales={iniciales}
          visitantesIniciales={visitantesIniciales}
          puedeEditar={puedeEditar}
        />
      )}

      {/* Panel: ranking de asistencia por hermano */}
      <div className="mt-8">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 size={18} className="text-gold" /> Ranking de asistencia
              </CardTitle>
              <CardDescription>
                Presencia histórica sobre {totalRealizadas}{" "}
                {totalRealizadas === 1 ? "tenida realizada" : "tenidas realizadas"}.
              </CardDescription>
            </div>
            {totalRealizadas > 0 ? (
              <Badge tone={tonoPorcentaje(promedio)}>Promedio del Taller {promedio}%</Badge>
            ) : null}
          </CardHeader>
          <CardContent>
            {totalRealizadas === 0 ? (
              <p className="py-2 text-sm text-muted">
                Todavía no hay tenidas realizadas para calcular asistencia.
              </p>
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>
                      <Link href={ordenarHref("nombre")} className="inline-flex items-center gap-1 hover:text-foreground">
                        Hermano <IconoOrden col="nombre" />
                      </Link>
                    </TH>
                    <TH className="text-center">
                      <Link href={ordenarHref("presentes")} className="inline-flex items-center gap-1 hover:text-foreground">
                        Presencias <IconoOrden col="presentes" />
                      </Link>
                    </TH>
                    <TH className="text-center">
                      <Link href={ordenarHref("justificadas")} className="inline-flex items-center gap-1 hover:text-foreground">
                        Justific. <IconoOrden col="justificadas" />
                      </Link>
                    </TH>
                    <TH className="w-1/3">
                      <Link href={ordenarHref("pct")} className="inline-flex items-center gap-1 hover:text-foreground">
                        % asistencia <IconoOrden col="pct" />
                      </Link>
                    </TH>
                  </TR>
                </THead>
                <TBody>
                  {ranking.map((h) => (
                    <TR key={h.miembro.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <Avatar nombre={nombreCompleto(h.miembro)} src={h.miembro.foto_url} size={32} />
                          <div>
                            <p className="font-medium text-foreground">
                              {nombreCompleto(h.miembro)}
                            </p>
                            <p className="text-xs text-muted">{gradoAbrev(h.miembro.grado)}</p>
                          </div>
                        </div>
                      </TD>
                      <TD className="text-center">
                        {h.presentes} / {totalRealizadas}
                      </TD>
                      <TD className="text-center text-muted">{h.justificadas}</TD>
                      <TD>
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/5">
                            <div
                              className={`h-full rounded-full ${
                                h.pct >= 75
                                  ? "bg-success"
                                  : h.pct >= 50
                                  ? "bg-warning"
                                  : "bg-danger"
                              }`}
                              style={{ width: `${h.pct}%` }}
                            />
                          </div>
                          <Badge tone={tonoPorcentaje(h.pct)}>{h.pct}%</Badge>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
