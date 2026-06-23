import Link from "next/link";
import { ScrollText, Sparkles, FileCheck2, FileClock } from "lucide-react";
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
  ButtonLink,
  StatCard,
  EmptyState,
} from "@/components/ui";
import { formatFechaHora } from "@/lib/format";
import {
  ESTADO_ACTA_LABEL,
  TIPO_TENIDA_LABEL,
  type Acta,
  type Tenida,
} from "@/lib/types";
import { TONO_ESTADO_ACTA } from "./estado";
import {
  calcularEstadisticasActas,
  ordenarActasPorFechaTenida,
  gradoAbrevSeguro,
} from "./logic";

export default async function ActasPage() {
  const [actas, tenidas, puede] = await Promise.all([
    repo.list<Acta>("acta"),
    repo.list<Tenida>("tenida"),
    puedeEscribir("actas"),
  ]);

  const tenidaPorId = new Map(tenidas.map((t) => [t.id, t]));

  // Ordena por fecha de tenida descendente (lógica pura testeable).
  const filas = ordenarActasPorFechaTenida(actas, tenidas);

  // Estadísticas del tablero (lógica pura testeable).
  const { total, aprobadas, pendientes, sinActa, porcentajeAprobadas } =
    calcularEstadisticasActas(actas, tenidas);

  return (
    <>
      <PageHeader
        title="Actas"
        subtitle="Planchas de trazado de las tenidas de la Resp∴ Log∴ Luz del Oriente N° 7"
      >
        {puede && (
          <ButtonLink href="/actas/nueva" variant="gold">
            <ScrollText className="h-4 w-4" />
            Nueva acta
          </ButtonLink>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Actas registradas" value={total} icon={<ScrollText className="h-6 w-6" />} />
        <StatCard
          label="Aprobadas"
          value={aprobadas}
          tone="success"
          hint={total > 0 ? `${porcentajeAprobadas}% del total asentado` : undefined}
          icon={<FileCheck2 className="h-6 w-6" />}
        />
        <StatCard
          label="En proceso"
          value={pendientes}
          tone="warning"
          hint={sinActa > 0 ? `${sinActa} tenida(s) realizada(s) sin acta` : undefined}
          icon={<FileClock className="h-6 w-6" />}
        />
      </div>

      <Card>
        {filas.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ScrollText className="h-8 w-8" />}
              title="Aún no hay actas levantadas"
              description="Las actas recogen lo tratado en cada tenida. Cree la primera a partir de una tenida realizada; puede redactar el borrador con asistencia de IA."
              action={
                puede ? (
                  <ButtonLink href="/actas/nueva" variant="gold">
                    <Sparkles className="h-4 w-4" />
                    Crear primera acta
                  </ButtonLink>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Tenida</TH>
                <TH>Fecha</TH>
                <TH>Grado</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acción</TH>
              </TR>
            </THead>
            <TBody>
              {filas.map((acta) => {
                const t = tenidaPorId.get(acta.tenida_id);
                return (
                  <TR key={acta.id}>
                    <TD>
                      <Link
                        href={`/actas/${acta.id}`}
                        className="font-medium text-midnight hover:underline"
                      >
                        {t ? TIPO_TENIDA_LABEL[t.tipo] : "Tenida"}
                      </Link>
                      {t?.lugar ? (
                        <span className="block text-xs text-muted">{t.lugar}</span>
                      ) : null}
                    </TD>
                    <TD className="whitespace-nowrap text-muted">
                      {t ? formatFechaHora(t.fecha) : "—"}
                    </TD>
                    <TD>
                      <Badge tone="info">{t ? gradoAbrevSeguro(t.grado) : "—"}</Badge>
                    </TD>
                    <TD>
                      <Badge tone={TONO_ESTADO_ACTA[acta.estado]}>
                        {ESTADO_ACTA_LABEL[acta.estado]}
                      </Badge>
                    </TD>
                    <TD className="text-right">
                      <ButtonLink href={`/actas/${acta.id}`} variant="outline" size="sm">
                        {puede ? "Abrir" : "Ver"}
                      </ButtonLink>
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
