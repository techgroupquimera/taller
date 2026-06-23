"use client";

/**
 * Conmutador de secciones de Configuración (Tabs cliente).
 * Recibe las tres secciones ya renderizadas desde el Server Component padre.
 */
import { useState } from "react";
import { Tabs } from "@/components/ui";

const TABS = [
  { value: "logia", label: "Datos de la Logia" },
  { value: "roles", label: "Miembros y roles" },
  { value: "capitacion", label: "Capitación" },
];

export function ConfigTabs({
  logia,
  roles,
  capitacion,
}: {
  logia: React.ReactNode;
  roles: React.ReactNode;
  capitacion: React.ReactNode;
}) {
  const [tab, setTab] = useState("logia");

  return (
    <>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <div hidden={tab !== "logia"}>{logia}</div>
      <div hidden={tab !== "roles"}>{roles}</div>
      <div hidden={tab !== "capitacion"}>{capitacion}</div>
    </>
  );
}
