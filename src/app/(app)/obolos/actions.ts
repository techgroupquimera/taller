"use server";

/**
 * Server Actions del módulo Óbolos (capitación).
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("tesoreria")
 * y revalida la ruta. Acceso a datos SOLO vía repo.
 *
 * - marcarPagado:        cobra un óbolo y registra el ingreso en Tesorería.
 * - marcarMora:          marca como en mora los óbolos pendientes vencidos.
 * - generarObolosPeriodo: emite óbolos pendientes a los HH∴ activos sin óbolo.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/repo";
import { puedeEscribir, getProfile } from "@/lib/auth";
import type { Obolo, Miembro, Movimiento } from "@/lib/types";
import { obolosAVencer, miembrosSinObolo, vencimientoPorDefecto } from "./logic";

export interface OboloActionState {
  ok: boolean;
  mensaje?: string;
  error?: string;
}

/** Periodo en formato "YYYY-MM". */
const periodoSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Periodo no válido (use AAAA-MM).");

/* ───────────────────────── marcarPagado ───────────────────────── */

const METODOS = ["Efectivo", "Transferencia", "QR", "Tarjeta"] as const;

const marcarPagadoSchema = z.object({
  oboloId: z.string().min(1, "Óbolo no válido."),
  metodo: z.enum(METODOS, { message: "Seleccione un método de pago válido." }),
});

/**
 * Marca un óbolo como pagado (estado, fecha_pago, método) y registra el
 * correspondiente movimiento de ingreso en la categoría "Capitación".
 */
export async function marcarPagado(
  oboloId: string,
  metodo: string
): Promise<OboloActionState> {
  if (!(await puedeEscribir("tesoreria"))) {
    return { ok: false, error: "No tiene atribuciones de Tesorería para cobrar óbolos." };
  }

  const parsed = marcarPagadoSchema.safeParse({ oboloId, metodo });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const obolo = await repo.get<Obolo>("obolo", parsed.data.oboloId);
  if (!obolo) return { ok: false, error: "El óbolo no existe." };
  if (obolo.estado === "pagado") {
    return { ok: false, error: "Este óbolo ya figura como pagado." };
  }
  if (obolo.estado === "exento") {
    return { ok: false, error: "Un óbolo exento no requiere pago." };
  }

  const hoy = new Date().toISOString().slice(0, 10);

  await repo.update<Obolo>("obolo", parsed.data.oboloId, {
    estado: "pagado",
    fecha_pago: hoy,
    metodo: parsed.data.metodo,
  });

  // Registrar el ingreso en el libro de Tesorería.
  const profile = await getProfile();
  const miembro = await repo.get<Miembro>("miembro", obolo.miembro_id);
  const nombre = miembro ? `${miembro.nombres} ${miembro.apellidos}` : "HH∴";

  await repo.insert<Movimiento>("movimiento", {
    tipo: "ingreso",
    categoria: "Capitación",
    descripcion: `Capitación ${obolo.periodo} · ${nombre} · ${parsed.data.metodo}`,
    monto: obolo.monto,
    moneda: obolo.moneda,
    fecha: hoy,
    miembro_id: obolo.miembro_id,
    obolo_id: obolo.id,
    registrado_por: profile?.miembro_id ?? null,
    es_beneficencia: false,
  });

  revalidatePath("/obolos");
  revalidatePath("/tesoreria");
  return { ok: true, mensaje: "Óbolo cobrado y registrado en Tesorería." };
}

/* ───────────────────────── marcarMora ───────────────────────── */

const marcarMoraSchema = z.object({ periodo: periodoSchema });

/**
 * Marca como "mora" todos los óbolos pendientes del periodo cuyo vencimiento
 * ya pasó. Devuelve cuántos quedaron en mora.
 */
export async function marcarMora(periodo: string): Promise<OboloActionState> {
  if (!(await puedeEscribir("tesoreria"))) {
    return { ok: false, error: "No tiene atribuciones de Tesorería." };
  }

  const parsed = marcarMoraSchema.safeParse({ periodo });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Periodo no válido." };
  }

  const obolos = await repo.list<Obolo>("obolo", { periodo: parsed.data.periodo });

  const aVencer = obolosAVencer(obolos);
  for (const id of aVencer) {
    await repo.update<Obolo>("obolo", id, { estado: "mora" });
  }
  const afectados = aVencer.length;

  revalidatePath("/obolos");
  return afectados > 0
    ? { ok: true, mensaje: `${afectados} óbolo(s) marcado(s) en mora por vencimiento.` }
    : { ok: true, mensaje: "No hay óbolos pendientes vencidos para marcar en mora." };
}

/* ──────────────────── generarObolosPeriodo ──────────────────── */

const generarSchema = z.object({
  periodo: periodoSchema,
  monto: z.coerce
    .number({ message: "Indique el monto de la capitación." })
    .positive("El monto debe ser mayor a 0.")
    .max(100000, "Monto demasiado alto."),
});

/**
 * Emite óbolos pendientes de "Capitación" para todos los HH∴ activos que aún
 * no tengan óbolo en el periodo indicado. Vencimiento = día 10 del periodo.
 */
export async function generarObolosPeriodo(
  _prev: OboloActionState | null,
  formData: FormData
): Promise<OboloActionState> {
  if (!(await puedeEscribir("tesoreria"))) {
    return { ok: false, error: "No tiene atribuciones de Tesorería para emitir óbolos." };
  }

  const parsed = generarSchema.safeParse({
    periodo: formData.get("periodo"),
    monto: formData.get("monto"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const { periodo, monto } = parsed.data;

  const [miembros, existentes] = await Promise.all([
    repo.list<Miembro>("miembro", { estado: "activo" }),
    repo.list<Obolo>("obolo", { periodo }),
  ]);

  const idsFaltantes = miembrosSinObolo(miembros, existentes);
  const vencimiento = vencimientoPorDefecto(periodo);

  for (const miembroId of idsFaltantes) {
    await repo.insert<Obolo>("obolo", {
      miembro_id: miembroId,
      periodo,
      concepto: "Capitación",
      monto,
      moneda: "BOB",
      estado: "pendiente",
      fecha_vencimiento: vencimiento,
      fecha_pago: null,
      metodo: null,
    });
  }
  const creados = idsFaltantes.length;

  revalidatePath("/obolos");
  return creados > 0
    ? { ok: true, mensaje: `${creados} óbolo(s) emitido(s) a los HH∴ activos.` }
    : { ok: true, mensaje: "Todos los HH∴ activos ya tienen óbolo en este periodo." };
}
