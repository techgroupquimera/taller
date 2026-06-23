/**
 * Convocar una nueva tenida. Server Component que verifica permisos
 * y renderiza el formulario cliente enlazado a la acción crearTenida.
 */
import { redirect } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { PageHeader, Card, CardContent } from "@/components/ui";
import { puedeEscribir } from "@/lib/auth";
import { crearTenida } from "../actions";
import { TenidaForm } from "../tenida-form";

export default async function NuevaTenidaPage() {
  if (!(await puedeEscribir("tenidas"))) {
    redirect("/tenidas");
  }

  return (
    <>
      <PageHeader
        title="Convocar tenida"
        subtitle="Cite a los HH∴ del Taller a una nueva sesión de trabajo."
      >
        <span className="hidden text-gold sm:inline-flex">
          <CalendarPlus className="size-6" />
        </span>
      </PageHeader>

      <Card className="max-w-3xl">
        <CardContent className="pt-5">
          <TenidaForm action={crearTenida} modo="crear" />
        </CardContent>
      </Card>
    </>
  );
}
