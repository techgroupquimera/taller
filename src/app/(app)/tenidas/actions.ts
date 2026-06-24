"use server";

/**
 * Server Actions del módulo Tenidas (sesiones del Taller).
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("tenidas")
 * y revalida la ruta. Acceso a datos SOLO vía repo.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import type { Tenida, EstadoTenida } from "@/lib/types";
import { construirDuplicado } from "./logic";

/** Estado devuelto a useActionState para formularios. */
export interface TenidaFormState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const TIPOS = ["ordinaria", "extraordinaria", "blanca", "magna", "funebre", "aniversario"] as const;
const ESTADOS = ["programada", "realizada", "suspendida"] as const;

/** Texto opcional → null si viene vacío (para ids de cuerpo/taller). */
const idOpcional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length ? v : null));

const tenidaSchema = z.object({
  fecha: z
    .string()
    .min(1, "Indique la fecha y hora de la tenida.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Fecha u hora no válida."),
  tipo: z.enum(TIPOS, { message: "Seleccione el tipo de tenida." }),
  // Simbolismo (1–3) + escocismo (hasta XXXIII).
  grado: z.coerce.number().int().min(1, "Grado no válido.").max(33, "Grado no válido."),
  lugar: z
    .string()
    .trim()
    .max(160, "El lugar es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  orden_del_dia: z
    .string()
    .trim()
    .max(4000, "La orden del día es demasiado larga.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  estado: z.enum(ESTADOS, { message: "Estado no válido." }),
  cuerpo_id: idOpcional,
  taller_id: idOpcional,
});

function parse(formData: FormData) {
  return tenidaSchema.safeParse({
    fecha: formData.get("fecha"),
    tipo: formData.get("tipo"),
    grado: formData.get("grado"),
    lugar: formData.get("lugar"),
    orden_del_dia: formData.get("orden_del_dia"),
    estado: formData.get("estado"),
    cuerpo_id: formData.get("cuerpo_id"),
    taller_id: formData.get("taller_id"),
  });
}

/**
 * Convoca (crea) una nueva tenida. Tras crearla redirige a su detalle.
 * `redirect` lanza, por lo que se llama fuera de cualquier try/catch.
 */
export async function crearTenida(
  _prev: TenidaFormState,
  formData: FormData
): Promise<TenidaFormState> {
  if (!(await puedeEscribir("tenidas"))) {
    return { ok: false, error: "No tiene atribuciones para convocar tenidas." };
  }

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  // La fecha del <input datetime-local> llega sin zona: la normalizamos a ISO.
  const fechaISO = new Date(parsed.data.fecha).toISOString();

  const creada = await repo.insert<Tenida>("tenida", {
    fecha: fechaISO,
    tipo: parsed.data.tipo,
    grado: parsed.data.grado,
    lugar: parsed.data.lugar,
    orden_del_dia: parsed.data.orden_del_dia,
    estado: parsed.data.estado,
    cuerpo_id: parsed.data.cuerpo_id,
    taller_id: parsed.data.taller_id,
  });

  revalidatePath("/tenidas");
  revalidatePath(`/tenidas/${creada.id}`);
  redirect(`/tenidas/${creada.id}`);
}

/** Actualiza los datos de una tenida existente desde el detalle. */
export async function actualizarTenida(
  id: string,
  _prev: TenidaFormState,
  formData: FormData
): Promise<TenidaFormState> {
  if (!(await puedeEscribir("tenidas"))) {
    return { ok: false, error: "No tiene atribuciones para editar tenidas." };
  }

  const existente = await repo.get<Tenida>("tenida", id);
  if (!existente) return { ok: false, error: "La tenida no existe." };

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const fechaISO = new Date(parsed.data.fecha).toISOString();

  await repo.update<Tenida>("tenida", id, {
    fecha: fechaISO,
    tipo: parsed.data.tipo,
    grado: parsed.data.grado,
    lugar: parsed.data.lugar,
    orden_del_dia: parsed.data.orden_del_dia,
    estado: parsed.data.estado,
    cuerpo_id: parsed.data.cuerpo_id,
    taller_id: parsed.data.taller_id,
  });

  revalidatePath("/tenidas");
  revalidatePath(`/tenidas/${id}`);
  return { ok: true };
}

const estadoSchema = z.enum(ESTADOS, { message: "Estado no válido." });

/**
 * Cambia el estado de una tenida (programada → realizada / suspendida, etc.).
 * Pensada para botones rápidos en el detalle.
 */
export async function cambiarEstadoTenida(
  id: string,
  nuevoEstado: EstadoTenida
): Promise<TenidaFormState> {
  if (!(await puedeEscribir("tenidas"))) {
    return { ok: false, error: "No tiene atribuciones para cambiar el estado." };
  }

  const parsed = estadoSchema.safeParse(nuevoEstado);
  if (!parsed.success) return { ok: false, error: "Estado no válido." };

  const existente = await repo.get<Tenida>("tenida", id);
  if (!existente) return { ok: false, error: "La tenida no existe." };

  await repo.update<Tenida>("tenida", id, { estado: parsed.data });

  revalidatePath("/tenidas");
  revalidatePath(`/tenidas/${id}`);
  return { ok: true };
}

/**
 * Duplica una tenida: crea una NUEVA tenida programada con el mismo tipo,
 * grado, lugar y orden del día, desplazada a la siguiente semana. Tras
 * crearla redirige a su detalle. `redirect` lanza: va fuera de try/catch.
 */
export async function duplicarTenida(id: string): Promise<TenidaFormState> {
  if (!(await puedeEscribir("tenidas"))) {
    return { ok: false, error: "No tiene atribuciones para duplicar tenidas." };
  }

  const origen = await repo.get<Tenida>("tenida", id);
  if (!origen) return { ok: false, error: "La tenida no existe." };

  const valores = construirDuplicado(origen);

  const creada = await repo.insert<Tenida>("tenida", valores);

  revalidatePath("/tenidas");
  revalidatePath(`/tenidas/${creada.id}`);
  redirect(`/tenidas/${creada.id}`);
}
