/**
 * Exporta el Registro de planchas / trabajos como CSV.
 * GET /reportes/planchas                       → todas las planchas.
 * GET /reportes/planchas?desde=2026-01-01&hasta=2026-06-30 → acotado por fecha.
 */
import type { NextRequest } from "next/server";
import { csvResponse, getResumenPlanchas, hoyISO, planchasCsv } from "../_lib";
import { esFechaValida } from "../logic";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const desde = sp.get("desde");
  const hasta = sp.get("hasta");
  const rango = {
    desde: esFechaValida(desde) ? desde : null,
    hasta: esFechaValida(hasta) ? hasta : null,
  };

  const resumen = await getResumenPlanchas(rango);
  const csv = planchasCsv(resumen);
  return csvResponse(`planchas-${hoyISO()}.csv`, csv);
}
