/**
 * Exporta el Resumen de membresía (cuadro cruzado grado × estado) como CSV.
 * GET /reportes/membresia → descarga "resumen-membresia-AAAA-MM-DD.csv".
 */
import { csvResponse, getResumenMembresia, hoyISO, resumenMembresiaCsv } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET() {
  const resumen = await getResumenMembresia();
  const csv = resumenMembresiaCsv(resumen);
  return csvResponse(`resumen-membresia-${hoyISO()}.csv`, csv);
}
