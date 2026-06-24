import Link from "next/link";
import { Building2, Layers, Users, ChevronRight } from "lucide-react";
import { repo } from "@/lib/data/repo";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  StatCard,
  EmptyState,
} from "@/components/ui";
import type { Cuerpo, Taller, Miembro, MiembroTaller } from "@/lib/types";
import {
  ordenarCuerpos,
  agruparTalleresPorCuerpo,
  contarMiembrosDeCuerpo,
  contarMiembrosDeTaller,
  rangoGradosCuerpo,
  resumenCuerpos,
} from "./logic";

export default async function CuerposPage() {
  const [cuerpos, talleres, , miembroTalleres] = await Promise.all([
    repo.list<Cuerpo>("cuerpo"),
    repo.list<Taller>("taller"),
    repo.list<Miembro>("miembro"),
    repo.list<MiembroTaller>("miembro_taller"),
  ]);

  const cuerposOrden = ordenarCuerpos(cuerpos);
  const talleresPorCuerpo = agruparTalleresPorCuerpo(cuerpos, talleres);
  const resumen = resumenCuerpos(cuerpos, talleres, miembroTalleres);

  return (
    <>
      <PageHeader
        title="Supremo Consejo"
        subtitle="Estructura de los cuerpos filosóficos del escocismo (IV°–XXXIII°)"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Cuerpos" value={resumen.totalCuerpos} icon={<Building2 size={22} />} />
        <StatCard label="Talleres" value={resumen.totalTalleres} icon={<Layers size={22} />} tone="gold" />
        <StatCard label="Miembros" value={resumen.totalMiembros} icon={<Users size={22} />} />
      </div>

      {cuerposOrden.length === 0 ? (
        <Card>
          <div className="p-6">
            <EmptyState
              icon={<Building2 size={28} />}
              title="No hay cuerpos registrados"
              description="Aún no se ha cargado la estructura del Supremo Consejo. Cuando se registren los cuerpos y talleres aparecerán aquí."
            />
          </div>
        </Card>
      ) : (
        <div className="grid gap-5">
          {cuerposOrden.map((cuerpo) => {
            const talleresCuerpo = talleresPorCuerpo.get(cuerpo.id) ?? [];
            const totalMiembros = contarMiembrosDeCuerpo(
              cuerpo.id,
              talleres,
              miembroTalleres,
            );
            return (
              <Card key={cuerpo.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/cuerpos/${cuerpo.id}`}
                        className="group inline-flex items-center gap-2"
                      >
                        <CardTitle className="group-hover:underline">
                          {cuerpo.abreviatura ?? cuerpo.nombre}
                        </CardTitle>
                        <ChevronRight
                          size={18}
                          className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                        />
                      </Link>
                      {cuerpo.abreviatura ? (
                        <p className="mt-1 text-sm text-muted">{cuerpo.nombre}</p>
                      ) : null}
                    </div>
                    <Badge tone="gold">{rangoGradosCuerpo(cuerpo)}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-3 flex flex-wrap gap-4 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers size={14} />
                      {talleresCuerpo.length}{" "}
                      {talleresCuerpo.length === 1 ? "taller" : "talleres"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={14} />
                      {totalMiembros} {totalMiembros === 1 ? "miembro" : "miembros"}
                    </span>
                  </div>

                  {talleresCuerpo.length === 0 ? (
                    <p className="text-sm text-muted">
                      Este cuerpo no tiene talleres registrados.
                    </p>
                  ) : (
                    <Table>
                      <THead>
                        <TR>
                          <TH className="pl-4">Taller</TH>
                          <TH>N°</TH>
                          <TH className="text-right pr-4">Miembros</TH>
                        </TR>
                      </THead>
                      <TBody>
                        {talleresCuerpo.map((taller) => (
                          <TR key={taller.id}>
                            <TD className="pl-4">
                              <span className="font-medium text-midnight">
                                {taller.nombre}
                              </span>
                              {taller.oriente ? (
                                <span className="block text-xs text-muted">
                                  Or∴ de {taller.oriente}
                                </span>
                              ) : null}
                            </TD>
                            <TD>
                              {taller.numero != null ? (
                                <span className="text-foreground">N° {taller.numero}</span>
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
            );
          })}
        </div>
      )}
    </>
  );
}
