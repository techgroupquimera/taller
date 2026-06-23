import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader, ButtonLink } from "@/components/ui";
import { puedeEscribir } from "@/lib/auth";
import { repo } from "@/lib/data/repo";
import type { Miembro, Oficio } from "@/lib/types";
import { nombreCompleto } from "@/lib/format";
import { MiembroForm } from "../../miembro-form";
import { actualizarMiembro, type FormState } from "../../actions";

export default async function EditarMiembroPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!(await puedeEscribir("cuadro"))) notFound();

  const miembro = await repo.get<Miembro>("miembro", id);
  if (!miembro) notFound();

  const oficios = await repo.list<Oficio>("oficio", { miembro_id: id });
  const oficioActivo = oficios.find((o) => o.activo) ?? null;

  // Liga el id a la acción de actualización.
  const action = async (prev: FormState, formData: FormData) => {
    "use server";
    return actualizarMiembro(id, prev, formData);
  };

  return (
    <>
      <PageHeader
        title={`Editar — ${nombreCompleto(miembro)}`}
        subtitle="Modificar los datos del hermano en el cuadro"
      >
        <ButtonLink href={`/cuadro/${id}`} variant="ghost">
          <ArrowLeft size={16} />
          Volver a la ficha
        </ButtonLink>
      </PageHeader>

      <MiembroForm
        action={action}
        miembro={miembro}
        oficioActivo={oficioActivo}
        submitLabel="Guardar cambios"
      />
    </>
  );
}
