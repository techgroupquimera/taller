import Link from "next/link";
import { UserPlus, Users, Phone } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  Avatar,
  ButtonLink,
  EmptyState,
  StatCard,
} from "@/components/ui";
import {
  ESTADO_MIEMBRO_LABEL,
  type Miembro,
  type Oficio,
  type Cuerpo,
  type EstadoMiembro,
} from "@/lib/types";
import { gradoAbrev, nombreCompleto } from "@/lib/format";
import { CuadroFiltros } from "./cuadro-filtros";
import { ColumnaOrdenable } from "./columna-orden";
import { ESTADO_TONE } from "./estado-meta";
import {
  procesarCuadro,
  resumenCuadro,
  mapaOficiosActivos,
  mapaCuerpos,
  nombreCuerpo,
  parseGradoFiltro,
  antiguedadLabel,
  ESTADOS_MIEMBRO,
  type ColumnaOrden,
  type DireccionOrden,
} from "./logic";

const COLUMNAS: readonly ColumnaOrden[] = ["nombre", "grado", "estado", "antiguedad", "oficio"];

export default async function CuadroPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    grado?: string;
    estado?: string;
    cuerpo?: string;
    orden?: string;
    dir?: string;
  }>;
}) {
  const { q, grado, estado, cuerpo, orden, dir } = await searchParams;

  const [miembros, oficios, cuerpos, escribir] = await Promise.all([
    repo.list<Miembro>("miembro"),
    repo.list<Oficio>("oficio"),
    repo.list<Cuerpo>("cuerpo"),
    puedeEscribir("cuadro"),
  ]);

  const oficioPorMiembro = mapaOficiosActivos(oficios);
  const cuerpoPorId = mapaCuerpos(cuerpos);
  const cuerposOrdenados = [...cuerpos].sort((a, b) => a.orden - b.orden);

  const gradoFiltro = parseGradoFiltro(grado);
  const estadoFiltro = ESTADOS_MIEMBRO.includes(estado as EstadoMiembro)
    ? (estado as EstadoMiembro)
    : null;
  const cuerpoFiltro = cuerpo && cuerpoPorId.has(cuerpo) ? cuerpo : null;
  const ordenCol = COLUMNAS.includes(orden as ColumnaOrden)
    ? (orden as ColumnaOrden)
    : "grado";
  const dirOrden: DireccionOrden = dir === "asc" ? "asc" : "desc";

  const filtrados = procesarCuadro(
    miembros,
    {
      q,
      grado: gradoFiltro,
      estado: estadoFiltro,
      cuerpoId: cuerpoFiltro,
      orden: ordenCol,
      dir: dirOrden,
    },
    oficioPorMiembro,
  );

  const resumen = resumenCuadro(miembros);

  return (
    <>
      <PageHeader
        title="Cuadro lógico"
        subtitle="Registro de los HH∴ del Supremo Consejo Masónico de Santa Cruz"
      >
        {escribir ? (
          <ButtonLink href="/cuadro/nuevo" variant="gold">
            <UserPlus size={16} />
            Nuevo hermano
          </ButtonLink>
        ) : null}
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="HH∴ en cuadro" value={resumen.total} icon={<Users size={22} />} />
        <StatCard label="Activos" value={resumen.activos} tone="success" />
        <StatCard label="Maestros (M∴M∴)" value={resumen.maestros} tone="gold" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <p className="text-sm text-muted">
            {filtrados.length} {filtrados.length === 1 ? "hermano" : "hermanos"} en el listado
          </p>
          <CuadroFiltros
            cuerpos={cuerposOrdenados.map((c) => ({
              id: c.id,
              etiqueta: nombreCuerpo(c),
            }))}
          />
        </div>

        {filtrados.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users size={28} />}
              title="No hay hermanos que coincidan"
              description="Ajuste la búsqueda o los filtros de grado y estado, o registre un nuevo hermano en el cuadro."
              action={
                escribir ? (
                  <ButtonLink href="/cuadro/nuevo" variant="gold" size="sm">
                    <UserPlus size={16} />
                    Nuevo hermano
                  </ButtonLink>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="pl-4">Código Masónico</TH>
                <TH>
                  <ColumnaOrdenable columna="nombre">Hermano</ColumnaOrdenable>
                </TH>
                <TH>
                  <ColumnaOrdenable columna="grado">Grado</ColumnaOrdenable>
                </TH>
                <TH>Cuerpo</TH>
                <TH>
                  <ColumnaOrdenable columna="oficio">Oficio</ColumnaOrdenable>
                </TH>
                <TH>
                  <ColumnaOrdenable columna="estado">Estado</ColumnaOrdenable>
                </TH>
                <TH>
                  <ColumnaOrdenable columna="antiguedad">Antigüedad</ColumnaOrdenable>
                </TH>
                <TH>Teléfono</TH>
              </TR>
            </THead>
            <TBody>
              {filtrados.map((m) => {
                const cargo = oficioPorMiembro.get(m.id);
                const nombre = nombreCompleto(m);
                const cuerpoNombre = m.cuerpo_id ? cuerpoPorId.get(m.cuerpo_id) : null;
                return (
                  <TR key={m.id}>
                    <TD className="pl-4">
                      {m.codigo_masonico ? (
                        <Link
                          href={`/cuadro/${m.id}`}
                          className="font-mono text-sm font-semibold tracking-tight text-gold hover:underline"
                        >
                          {m.codigo_masonico}
                        </Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD>
                      <Link href={`/cuadro/${m.id}`} className="flex items-center gap-3 group">
                        <Avatar nombre={nombre} src={m.foto_url} />
                        <div>
                          <p className="font-medium text-midnight group-hover:underline">{nombre}</p>
                          {m.profesion ? (
                            <p className="text-xs text-muted">{m.profesion}</p>
                          ) : null}
                        </div>
                      </Link>
                    </TD>
                    <TD>
                      <span className="font-medium text-midnight">{gradoAbrev(m.grado)}</span>
                    </TD>
                    <TD>
                      {cuerpoNombre ? (
                        <span className="text-foreground">{cuerpoNombre}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD>
                      {cargo ? (
                        <Badge tone="info">{cargo}</Badge>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD>
                      <Badge tone={ESTADO_TONE[m.estado as EstadoMiembro]}>
                        {ESTADO_MIEMBRO_LABEL[m.estado as EstadoMiembro]}
                      </Badge>
                    </TD>
                    <TD>
                      <span className="text-foreground">{antiguedadLabel(m.fecha_iniciacion)}</span>
                    </TD>
                    <TD>
                      {m.telefono ? (
                        <a
                          href={`https://wa.me/${m.telefono.replace(/[^\d]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-foreground hover:text-midnight"
                        >
                          <Phone size={14} className="text-muted" />
                          {m.telefono}
                        </a>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
