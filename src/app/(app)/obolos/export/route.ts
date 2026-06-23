/**
 * Route handler: exporta el estado de óbolos a CSV. Solo lectura — disponible
 * para cualquier sesión con acceso a la logia. Acceso a datos SOLO vía repo;
 * toda la transformación es lógica PURA importada de ../logic.
 *
 * GET /obolos/export?periodo=AAAA-MM        → estado de óbolos del periodo
 * GET /obolos/export?anio=AAAA              → resumen anual por hermano
 * (sin parámetros válidos → periodo actual del sistema)
 */
import type { NextRequest } from "next/server";
import { repo } from "@/lib/data/repo";
import type { Obolo, Miembro } from "@/lib/types";
import {
  esPeriodoValido,
  periodoDe,
  obolosDePeriodo,
  ordenarObolos,
  resumenAnualPorHermano,
  generarCsvObolos,
  generarCsvResumenAnual,
  nombreArchivoObolos,
  nombreArchivoAnual,
  type MiembroLike,
} from "../logic";

export const dynamic = "force-dynamic";

function csvResponse(filename: string, csv: string): Response {
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const [obolos, miembros] = await Promise.all([
    repo.list<Obolo>("obolo"),
    repo.list<Miembro>("miembro"),
  ]);
  const porMiembro = new Map<string, MiembroLike>(miembros.map((m) => [m.id, m]));

  // Modo resumen anual.
  const anioRaw = sp.get("anio");
  if (anioRaw && /^\d{4}$/.test(anioRaw)) {
    const anio = Number(anioRaw);
    const filas = resumenAnualPorHermano(obolos, anio, porMiembro);
    return csvResponse(nombreArchivoAnual(anio), generarCsvResumenAnual(filas));
  }

  // Modo estado por periodo (por defecto, periodo actual).
  const periodoRaw = sp.get("periodo");
  const periodo = esPeriodoValido(periodoRaw) ? (periodoRaw as string) : periodoDe();
  const delPeriodo = ordenarObolos(obolosDePeriodo(obolos, periodo), porMiembro);
  return csvResponse(nombreArchivoObolos(periodo), generarCsvObolos(delPeriodo, porMiembro));
}
