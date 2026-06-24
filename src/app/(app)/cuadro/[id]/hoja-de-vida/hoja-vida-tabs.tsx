"use client";

/**
 * Conmutador de las 7 secciones de la Hoja de Vida (Tabs cliente).
 * Recibe cada sección ya renderizada como ReactNode desde el Server Component.
 * En móvil mantiene la misma estructura accesible: el contenido oculto usa
 * `hidden`, igual que el patrón de config-tabs.
 */
import { useState } from "react";
import type { ReactNode } from "react";
import { Tabs } from "@/components/ui";
import { SECCIONES_HV, type SeccionHV } from "./logic";

export function HojaVidaTabs({
  secciones,
}: {
  secciones: Record<SeccionHV, ReactNode>;
}) {
  const [tab, setTab] = useState<SeccionHV>("personales");

  return (
    <>
      <Tabs
        tabs={SECCIONES_HV}
        value={tab}
        onChange={(v) => setTab(v as SeccionHV)}
      />
      {SECCIONES_HV.map((s) => (
        <div key={s.value} hidden={tab !== s.value}>
          {secciones[s.value]}
        </div>
      ))}
    </>
  );
}
