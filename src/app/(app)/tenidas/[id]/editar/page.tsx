/**
 * Editar una tenida existente. Verifica permisos, carga la tenida y enlaza
 * la acción actualizarTenida con su id (bind) para el formulario cliente.
 */
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { PageHeader, ButtonLink, Card, CardContent } from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFechaHora } from "@/lib/format";
import type { Tenida } from "@/lib/types";
import { actualizarTenida } from "../../actions";
import { TenidaForm } from "../../tenida-form";

export default async function EditarTenidaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!(await puedeEscribir("tenidas"))) {
    redirect(`/tenidas/${id}`);
  }

  const tenida = await repo.get<Tenida>("tenida", id);
  if (!tenida) notFound();

  // Enlaza el id como primer argumento de la acción.
  const accion = actualizarTenida.bind(null, id);

  return (
    <>
      <div className="mb-3">
        <ButtonLink href={`/tenidas/${id}`} variant="ghost" size="sm">
          <ArrowLeft className="size-4" />
          Volver al detalle
        </ButtonLink>
      </div>

      <PageHeader title="Editar tenida" subtitle={formatFechaHora(tenida.fecha)}>
        <span className="hidden text-gold sm:inline-flex">
          <Pencil className="size-6" />
        </span>
      </PageHeader>

      <Card className="max-w-3xl">
        <CardContent className="pt-5">
          <TenidaForm action={accion} tenida={tenida} modo="editar" />
        </CardContent>
      </Card>
    </>
  );
}
