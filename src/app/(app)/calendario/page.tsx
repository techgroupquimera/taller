import { repo } from "@/lib/data/repo";
import { PageHeader } from "@/components/ui";
import type { Miembro, Obolo, Tenida } from "@/lib/types";
import { nombreCompleto } from "@/lib/format";
import { CalendarioMensual } from "./calendario-mensual";
import {
  partesFecha,
  mesInicialDesdeParam,
  hoyISODe,
  type EventoCalendario,
} from "./logic";

/**
 * Calendario del Taller — vista mensual de la vida de la Resp∴ Log∴
 * Reúne en una sola cuadrícula:
 *   · Tenidas (fecha / tipo / grado)
 *   · Aniversarios natalicios de los HH∴ (ignorando el año)
 *   · Vencimientos de óbolos pendientes / en mora
 *
 * searchParams ?mes=AAAA-MM fija el mes inicial (es una Promesa en Next 16).
 * El cálculo puro vive en ./logic.ts.
 */

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { mes } = await searchParams;

  const hoy = new Date();
  const { anio: anioInicial, mes: mesInicial } = mesInicialDesdeParam(mes, hoy);

  const [tenidas, miembros, obolos] = await Promise.all([
    repo.list<Tenida>("tenida"),
    repo.list<Miembro>("miembro"),
    repo.list<Obolo>("obolo"),
  ]);

  const mapaMiembros = new Map(miembros.map((m) => [m.id, m]));
  const eventos: EventoCalendario[] = [];

  // ── Tenidas ───────────────────────────────────────────────────────────
  for (const t of tenidas) {
    const p = partesFecha(t.fecha);
    if (!p) continue;
    eventos.push({
      id: `tenida-${t.id}`,
      tipo: "tenida",
      anio: p.y,
      mes: p.m,
      dia: p.d,
      iso: t.fecha,
      titulo: "Tenida",
      subtipoTenida: t.tipo,
      estadoTenida: t.estado,
      grado: t.grado,
      lugar: t.lugar,
    });
  }

  // ── Aniversarios natalicios (se ignora el año de nacimiento) ───────────
  for (const m of miembros) {
    if (!m.fecha_nacimiento) continue;
    if (m.estado === "fallecido" || m.estado === "irradiado") continue;
    const p = partesFecha(m.fecha_nacimiento);
    if (!p) continue;
    eventos.push({
      id: `cumple-${m.id}`,
      tipo: "cumple",
      // Se recolocará al año visible en el cliente; el día/mes manda.
      anio: p.y,
      mes: p.m,
      dia: p.d,
      iso: m.fecha_nacimiento,
      titulo: nombreCompleto(m),
      grado: m.grado,
      anioNacimiento: p.y,
    });
  }

  // ── Vencimientos de óbolos pendientes / en mora ───────────────────────
  for (const o of obolos) {
    if (o.estado !== "pendiente" && o.estado !== "mora") continue;
    if (!o.fecha_vencimiento) continue;
    const p = partesFecha(o.fecha_vencimiento);
    if (!p) continue;
    const hermano = mapaMiembros.get(o.miembro_id);
    eventos.push({
      id: `obolo-${o.id}`,
      tipo: "obolo",
      anio: p.y,
      mes: p.m,
      dia: p.d,
      iso: o.fecha_vencimiento,
      titulo: hermano ? nombreCompleto(hermano) : "Óbolo",
      estadoObolo: o.estado,
      monto: o.monto,
      concepto: o.concepto,
      periodo: o.periodo,
    });
  }

  return (
    <>
      <PageHeader
        title="Calendario"
        subtitle="Tenidas, aniversarios natalicios de los HH∴ y vencimientos de óbolos"
      />
      <CalendarioMensual
        eventos={eventos}
        anioInicial={anioInicial}
        mesInicial={mesInicial}
        hoyISO={hoyISODe(hoy)}
      />
    </>
  );
}
