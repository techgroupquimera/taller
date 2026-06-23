"use server";

/**
 * Server Actions del módulo Perfil (vista del hermano autenticado).
 *
 * Solo permite que el hermano edite SUS PROPIOS datos de contacto.
 * La seguridad no depende del cliente: la acción ignora cualquier id recibido
 * y opera siempre sobre el miembro_id del profile en sesión.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { repo } from "@/lib/data/repo";
import { getProfile } from "@/lib/auth";
import type { Miembro } from "@/lib/types";

export type FormState = { ok: boolean; error?: string; mensaje?: string };

/** Normaliza un string de formulario: "" → null. */
function txt(v: FormDataEntryValue | null): string | null {
  const s = (v ?? "").toString().trim();
  return s.length ? s : null;
}

const contactoSchema = z.object({
  telefono: z
    .string()
    .trim()
    .max(30, "El teléfono es demasiado largo.")
    .nullable()
    .optional(),
  email: z
    .string()
    .trim()
    .email("El correo electrónico no es válido.")
    .nullable()
    .optional()
    .or(z.literal(null)),
  direccion: z
    .string()
    .trim()
    .max(200, "La dirección es demasiado larga.")
    .nullable()
    .optional(),
  profesion: z
    .string()
    .trim()
    .max(120, "La profesión es demasiado larga.")
    .nullable()
    .optional(),
});

/**
 * Actualiza los datos de contacto del propio hermano (teléfono, correo,
 * dirección y profesión). Solo sobre su miembro_id; nunca sobre otro.
 */
export async function actualizarMiContacto(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const profile = await getProfile();
  if (!profile?.miembro_id) {
    return { ok: false, error: "No hay un hermano asociado a su sesión." };
  }

  const existente = await repo.get<Miembro>("miembro", profile.miembro_id);
  if (!existente) {
    return { ok: false, error: "No se encontró su ficha en el cuadro." };
  }

  const parsed = contactoSchema.safeParse({
    telefono: txt(formData.get("telefono")),
    email: txt(formData.get("email")),
    direccion: txt(formData.get("direccion")),
    profesion: txt(formData.get("profesion")),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const d = parsed.data;

  await repo.update<Miembro>("miembro", profile.miembro_id, {
    telefono: d.telefono ?? null,
    email: d.email ?? null,
    direccion: d.direccion ?? null,
    profesion: d.profesion ?? null,
  });

  revalidatePath("/perfil");
  return { ok: true, mensaje: "Sus datos de contacto fueron actualizados." };
}
