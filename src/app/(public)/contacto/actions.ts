"use server";

/**
 * Server Action del formulario de contacto público.
 *
 * El portal público no expone datos internos ni escribe en tablas de la logia:
 * esta acción valida la consulta del visitante con zod y devuelve un acuse de
 * recibo. En producción, aquí se enviaría un correo / mensaje al Secretario
 * (integración fuera del alcance del modo demo). No requiere permisos: es un
 * endpoint público de solo-lectura para la logia.
 */
import { z } from "zod";

export interface ContactoFormState {
  ok: boolean;
  mensaje?: string;
  error?: string;
  errores?: Record<string, string[]>;
}

const contactoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "Indíquenos su nombre.")
    .max(120, "El nombre es demasiado largo."),
  email: z
    .string()
    .trim()
    .min(1, "Indique un correo de contacto.")
    .email("El correo no es válido.")
    .max(160, "El correo es demasiado largo."),
  telefono: z
    .string()
    .trim()
    .max(40, "El teléfono es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  asunto: z
    .string()
    .trim()
    .max(160, "El asunto es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  mensaje: z
    .string()
    .trim()
    .min(10, "Escriba un mensaje de al menos 10 caracteres.")
    .max(4000, "El mensaje es demasiado largo."),
});

export async function enviarContacto(
  _prev: ContactoFormState,
  formData: FormData
): Promise<ContactoFormState> {
  // Honeypot anti-spam: campo oculto que un humano nunca rellena.
  if ((formData.get("website") as string)?.length) {
    return { ok: true, mensaje: "Gracias por su mensaje." };
  }

  const parsed = contactoSchema.safeParse({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    telefono: formData.get("telefono"),
    asunto: formData.get("asunto"),
    mensaje: formData.get("mensaje"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  // Acuse de recibo. (La entrega al Secretario se integra en producción.)
  return {
    ok: true,
    mensaje:
      "Hemos recibido su mensaje. Un Hermano del Taller le responderá con la mayor discreción y brevedad posibles.",
  };
}
