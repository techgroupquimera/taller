/**
 * Exporta el Cuadro de oficiales (dignidades y oficios) como CSV.
 * GET /reportes/oficiales                 → periodo más reciente.
 * GET /reportes/oficiales?periodo=2025-2026 → periodo indicado.
 * GET /reportes/oficiales?periodo=todos   → todos los periodos.
 */
import type { NextRequest } from "next/server";
import { csvResponse, getCuadroOficiales, hoyISO, oficialesCsv } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get("periodo");
  // undefined = por defecto (más reciente); null = todos; string = ese periodo.
  const periodo = param === "todos" ? null : param ?? undefined;

  const cuadro = await getCuadroOficiales(periodo);
  const csv = oficialesCsv(cuadro);
  const sello = cuadro.periodo ?? "todos";
  return csvResponse(`oficiales-${sello}-${hoyISO()}.csv`, csv);
}
