/**
 * Exporta el Cuadro de asistencia (matriz HH∴ × tenidas realizadas) como CSV.
 * GET /reportes/asistencia → descarga "cuadro-asistencia-AAAA-MM-DD.csv".
 * GET /reportes/asistencia?desde=2026-01-01&hasta=2026-06-30 → acotado por fecha.
 */
import type { NextRequest } from "next/server";
import { cuadroAsistenciaCsv, csvResponse, getCuadroAsistencia, hoyISO } from "../_lib";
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

  const cuadro = await getCuadroAsistencia(rango);
  const csv = cuadroAsistenciaCsv(cuadro);
  return csvResponse(`cuadro-asistencia-${hoyISO()}.csv`, csv);
}
