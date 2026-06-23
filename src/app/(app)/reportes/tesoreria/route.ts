/**
 * Exporta el Estado de tesorería por categoría del periodo como CSV.
 * GET /reportes/tesoreria          → periodo más reciente con movimientos.
 * GET /reportes/tesoreria?periodo=2026-06 → periodo indicado (YYYY-MM).
 */
import type { NextRequest } from "next/server";
import { csvResponse, getEstadoTesoreria, hoyISO, tesoreriaCsv } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const periodoParam = request.nextUrl.searchParams.get("periodo");
  const periodo =
    periodoParam && /^\d{4}-\d{2}$/.test(periodoParam) ? periodoParam : undefined;

  const estado = await getEstadoTesoreria(periodo);
  const csv = tesoreriaCsv(estado);
  return csvResponse(
    `tesoreria-${estado.periodo}-${hoyISO()}.csv`,
    csv
  );
}
