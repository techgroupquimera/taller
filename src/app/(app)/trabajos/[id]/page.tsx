/**
 * Detalle de una plancha / trabajo. Server Component async.
 * Muestra resumen, autor, tenida asociada y enlace al archivo.
 * Con atribuciones, permite cambiar de estado y editar el trabajo.
 */
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ScrollText,
  ExternalLink,
  CalendarClock,
  User,
  Tag,
  Pencil,
} from "lucide-react";
import {
  PageHeader,
  ButtonLink,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Avatar,
  Badge,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  formatFecha,
  formatFechaHora,
  gradoAbrev,
  gradoLabel,
  nombreCompleto,
} from "@/lib/format";
import { TIPO_TENIDA_LABEL, type Plancha, type Miembro, type Tenida } from "@/lib/types";
import { EstadoPlanchaBadge } from "../_ui";
import { EstadoAcciones } from "./estado-acciones";
import { PlanchaForm } from "../plancha-form";
import { actualizarPlancha } from "../actions";
import { opcionesMiembros, opcionesTenidas } from "../_opciones";

export const dynamic = "force-dynamic";

export default async function PlanchaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const plancha = await repo.get<Plancha>("plancha", id);
  if (!plancha) notFound();

  const [autor, tenida, escribir] = await Promise.all([
    plancha.autor_id ? repo.get<Miembro>("miembro", plancha.autor_id) : Promise.resolve(null),
    plancha.tenida_id ? repo.get<Tenida>("tenida", plancha.tenida_id) : Promise.resolve(null),
    puedeEscribir("trabajos"),
  ]);

  return (
    <>
      <div className="mb-4">
        <Link
          href="/trabajos"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-gold"
        >
          <ArrowLeft className="size-4" />
          Volver al archivo de planchas
        </Link>
      </div>

      <PageHeader title={plancha.titulo} subtitle={`Trabajo en grado de ${gradoLabel(plancha.grado)}`}>
        <EstadoPlanchaBadge estado={plancha.estado} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Columna principal ── */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Resumen del trabajo</CardTitle>
            </CardHeader>
            <CardContent>
              {plancha.resumen ? (
                <p className="whitespace-pre-line leading-relaxed text-foreground">
                  {plancha.resumen}
                </p>
              ) : (
                <p className="italic text-muted">
                  Esta plancha aún no tiene un resumen registrado.
                </p>
              )}

              {plancha.archivo_url ? (
                <div className="mt-5 border-t border-border pt-4">
                  <a
                    href={plancha.archivo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-midnight hover:text-gold hover:underline"
                  >
                    <ExternalLink className="size-4 text-gold" />
                    Abrir documento de la plancha
                  </a>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {escribir ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Pencil className="size-4 text-gold" />
                  Editar plancha
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PlanchaForm
                  action={actualizarPlancha.bind(null, plancha.id)}
                  plancha={plancha}
                  miembros={await opcionesMiembros()}
                  tenidas={await opcionesTenidas()}
                  modo="editar"
                />
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* ── Columna lateral ── */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ficha</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <User className="size-3.5" /> Autor
                </p>
                {autor ? (
                  <Link
                    href={`/cuadro/${autor.id}`}
                    className="inline-flex items-center gap-2 hover:text-gold"
                  >
                    <Avatar nombre={nombreCompleto(autor)} src={autor.foto_url} size={32} />
                    <span className="font-medium text-foreground">
                      Q∴H∴ {nombreCompleto(autor)}
                    </span>
                  </Link>
                ) : (
                  <span className="text-muted">Sin asignar</span>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-muted">Grado del trabajo</span>
                <Badge tone="neutral">{gradoAbrev(plancha.grado)}</Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted">
                  <Tag className="size-3.5" /> Tema
                </span>
                <span className="font-medium text-foreground">{plancha.tema ?? "—"}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted">Estado</span>
                <EstadoPlanchaBadge estado={plancha.estado} />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-muted">Fecha</span>
                <span className="font-medium text-foreground">{formatFecha(plancha.fecha)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="size-4 text-gold" />
                Tenida asociada
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {tenida ? (
                <Link
                  href={`/tenidas/${tenida.id}`}
                  className="block rounded-[var(--radius)] border border-border p-3 hover:border-gold/50 hover:bg-surface-2/60"
                >
                  <p className="font-medium text-midnight">{formatFechaHora(tenida.fecha)}</p>
                  <p className="mt-1 text-muted">
                    {TIPO_TENIDA_LABEL[tenida.tipo]} · {gradoAbrev(tenida.grado)}
                    {tenida.lugar ? ` · ${tenida.lugar}` : ""}
                  </p>
                </Link>
              ) : (
                <p className="italic text-muted">No está asociada a ninguna tenida.</p>
              )}
            </CardContent>
          </Card>

          {escribir ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ScrollText className="size-4 text-gold" />
                  Cambiar estado
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EstadoAcciones id={plancha.id} estado={plancha.estado} />
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {!escribir ? (
        <div className="mt-6">
          <ButtonLink href="/trabajos" variant="secondary" size="sm">
            <ArrowLeft className="size-4" />
            Volver
          </ButtonLink>
        </div>
      ) : null}
    </>
  );
}
