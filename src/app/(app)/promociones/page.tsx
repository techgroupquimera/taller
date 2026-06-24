import Link from "next/link";
import { TrendingUp, ArrowRight } from "lucide-react";
import { repo } from "@/lib/data/repo";
import {
  PageHeader,
  Card,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  EmptyState,
  StatCard,
} from "@/components/ui";
import { gradoAbrev, nombreCompleto } from "@/lib/format";
import type {
  Miembro,
  RegistroEscocismo,
  Balaustrada,
  Oficio,
  Asistencia,
  Tenida,
} from "@/lib/types";
import { gradoUsuario } from "@/lib/grados-server";
import { visiblePorGrado } from "@/lib/grados";
import { evaluarMiembro } from "./logic";

/** Agrupa una colección por su `miembro_id` en un Map. */
function agruparPorMiembro<T extends { miembro_id: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const arr = map.get(it.miembro_id);
    if (arr) arr.push(it);
    else map.set(it.miembro_id, [it]);
  }
  return map;
}

export default async function PromocionesPage() {
  const [
    miembros,
    registros,
    balaustradas,
    oficios,
    asistencias,
    tenidas,
    gradoMax,
  ] = await Promise.all([
    repo.list<Miembro>("miembro"),
    repo.list<RegistroEscocismo>("registro_escocismo"),
    repo.list<Balaustrada>("balaustrada"),
    repo.list<Oficio>("oficio"),
    repo.list<Asistencia>("asistencia"),
    repo.list<Tenida>("tenida"),
    gradoUsuario(),
  ]);

  // Sólo evaluamos a hermanos cuyo grado el usuario puede ver.
  const visibles = miembros.filter((m) => m.grado <= gradoMax);

  const regPorMiembro = agruparPorMiembro(registros);
  const balPorMiembro = agruparPorMiembro(balaustradas);
  const oficiosPorMiembro = agruparPorMiembro(oficios);
  const asisPorMiembro = new Map<string, Asistencia[]>();
  for (const a of asistencias) {
    if (!a.miembro_id) continue;
    const arr = asisPorMiembro.get(a.miembro_id);
    if (arr) arr.push(a);
    else asisPorMiembro.set(a.miembro_id, [a]);
  }

  // Tenidas ya realizadas, indexadas por grado para filtrar al rito del miembro.
  const tenidasRealizadas = tenidas.filter((t) => t.estado === "realizada");

  const ahora = new Date();

  const filas = visibles
    .map((m) => {
      // Tenidas del rito del miembro (grado ≤ su grado) ya realizadas.
      const idsTenidasRealizadas = new Set(
        tenidasRealizadas.filter((t) => t.grado <= m.grado).map((t) => t.id),
      );
      const resultado = evaluarMiembro(
        m,
        {
          asistencias: asisPorMiembro.get(m.id) ?? [],
          balaustradas: balPorMiembro.get(m.id) ?? [],
          oficios: oficiosPorMiembro.get(m.id) ?? [],
          registros: regPorMiembro.get(m.id) ?? [],
          idsTenidasRealizadas,
        },
        ahora,
      );
      return { miembro: m, resultado };
    })
    // Excluye a quienes ya alcanzaron el grado máximo (sin grado siguiente).
    .filter((f) => f.resultado.gradoSiguiente !== null);

  // Elegibles primero; luego por grado descendente y apellido.
  filas.sort((a, b) => {
    if (a.resultado.elegible !== b.resultado.elegible) {
      return a.resultado.elegible ? -1 : 1;
    }
    return (
      b.miembro.grado - a.miembro.grado ||
      `${a.miembro.apellidos}`.localeCompare(`${b.miembro.apellidos}`, "es")
    );
  });

  const totalElegibles = filas.filter((f) => f.resultado.elegible).length;
  const ocultos = miembros.length - visibles.length;

  return (
    <>
      <PageHeader
        title="Promociones"
        subtitle="Motor de elegibilidad de grado del escocismo (REAA IV–XXXIII)"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Elegibles para promoción"
          value={totalElegibles}
          tone="success"
          icon={<TrendingUp size={22} />}
        />
        <StatCard label="HH∴ evaluados" value={filas.length} tone="gold" />
        <StatCard label="En grado máximo" value={visibles.length - filas.length} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <p className="text-sm text-muted">
            {filas.length} {filas.length === 1 ? "hermano evaluado" : "hermanos evaluados"}
          </p>
          {ocultos > 0 ? (
            <p className="text-xs text-muted">
              {ocultos} de grados superiores no visibles para su grado.
            </p>
          ) : null}
        </div>

        {filas.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<TrendingUp size={28} />}
              title="No hay hermanos por evaluar"
              description="No se encontraron hermanos del escocismo con un grado siguiente disponible y visible para su grado."
            />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="pl-4">Hermano</TH>
                <TH>Grado actual</TH>
                <TH>Grado objetivo</TH>
                <TH>Estado</TH>
                <TH>Resumen</TH>
              </TR>
            </THead>
            <TBody>
              {filas.map(({ miembro, resultado }) => {
                const nombre = nombreCompleto(miembro);
                const faltantesTexto =
                  resultado.faltantes.length === 0
                    ? "Cumple todos los requisitos."
                    : resultado.faltantes.join(" ");
                return (
                  <TR key={miembro.id}>
                    <TD className="pl-4">
                      <Link
                        href={`/promociones/${miembro.id}`}
                        className="group block"
                      >
                        <p className="font-medium text-midnight group-hover:underline">
                          {nombre}
                        </p>
                        {miembro.codigo_masonico ? (
                          <p className="text-xs text-muted">{miembro.codigo_masonico}</p>
                        ) : null}
                      </Link>
                    </TD>
                    <TD>
                      <Badge tone="gold">{gradoAbrev(resultado.gradoActual)}</Badge>
                    </TD>
                    <TD>
                      {resultado.gradoSiguiente !== null ? (
                        <span className="inline-flex items-center gap-1.5 text-midnight">
                          <ArrowRight size={14} className="text-muted" />
                          <span className="font-medium">
                            {gradoAbrev(resultado.gradoSiguiente)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD>
                      {resultado.elegible ? (
                        <Badge tone="success">Elegible</Badge>
                      ) : (
                        <Badge tone="warning">Le falta</Badge>
                      )}
                    </TD>
                    <TD>
                      <span className="text-sm text-muted">{faltantesTexto}</span>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
