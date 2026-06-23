/**
 * Certificados — listado de diplomas emitidos por el Taller.
 * Cada certificado lleva un código de verificación único y un enlace a su PDF.
 * Server Component async: lee del repo y renderiza la tabla.
 *
 * La lógica de cálculo (estadísticas, ordenamientos, filtros, búsqueda) vive en
 * logic.ts (funciones puras testeables). Esta página solo orquesta repo + UI.
 */
import {
  Award,
  FileBadge,
  FileText,
  ShieldCheck,
  Stamp,
  Download,
  SearchX,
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
  EmptyState,
  ButtonLink,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFecha, nombreCompleto } from "@/lib/format";
import type { Certificado, Miembro, Tenida } from "@/lib/types";
import { TipoCertificadoBadge } from "./_ui";
import { EmitirCertificadoButton } from "./certificado-form";
import { AnularCertificadoButton } from "./anular-button";
import { BuscadorCertificados } from "./buscador";
import {
  calcularEstadisticasCertificados,
  ordenarCertificadosPorEmision,
  miembrosElegibles as elegibles,
  tenidasOrdenadas as ordenarTenidas,
  buscarCertificados,
  rutaVerificacion,
} from "./logic";

export const dynamic = "force-dynamic";

export default async function CertificadosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const termino = (q ?? "").trim();

  const [certificados, miembros, tenidas, escribir] = await Promise.all([
    repo.list<Certificado>("certificado"),
    repo.list<Miembro>("miembro"),
    repo.list<Tenida>("tenida"),
    puedeEscribir("certificados"),
  ]);

  const miembrosPorId = new Map(miembros.map((m) => [m.id, m]));

  const stats = calcularEstadisticasCertificados(certificados);
  const ordenados = ordenarCertificadosPorEmision(certificados);
  const visibles = buscarCertificados(ordenados, termino, miembrosPorId);

  const miembrosParaEmitir = elegibles(miembros);
  const tenidasParaEmitir = ordenarTenidas(tenidas);

  const hayCertificados = certificados.length > 0;

  return (
    <>
      <PageHeader
        title="Certificados"
        subtitle="Diplomas del Taller con código de verificación · Oriente de Santa Cruz"
      >
        {escribir ? (
          <EmitirCertificadoButton
            miembros={miembrosParaEmitir}
            tenidas={tenidasParaEmitir}
          />
        ) : null}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Emitidos"
          value={stats.total}
          tone="gold"
          hint="Total de diplomas"
          icon={<FileBadge className="size-5" />}
        />
        <StatCard
          label="De presencia"
          value={stats.presencia}
          tone="info"
          hint="Asistencia a tenidas"
          icon={<Stamp className="size-5" />}
        />
        <StatCard
          label="De grado"
          value={stats.grado}
          tone="gold"
          hint="Aumentos de salario"
          icon={<Award className="size-5" />}
        />
        <StatCard
          label="De aniversario"
          value={stats.aniversario}
          tone="success"
          hint="Efemérides masónicas"
          icon={<ShieldCheck className="size-5" />}
        />
      </div>

      {hayCertificados ? (
        <div className="mb-4">
          <BuscadorCertificados
            defaultValue={termino}
            total={certificados.length}
            mostrados={visibles.length}
          />
        </div>
      ) : null}

      <Card>
        {!hayCertificados ? (
          <div className="p-6">
            <EmptyState
              icon={<FileText className="size-8" />}
              title="Aún no se han emitido certificados"
              description="Emita el primer diploma del Taller: presencia en tenida, grado conferido o aniversario masónico. Cada uno lleva un código de verificación único."
              action={
                escribir ? (
                  <EmitirCertificadoButton
                    miembros={miembrosParaEmitir}
                    tenidas={tenidasParaEmitir}
                  />
                ) : undefined
              }
            />
          </div>
        ) : visibles.length ? (
          <Table>
            <THead>
              <TR>
                <TH>Código</TH>
                <TH>Hermano</TH>
                <TH>Tipo</TH>
                <TH>Título</TH>
                <TH>Emitido</TH>
                <TH className="text-right">Documento</TH>
              </TR>
            </THead>
            <TBody>
              {visibles.map((c) => {
                const m = miembrosPorId.get(c.miembro_id);
                return (
                  <TR key={c.id}>
                    <TD>
                      <a
                        href={rutaVerificacion(c.codigo)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs font-semibold text-midnight underline-offset-2 hover:underline"
                        title="Verificar públicamente"
                      >
                        {c.codigo}
                      </a>
                    </TD>
                    <TD className="font-medium text-foreground">
                      {m ? nombreCompleto(m) : "—"}
                    </TD>
                    <TD>
                      <TipoCertificadoBadge tipo={c.tipo} />
                    </TD>
                    <TD className="text-muted">{c.titulo}</TD>
                    <TD className="text-muted">{formatFecha(c.emitido)}</TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <ButtonLink
                          href={`/certificados/${c.id}/pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="outline"
                          size="sm"
                        >
                          <Download className="size-3.5" />
                          Ver PDF
                        </ButtonLink>
                        {escribir ? (
                          <AnularCertificadoButton id={c.id} codigo={c.codigo} />
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={<SearchX className="size-8" />}
              title="Sin resultados para su búsqueda"
              description={`Ningún certificado coincide con «${termino}». Pruebe con el código, el nombre del hermano, el título o el tipo.`}
              action={
                <ButtonLink href="/certificados" variant="secondary" size="sm">
                  Ver todos
                </ButtonLink>
              }
            />
          </div>
        )}
      </Card>

      <p className="mt-4 text-xs text-muted">
        Cada certificado puede verificarse públicamente en{" "}
        <span className="font-mono">/verificar/&lt;código&gt;</span> — por ejemplo{" "}
        <span className="font-mono">/verificar/LO7-PRE-0001</span>.
      </p>
    </>
  );
}
