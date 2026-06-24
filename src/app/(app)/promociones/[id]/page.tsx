import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, X, AlertTriangle } from "lucide-react";
import { repo } from "@/lib/data/repo";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Avatar,
  ButtonLink,
  EmptyState,
} from "@/components/ui";
import { gradoAbrev, nombreCompleto } from "@/lib/format";
import { gradoCompleto } from "@/lib/grados";
import { gradoUsuario } from "@/lib/grados-server";
import type {
  Miembro,
  RegistroEscocismo,
  Balaustrada,
  Oficio,
  Asistencia,
  Tenida,
} from "@/lib/types";
import { evaluarMiembro } from "../logic";

export default async function FichaPromocionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const miembro = await repo.get<Miembro>("miembro", id);
  if (!miembro) notFound();

  const gradoMax = await gradoUsuario();
  // No revelar hermanos de grado superior al del usuario.
  if (miembro.grado > gradoMax) notFound();

  const [registros, balaustradas, oficios, asistencias, tenidas] = await Promise.all([
    repo.list<RegistroEscocismo>("registro_escocismo", { miembro_id: id }),
    repo.list<Balaustrada>("balaustrada", { miembro_id: id }),
    repo.list<Oficio>("oficio", { miembro_id: id }),
    repo.list<Asistencia>("asistencia", { miembro_id: id }),
    repo.list<Tenida>("tenida"),
  ]);

  const idsTenidasRealizadas = new Set(
    tenidas
      .filter((t) => t.estado === "realizada" && t.grado <= miembro.grado)
      .map((t) => t.id),
  );

  const resultado = evaluarMiembro(miembro, {
    asistencias,
    balaustradas,
    oficios,
    registros,
    idsTenidasRealizadas,
  });

  const nombre = nombreCompleto(miembro);
  const esGradoMaximo = resultado.gradoSiguiente === null;

  return (
    <>
      <PageHeader title="Diagnóstico de promoción" subtitle="Escocismo (REAA)">
        <ButtonLink href="/promociones" variant="ghost">
          <ArrowLeft size={16} />
          Volver
        </ButtonLink>
      </PageHeader>

      {/* Encabezado de identidad */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-5 pt-5 sm:flex-row sm:items-center">
          <Avatar nombre={nombre} src={miembro.foto_url} size={72} className="text-lg" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-midnight">{nombre}</h2>
              <Badge tone="gold">{gradoAbrev(miembro.grado)}</Badge>
              {esGradoMaximo ? (
                <Badge tone="neutral">Grado máximo</Badge>
              ) : resultado.elegible ? (
                <Badge tone="success">Elegible</Badge>
              ) : (
                <Badge tone="warning">Le falta</Badge>
              )}
            </div>
            {miembro.codigo_masonico ? (
              <p className="mt-1 text-sm text-muted">
                Código masónico {miembro.codigo_masonico}
              </p>
            ) : null}
            {!esGradoMaximo && resultado.gradoSiguiente !== null ? (
              <p className="mt-2 inline-flex items-center gap-2 text-sm text-foreground">
                <span className="text-muted">{gradoCompleto(resultado.gradoActual)}</span>
                <ArrowRight size={15} className="text-muted" />
                <span className="font-medium text-midnight">
                  {gradoCompleto(resultado.gradoSiguiente)}
                </span>
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {esGradoMaximo ? (
        <Card>
          <CardContent className="pt-5">
            <EmptyState
              title="Grado máximo alcanzado"
              description="Este hermano ostenta el grado más alto del escocismo; no hay promoción siguiente que evaluar."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Checklist visual */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Requisitos para {gradoAbrev(resultado.gradoSiguiente!)}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {resultado.chequeos.length === 0 ? (
                <p className="text-sm text-muted">No hay chequeos automáticos definidos.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {resultado.chequeos.map((c, i) => (
                    <li key={i} className="flex items-center gap-3 py-3">
                      <span
                        className={
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full " +
                          (c.ok
                            ? "bg-success/15 text-success"
                            : "bg-danger/15 text-danger")
                        }
                        aria-hidden
                      >
                        {c.ok ? <Check size={16} /> : <X size={16} />}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-midnight">{c.label}</p>
                        <p className="text-xs text-muted">Requerido: {c.requerido}</p>
                      </div>
                      <span
                        className={
                          "text-sm font-medium " +
                          (c.ok ? "text-foreground" : "text-danger")
                        }
                      >
                        {c.actual}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Faltantes + regla textual */}
          <div className="space-y-6 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>
                  {resultado.elegible ? "Listo para promoción" : "Lo que falta"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {resultado.faltantes.length === 0 ? (
                  <p className="inline-flex items-center gap-2 text-sm text-success">
                    <Check size={16} />
                    Cumple todos los requisitos verificables.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {resultado.faltantes.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                        <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warning" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Regla del Supremo Consejo</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line pt-0 text-sm text-muted">
                {resultado.descripcion}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <p className="mt-6 text-xs text-muted">
        Diagnóstico automático sobre los requisitos verificables (grado previo, antigüedad,
        asistencias, balaustradas y oficialidad). Las condiciones cualitativas deben confirmarse
        manualmente según el reglamento.
      </p>
    </>
  );
}
