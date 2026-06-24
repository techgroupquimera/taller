import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Layers, Users, Gavel } from "lucide-react";
import { repo } from "@/lib/data/repo";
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
import type {
  Cuerpo,
  Taller,
  Miembro,
  MiembroTaller,
  CargoCuerpo,
} from "@/lib/types";
import { gradoAbrev, gradoLabel, nombreCompleto } from "@/lib/format";
import {
  talleresDeCuerpo,
  miembrosObjetoDeCuerpo,
  contarMiembrosDeTaller,
  rangoGradosCuerpo,
  tallerEtiqueta,
} from "../logic";

export default async function CuerpoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cuerpo = await repo.get<Cuerpo>("cuerpo", id);
  if (!cuerpo) notFound();

  const [talleres, miembros, miembroTalleres, cargos] = await Promise.all([
    repo.list<Taller>("taller"),
    repo.list<Miembro>("miembro"),
    repo.list<MiembroTaller>("miembro_taller"),
    repo.list<CargoCuerpo>("cargo_cuerpo", { cuerpo_id: id }),
  ]);

  const talleresCuerpo = talleresDeCuerpo(id, talleres);
  const miembrosCuerpo = miembrosObjetoDeCuerpo(
    id,
    talleres,
    miembroTalleres,
    miembros,
  );
  const cargosOrden = [...cargos].sort((a, b) => a.orden - b.orden);

  // Mapa taller_id → nombre, para mostrar la pertenencia de cada miembro.
  const tallerPorId = new Map(talleresCuerpo.map((t) => [t.id, t]));
  const tallerIdsCuerpo = new Set(talleresCuerpo.map((t) => t.id));
  const talleresDeMiembro = (miembroId: string): string[] => {
    const nombres = miembroTalleres
      .filter(
        (mt) =>
          mt.activo &&
          mt.miembro_id === miembroId &&
          tallerIdsCuerpo.has(mt.taller_id),
      )
      .map((mt) => {
        const t = tallerPorId.get(mt.taller_id);
        return t ? tallerEtiqueta(t) : null;
      })
      .filter((x): x is string => x != null);
    return nombres;
  };

  return (
    <>
      <PageHeader title={cuerpo.nombre} subtitle={cuerpo.descripcion ?? undefined}>
        <Link
          href="/cuerpos"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-midnight"
        >
          <ArrowLeft size={16} />
          Volver a cuerpos
        </Link>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Badge tone="gold">{rangoGradosCuerpo(cuerpo)}</Badge>
        <span className="text-sm text-muted">
          Grado tope: {gradoLabel(cuerpo.grado_tope)}
        </span>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Talleres" value={talleresCuerpo.length} icon={<Layers size={22} />} tone="gold" />
        <StatCard label="Miembros" value={miembrosCuerpo.length} icon={<Users size={22} />} />
        <StatCard label="Cargos de la oficialidad" value={cargosOrden.length} icon={<Gavel size={22} />} />
      </div>

      <div className="grid gap-5">
        {/* Talleres del cuerpo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers size={18} className="text-muted" />
              Talleres
            </CardTitle>
          </CardHeader>
          <CardContent>
            {talleresCuerpo.length === 0 ? (
              <EmptyState
                icon={<Building2 size={28} />}
                title="Sin talleres"
                description="Este cuerpo no tiene talleres registrados."
              />
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH className="pl-4">Taller</TH>
                    <TH>N°</TH>
                    <TH>Oriente</TH>
                    <TH className="text-right pr-4">Miembros</TH>
                  </TR>
                </THead>
                <TBody>
                  {talleresCuerpo.map((taller) => (
                    <TR key={taller.id}>
                      <TD className="pl-4">
                        <span className="font-medium text-midnight">{taller.nombre}</span>
                      </TD>
                      <TD>
                        {taller.numero != null ? (
                          <span className="text-foreground">N° {taller.numero}</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD>
                        {taller.oriente ? (
                          <span className="text-foreground">{taller.oriente}</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD className="text-right pr-4">
                        {contarMiembrosDeTaller(taller.id, miembroTalleres)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Oficialidad del cuerpo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gavel size={18} className="text-muted" />
              Oficialidad
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cargosOrden.length === 0 ? (
              <EmptyState
                icon={<Gavel size={28} />}
                title="Sin oficialidad registrada"
                description="Aún no se han cargado los cargos de este cuerpo."
              />
            ) : (
              <ol className="grid gap-2 sm:grid-cols-2">
                {cargosOrden.map((cargo) => (
                  <li
                    key={cargo.id}
                    className="flex items-baseline gap-2 rounded-md border border-border px-3 py-2"
                  >
                    <span className="text-xs font-medium text-muted tabular-nums">
                      {cargo.orden}.
                    </span>
                    <span className="text-sm text-midnight">{cargo.nombre}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {/* Miembros del cuerpo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users size={18} className="text-muted" />
              Miembros
            </CardTitle>
          </CardHeader>
          <CardContent>
            {miembrosCuerpo.length === 0 ? (
              <EmptyState
                icon={<Users size={28} />}
                title="Sin miembros"
                description="Ningún hermano pertenece todavía a los talleres de este cuerpo."
              />
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH className="pl-4">Hermano</TH>
                    <TH>Código</TH>
                    <TH>Grado</TH>
                    <TH>Talleres</TH>
                  </TR>
                </THead>
                <TBody>
                  {miembrosCuerpo.map((m) => {
                    const nombre = nombreCompleto(m);
                    return (
                      <TR key={m.id}>
                        <TD className="pl-4">
                          <Link
                            href={`/cuadro/${m.id}`}
                            className="group flex items-center gap-3"
                          >
                            <Avatar nombre={nombre} src={m.foto_url} />
                            <div>
                              <p className="font-medium text-midnight group-hover:underline">
                                {nombre}
                              </p>
                              {m.tratamiento ? (
                                <p className="text-xs text-muted">{m.tratamiento}</p>
                              ) : null}
                            </div>
                          </Link>
                        </TD>
                        <TD>
                          {m.codigo_masonico ? (
                            <span className="font-mono text-sm text-foreground">
                              {m.codigo_masonico}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </TD>
                        <TD>
                          <Badge tone="gold">{gradoAbrev(m.grado)}</Badge>
                        </TD>
                        <TD>
                          <span className="text-sm text-foreground">
                            {talleresDeMiembro(m.id).join(", ") || "—"}
                          </span>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
