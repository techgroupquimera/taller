import { redirect } from "next/navigation";
import { CalendarOff } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  EmptyState,
  ButtonLink,
} from "@/components/ui";
import { formatFechaHora } from "@/lib/format";
import { type Acta, type Tenida } from "@/lib/types";
import { NuevaActaForm, type OpcionTenida } from "./NuevaActaForm";
import { tenidasSinActa, construirOpcionesTenida } from "../logic";

export default async function NuevaActaPage() {
  if (!(await puedeEscribir("actas"))) {
    redirect("/actas");
  }

  const [tenidas, actas] = await Promise.all([
    repo.list<Tenida>("tenida"),
    repo.list<Acta>("acta"),
  ]);

  // Tenidas sin acta, priorizando realizadas y por fecha descendente (lógica pura).
  const disponibles = tenidasSinActa(tenidas, actas);

  // Etiquetas legibles del selector (lógica pura; formato inyectado).
  const opciones: OpcionTenida[] = construirOpcionesTenida(disponibles, (iso) =>
    formatFechaHora(iso)
  );

  return (
    <>
      <PageHeader title="Nueva acta" subtitle="Levante el acta de una tenida del Taller" />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Elegir tenida</CardTitle>
          <CardDescription>
            El acta queda en estado borrador. Luego podrá redactarla a mano o generar un borrador con
            asistencia de IA en el editor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {opciones.length === 0 ? (
            <EmptyState
              icon={<CalendarOff className="h-8 w-8" />}
              title="No hay tenidas disponibles"
              description="Todas las tenidas registradas ya cuentan con un acta. Registre una nueva tenida para levantar su acta."
              action={
                <ButtonLink href="/actas" variant="outline">
                  Volver a actas
                </ButtonLink>
              }
            />
          ) : (
            <NuevaActaForm opciones={opciones} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
