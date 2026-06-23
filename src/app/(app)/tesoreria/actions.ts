"use server";

/**
 * Server Actions del módulo Tesorería (movimientos del Taller y Tronco
 * de Beneficencia). Toda escritura valida con zod, verifica permisos con
 * puedeEscribir("tesoreria") / puedeEscribir("beneficencia") y revalida la
 * ruta. Acceso a datos SOLO vía repo.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/repo";
import { puedeEscribir, getProfile } from "@/lib/auth";
import type { Movimiento } from "@/lib/types";

/** Estado devuelto a useActionState para el formulario de movimiento. */
export interface MovimientoFormState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const TIPOS = ["ingreso", "egreso"] as const;

const movimientoSchema = z.object({
  tipo: z.enum(TIPOS, { message: "Seleccione si es ingreso o egreso." }),
  categoria: z
    .string()
    .trim()
    .min(1, "Indique la categoría del movimiento.")
    .max(80, "La categoría es demasiado larga."),
  descripcion: z
    .string()
    .trim()
    .max(400, "La descripción es demasiado larga.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  monto: z.coerce
    .number({ message: "Indique un monto válido." })
    .positive("El monto debe ser mayor a cero.")
    .max(10_000_000, "El monto es demasiado alto."),
  fecha: z
    .string()
    .min(1, "Indique la fecha del movimiento.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Fecha no válida."),
  es_beneficencia: z.coerce.boolean().default(false),
});

function parse(formData: FormData) {
  return movimientoSchema.safeParse({
    tipo: formData.get("tipo"),
    categoria: formData.get("categoria"),
    descripcion: formData.get("descripcion"),
    monto: formData.get("monto"),
    fecha: formData.get("fecha"),
    // El checkbox solo envía valor cuando está marcado.
    es_beneficencia: formData.get("es_beneficencia") != null,
  });
}

/**
 * Registra un nuevo movimiento de tesorería (ingreso o egreso). Si el
 * movimiento pertenece al Tronco de Beneficencia exige la atribución de
 * beneficencia; en caso contrario, la de tesorería.
 */
export async function registrarMovimiento(
  _prev: MovimientoFormState,
  formData: FormData
): Promise<MovimientoFormState> {
  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const seccion = parsed.data.es_beneficencia ? "beneficencia" : "tesoreria";
  if (!(await puedeEscribir(seccion))) {
    return {
      ok: false,
      error: parsed.data.es_beneficencia
        ? "No tiene atribuciones sobre el Tronco de Beneficencia."
        : "No tiene atribuciones para registrar movimientos de tesorería.",
    };
  }

  // Quién registra el movimiento (para trazabilidad).
  const profile = await getProfile();

  await repo.insert<Movimiento>("movimiento", {
    tipo: parsed.data.tipo,
    categoria: parsed.data.categoria,
    descripcion: parsed.data.descripcion,
    monto: parsed.data.monto,
    moneda: "BOB",
    fecha: parsed.data.fecha,
    miembro_id: null,
    obolo_id: null,
    registrado_por: profile?.miembro_id ?? null,
    es_beneficencia: parsed.data.es_beneficencia,
  });

  revalidatePath("/tesoreria");
  return { ok: true };
}

/**
 * Elimina un movimiento. Exige la atribución correspondiente según se trate
 * de un movimiento del Tronco de Beneficencia o de la caja general.
 */
export async function eliminarMovimiento(id: string): Promise<MovimientoFormState> {
  const existente = await repo.get<Movimiento>("movimiento", id);
  if (!existente) return { ok: false, error: "El movimiento no existe." };

  const seccion = existente.es_beneficencia ? "beneficencia" : "tesoreria";
  if (!(await puedeEscribir(seccion))) {
    return { ok: false, error: "No tiene atribuciones para eliminar este movimiento." };
  }

  await repo.remove("movimiento", id);

  revalidatePath("/tesoreria");
  return { ok: true };
}
