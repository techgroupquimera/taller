/**
 * Route handler: exporta el cuadro lógico a CSV respetando los mismos filtros
 * y orden que la página (vía query params). Solo lectura — disponible para
 * cualquier sesión con acceso a la logia (la lectura del cuadro es general).
 *
 * GET /cuadro/export?q=&grado=&estado=&orden=&dir=
 */
import type { NextRequest } from "next/server";
import { repo } from "@/lib/data/repo";
import type { Miembro, Oficio, EstadoMiembro } from "@/lib/types";
import {
  procesarCuadro,
  mapaOficiosActivos,
  generarCSV,
  nombreArchivoCSV,
  ESTADOS_MIEMBRO,
  type ColumnaOrden,
  type DireccionOrden,
} from "../logic";

const COLUMNAS: readonly ColumnaOrden[] = ["nombre", "grado", "estado", "antiguedad", "oficio"];

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const q = sp.get("q");
  const gradoRaw = sp.get("grado");
  const grado = gradoRaw && /^[1-3]$/.test(gradoRaw) ? Number(gradoRaw) : null;
  const estadoRaw = sp.get("estado");
  const estado = ESTADOS_MIEMBRO.includes(estadoRaw as EstadoMiembro)
    ? (estadoRaw as EstadoMiembro)
    : null;
  const ordenRaw = sp.get("orden");
  const orden = COLUMNAS.includes(ordenRaw as ColumnaOrden)
    ? (ordenRaw as ColumnaOrden)
    : "grado";
  const dir: DireccionOrden = sp.get("dir") === "asc" ? "asc" : "desc";

  const [miembros, oficios] = await Promise.all([
    repo.list<Miembro>("miembro"),
    repo.list<Oficio>("oficio"),
  ]);

  const oficioPorMiembro = mapaOficiosActivos(oficios);
  const filas = procesarCuadro(miembros, { q, grado, estado, orden, dir }, oficioPorMiembro);
  const csv = generarCSV(filas, oficioPorMiembro);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombreArchivoCSV()}"`,
      "Cache-Control": "no-store",
    },
  });
}
