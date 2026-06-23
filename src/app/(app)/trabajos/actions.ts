"use server";

/**
 * Server Actions del módulo Trabajos / Planchas.
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("trabajos")
 * y revalida la ruta. Acceso a datos SOLO vía repo.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import type { Plancha, EstadoPlancha } from "@/lib/types";

/** Estado devuelto a useActionState para formularios. */
export interface PlanchaFormState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const ESTADOS = ["borrador", "presentada", "aprobada", "archivada"] as const;

const planchaSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(3, "El título de la plancha es obligatorio.")
    .max(200, "El título es demasiado largo."),
  autor_id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  grado: z.coerce.number().int().min(1, "Grado no válido.").max(3, "Grado no válido."),
  tema: z
    .string()
    .trim()
    .max(120, "El tema es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  resumen: z
    .string()
    .trim()
    .max(4000, "El resumen es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  archivo_url: z
    .string()
    .trim()
    .max(500, "El enlace es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null))
    .refine(
      (v) => v === null || /^https?:\/\//i.test(v),
      "El enlace debe comenzar con http:// o https://"
    ),
  tenida_id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  fecha: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length ? v : null))
    .refine(
      (v) => v === null || !Number.isNaN(new Date(v).getTime()),
      "Fecha no válida."
    ),
  estado: z.enum(ESTADOS, { message: "Estado no válido." }),
});

function parse(formData: FormData) {
  return planchaSchema.safeParse({
    titulo: formData.get("titulo"),
    autor_id: formData.get("autor_id"),
    grado: formData.get("grado"),
    tema: formData.get("tema"),
    resumen: formData.get("resumen"),
    archivo_url: formData.get("archivo_url"),
    tenida_id: formData.get("tenida_id"),
    fecha: formData.get("fecha"),
    estado: formData.get("estado"),
  });
}

/**
 * Sube (crea) una nueva plancha. Tras crearla redirige a su detalle.
 * `redirect` lanza, por lo que se llama fuera de cualquier try/catch.
 */
export async function crearPlancha(
  _prev: PlanchaFormState,
  formData: FormData
): Promise<PlanchaFormState> {
  if (!(await puedeEscribir("trabajos"))) {
    return { ok: false, error: "No tiene atribuciones para subir planchas." };
  }

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const d = parsed.data;
  const fechaISO = d.fecha ? new Date(d.fecha).toISOString() : new Date().toISOString();

  const creada = await repo.insert<Plancha>("plancha", {
    titulo: d.titulo,
    autor_id: d.autor_id,
    grado: d.grado,
    tema: d.tema,
    resumen: d.resumen,
    archivo_url: d.archivo_url,
    tenida_id: d.tenida_id,
    fecha: fechaISO,
    estado: d.estado,
  });

  revalidatePath("/trabajos");
  revalidatePath(`/trabajos/${creada.id}`);
  redirect(`/trabajos/${creada.id}`);
}

/** Actualiza los datos de una plancha existente desde el detalle. */
export async function actualizarPlancha(
  id: string,
  _prev: PlanchaFormState,
  formData: FormData
): Promise<PlanchaFormState> {
  if (!(await puedeEscribir("trabajos"))) {
    return { ok: false, error: "No tiene atribuciones para editar planchas." };
  }

  const existente = await repo.get<Plancha>("plancha", id);
  if (!existente) return { ok: false, error: "La plancha no existe." };

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const d = parsed.data;
  const fechaISO = d.fecha ? new Date(d.fecha).toISOString() : existente.fecha;

  await repo.update<Plancha>("plancha", id, {
    titulo: d.titulo,
    autor_id: d.autor_id,
    grado: d.grado,
    tema: d.tema,
    resumen: d.resumen,
    archivo_url: d.archivo_url,
    tenida_id: d.tenida_id,
    fecha: fechaISO,
    estado: d.estado,
  });

  revalidatePath("/trabajos");
  revalidatePath(`/trabajos/${id}`);
  return { ok: true };
}

const estadoSchema = z.enum(ESTADOS, { message: "Estado no válido." });

/**
 * Cambia el estado de una plancha siguiendo el flujo
 * borrador → presentada → aprobada → archivada (y reversiones).
 * Pensada para botones rápidos en el detalle.
 */
export async function cambiarEstadoPlancha(
  id: string,
  nuevoEstado: EstadoPlancha
): Promise<PlanchaFormState> {
  if (!(await puedeEscribir("trabajos"))) {
    return { ok: false, error: "No tiene atribuciones para cambiar el estado." };
  }

  const parsed = estadoSchema.safeParse(nuevoEstado);
  if (!parsed.success) return { ok: false, error: "Estado no válido." };

  const existente = await repo.get<Plancha>("plancha", id);
  if (!existente) return { ok: false, error: "La plancha no existe." };

  await repo.update<Plancha>("plancha", id, { estado: parsed.data });

  revalidatePath("/trabajos");
  revalidatePath(`/trabajos/${id}`);
  return { ok: true };
}
