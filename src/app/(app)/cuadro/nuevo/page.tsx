import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader, ButtonLink } from "@/components/ui";
import { puedeEscribir } from "@/lib/auth";
import { MiembroForm } from "../miembro-form";
import { crearMiembro } from "../actions";

export default async function NuevoMiembroPage() {
  if (!(await puedeEscribir("cuadro"))) notFound();

  return (
    <>
      <PageHeader
        title="Nuevo hermano"
        subtitle="Alta de un H∴ en el cuadro lógico del Taller"
      >
        <ButtonLink href="/cuadro" variant="ghost">
          <ArrowLeft size={16} />
          Volver al cuadro
        </ButtonLink>
      </PageHeader>

      <MiembroForm action={crearMiembro} submitLabel="Registrar hermano" />
    </>
  );
}
