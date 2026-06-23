/**
 * Subir una nueva plancha. Server Component que verifica permisos,
 * carga las opciones de autores y tenidas, y renderiza el formulario
 * cliente enlazado a la acción crearPlancha.
 */
import { redirect } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import { PageHeader, Card, CardContent } from "@/components/ui";
import { puedeEscribir } from "@/lib/auth";
import { crearPlancha } from "../actions";
import { PlanchaForm } from "../plancha-form";
import { opcionesMiembros, opcionesTenidas } from "../_opciones";

export default async function NuevaPlanchaPage() {
  if (!(await puedeEscribir("trabajos"))) {
    redirect("/trabajos");
  }

  const [miembros, tenidas] = await Promise.all([opcionesMiembros(), opcionesTenidas()]);

  return (
    <>
      <PageHeader
        title="Subir plancha"
        subtitle="Registre un trabajo de arquitectura en el archivo del Taller."
      >
        <span className="hidden text-gold sm:inline-flex">
          <FilePlus2 className="size-6" />
        </span>
      </PageHeader>

      <Card className="max-w-3xl">
        <CardContent className="pt-5">
          <PlanchaForm
            action={crearPlancha}
            miembros={miembros}
            tenidas={tenidas}
            modo="crear"
          />
        </CardContent>
      </Card>
    </>
  );
}
