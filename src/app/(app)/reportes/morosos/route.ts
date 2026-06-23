/**
 * Exporta el listado de Hermanos en mora (óbolos en mora o vencidos) como CSV.
 * GET /reportes/morosos → descarga "hermanos-en-mora-AAAA-MM-DD.csv".
 */
import { csvResponse, getMorosos, hoyISO, morososCsv } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET() {
  const reporte = await getMorosos();
  const csv = morososCsv(reporte);
  return csvResponse(`hermanos-en-mora-${hoyISO()}.csv`, csv);
}
