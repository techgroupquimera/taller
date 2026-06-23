import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getProfile } from "@/lib/auth";
import { repo } from "@/lib/data/repo";
import { ROL_LABEL, type Logia, type Miembro } from "@/lib/types";
import { nombreCompleto } from "@/lib/format";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const logia = await repo.get<Logia>("logia", profile.logia_id);
  const miembro = profile.miembro_id
    ? await repo.get<Miembro>("miembro", profile.miembro_id)
    : null;

  return (
    <AppShell
      logiaNombre={logia ? `Resp∴ Log∴ ${logia.nombre} N° ${logia.numero ?? ""}`.trim() : "Logia"}
      usuario={miembro ? nombreCompleto(miembro) : profile.email ?? "Hermano"}
      rol={ROL_LABEL[profile.rol]}
    >
      {children}
    </AppShell>
  );
}
