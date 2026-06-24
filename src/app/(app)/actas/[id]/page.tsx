import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ScrollText } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  CardContent,
  Badge,
} from "@/components/ui";
import { formatFechaHora, nombreCompleto } from "@/lib/format";
import {
  ESTADO_ACTA_LABEL,
  TIPO_TENIDA_LABEL,
  type Acta,
  type Tenida,
  type Miembro,
  type Logia,
  type Oficio,
  type CuestionarioLiturgico,
} from "@/lib/types";
import { gradoAbrev } from "@/lib/format";
import { TONO_ESTADO_ACTA } from "../estado";
import { ActaEditor } from "./ActaEditor";
import { CuestionarioInspector } from "../cuestionario-inspector";
import { gradoNombre, renderPlantillaActa, gradoDeActa } from "../logic";

export default async function ActaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const acta = await repo.get<Acta>("acta", id);
  if (!acta) notFound();

  const [tenida, puede, logias, oficios, miembros, cuestionarios] = await Promise.all([
    repo.get<Tenida>("tenida", acta.tenida_id),
    puedeEscribir("actas"),
    repo.list<Logia>("logia"),
    repo.list<Oficio>("oficio", { activo: true }),
    repo.list<Miembro>("miembro"),
    repo.list<CuestionarioLiturgico>("cuestionario_liturgico", { acta_id: acta.id }),
  ]);

  const cuestionario = cuestionarios[0] ?? null;
  const gradoActa = gradoDeActa(acta, tenida ?? undefined);

  let aprobador: Miembro | null = null;
  if (acta.aprobada_por) {
    aprobador = await repo.get<Miembro>("miembro", acta.aprobada_por);
  }

  const tituloTenida = tenida ? TIPO_TENIDA_LABEL[tenida.tipo] : "Tenida";

  // Datos para la plantilla pre-rellenada (V∴M∴ y Secretario del cuadro activo).
  const logia = logias[0] ?? null;
  const miembroPorId = new Map(miembros.map((m) => [m.id, m]));
  const nombreDeCargo = (cargo: string): string | null => {
    const of = oficios.find((o) => o.cargo === cargo);
    const m = of ? miembroPorId.get(of.miembro_id) : null;
    return m ? `${m.nombres} ${m.apellidos}`.trim() : null;
  };

  const plantilla = tenida
    ? renderPlantillaActa({
        tenida,
        logiaNombre: logia?.nombre,
        logiaNumero: logia?.numero,
        oriente: logia?.oriente,
        venerable: nombreDeCargo("Venerable Maestro"),
        secretario: nombreDeCargo("Secretario"),
      })
    : "";

  return (
    <>
      <div className="mb-4">
        <Link
          href="/actas"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-midnight"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a actas
        </Link>
      </div>

      <PageHeader
        title={`Acta · ${tituloTenida}`}
        subtitle={
          tenida
            ? `${gradoNombre(tenida.grado)} · ${formatFechaHora(tenida.fecha)}${
                tenida.lugar ? ` · ${tenida.lugar}` : ""
              }`
            : "Tenida no encontrada"
        }
      >
        <Badge tone={TONO_ESTADO_ACTA[acta.estado]}>{ESTADO_ACTA_LABEL[acta.estado]}</Badge>
        {gradoActa > 0 ? (
          <Badge tone="gold">{gradoAbrev(gradoActa)}</Badge>
        ) : null}
      </PageHeader>

      {tenida?.orden_del_dia ? (
        <Card className="mb-6">
          <CardContent className="pt-5">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
              <ScrollText className="h-3.5 w-3.5" />
              Orden del día
            </p>
            <p className="text-sm text-foreground">{tenida.orden_del_dia}</p>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-5">
          <ActaEditor
            id={acta.id}
            contenidoInicial={acta.contenido ?? ""}
            transcripcionInicial={acta.transcripcion ?? ""}
            estadoInicial={acta.estado}
            puedeEscribir={puede}
            tieneAudio={!!acta.audio_url}
            plantilla={plantilla}
          />

          {acta.estado === "aprobada" && aprobador ? (
            <p className="mt-5 border-t border-border pt-4 text-sm text-muted">
              Aprobada por el Q∴H∴ {nombreCompleto(aprobador)}.
            </p>
          ) : null}

          {!puede ? (
            <p className="mt-5 border-t border-border pt-4 text-sm text-muted">
              Tiene acceso de solo lectura a esta acta.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="pt-5">
          <CuestionarioInspector
            actaId={acta.id}
            respuestasIniciales={cuestionario?.respuestas ?? {}}
            observacionesIniciales={cuestionario?.observaciones ?? ""}
            estadoInicial={cuestionario?.estado ?? "pendiente"}
            puedeEditar={puede}
          />
        </CardContent>
      </Card>
    </>
  );
}
