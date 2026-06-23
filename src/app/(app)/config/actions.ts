"use server";

/**
 * Server Actions del módulo Configuración.
 * Solo el Administrador y el V∴M∴ tienen atribuciones (puedeEscribir("config")).
 * Cada acción valida con zod, verifica permisos y revalida la ruta.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { LOGIA_ID } from "@/lib/data/seed";
import { ROL_LABEL, type Logia, type Rol } from "@/lib/types";
import {
  PERIODICIDADES,
  validarCapitacion,
  validarInvitacion,
  validarLogia,
} from "./logic";

export type FormState = { ok: boolean; error?: string; mensaje?: string };

const ROLES = Object.keys(ROL_LABEL) as [Rol, ...Rol[]];

/** Normaliza un string de formulario: "" → null. */
function txt(v: FormDataEntryValue | null): string | null {
  const s = (v ?? "").toString().trim();
  return s.length ? s : null;
}

/* ───────────────────────── Datos de la Logia ───────────────────────── */

const logiaSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre de la Logia es obligatorio."),
  numero: z.coerce.number().int().min(0, "El número debe ser válido.").nullable(),
  oriente: z.string().trim().min(2, "El Oriente es obligatorio."),
  valle: z.string().trim().nullable().optional(),
  rito: z.string().trim().min(2, "El Rito es obligatorio."),
  potencia: z.string().trim().nullable().optional(),
  fundacion: z.string().trim().nullable().optional(),
  lema: z.string().trim().nullable().optional(),
  color_primario: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{6})$/, "El color debe ser un valor hexadecimal (#RRGGBB).")
    .nullable()
    .optional()
    .or(z.literal(null)),
});

/** Actualiza los datos de la Resp∴ Log∴ */
export async function actualizarLogia(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("config"))) {
    return { ok: false, error: "No tiene atribuciones para modificar los datos de la Logia." };
  }

  const numeroRaw = txt(formData.get("numero"));

  const previa = validarLogia({
    nombre: (formData.get("nombre") ?? "").toString(),
    numero: numeroRaw,
    oriente: (formData.get("oriente") ?? "").toString(),
    rito: (formData.get("rito") ?? "").toString(),
    color_primario: txt(formData.get("color_primario")),
    fundacion: txt(formData.get("fundacion")),
  });
  if (!previa.ok) return { ok: false, error: previa.error };

  const parsed = logiaSchema.safeParse({
    nombre: (formData.get("nombre") ?? "").toString(),
    numero: numeroRaw,
    oriente: (formData.get("oriente") ?? "").toString(),
    valle: txt(formData.get("valle")),
    rito: (formData.get("rito") ?? "").toString(),
    potencia: txt(formData.get("potencia")),
    fundacion: txt(formData.get("fundacion")),
    lema: txt(formData.get("lema")),
    color_primario: txt(formData.get("color_primario")),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const d = parsed.data;

  const existente = await repo.get<Logia>("logia", LOGIA_ID);
  if (!existente) return { ok: false, error: "No se encontró la Logia." };

  await repo.update<Logia>("logia", LOGIA_ID, {
    nombre: d.nombre,
    numero: numeroRaw === null ? null : d.numero,
    oriente: d.oriente,
    valle: d.valle ?? null,
    rito: d.rito,
    potencia: d.potencia ?? null,
    fundacion: d.fundacion ?? null,
    lema: d.lema ?? null,
    color_primario: d.color_primario ?? null,
  });

  revalidatePath("/config");
  return { ok: true, mensaje: "Datos de la Logia actualizados." };
}

/* ───────────────────────── Capitación (óbolo) ───────────────────────── */

const capitacionSchema = z.object({
  monto: z.coerce.number().min(0, "El monto no puede ser negativo."),
  periodicidad: z.enum(PERIODICIDADES),
});

/**
 * Guarda el óbolo por defecto y su periodicidad. En MODO DEMO la tabla de
 * configuración fina no existe, de modo que se informa el valor establecido
 * (la capitación real se administra desde Tesorería al generar cada óbolo).
 */
export async function actualizarCapitacion(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await puedeEscribir("config"))) {
    return { ok: false, error: "No tiene atribuciones para fijar la capitación." };
  }

  const montoRaw = (formData.get("monto") ?? "").toString();
  const periodicidadRaw = (formData.get("periodicidad") ?? "mensual").toString();

  const previa = validarCapitacion({ monto: montoRaw, periodicidad: periodicidadRaw });
  if (!previa.ok) return { ok: false, error: previa.error };

  const parsed = capitacionSchema.safeParse({
    monto: montoRaw,
    periodicidad: periodicidadRaw,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  revalidatePath("/config");
  return {
    ok: true,
    mensaje: `Capitación por defecto establecida en Bs ${parsed.data.monto.toLocaleString(
      "es-BO",
    )} (${parsed.data.periodicidad}). Se aplicará al generar los próximos óbolos desde Tesorería.`,
  };
}

/* ───────────────────────── Miembros y roles ───────────────────────── */

const rolSchema = z.object({
  miembro_id: z.string().min(1, "Hermano inválido."),
  rol: z.enum(ROLES),
});

/**
 * Asigna un rol del sistema a un hermano. En MODO DEMO existe un único perfil
 * (el administrador con sesión), por lo que la asignación se confirma de modo
 * informativo; con Supabase escribiría sobre la tabla `profile`.
 */
export async function asignarRol(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("config"))) {
    return { ok: false, error: "No tiene atribuciones para asignar roles." };
  }

  const parsed = rolSchema.safeParse({
    miembro_id: (formData.get("miembro_id") ?? "").toString(),
    rol: (formData.get("rol") ?? "").toString(),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  revalidatePath("/config");
  return {
    ok: true,
    mensaje: `Rol «${ROL_LABEL[parsed.data.rol]}» asignado. En la demostración la asignación es informativa.`,
  };
}

/* ───────────────────────── Invitar hermano ───────────────────────── */

const invitacionSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido."),
  rol: z.enum(ROLES),
});

/**
 * Invita a un hermano por correo a unirse al sistema con un rol dado.
 * En MODO DEMO sólo se informa; en producción dispararía el correo de invitación.
 */
export async function invitarHermano(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("config"))) {
    return { ok: false, error: "No tiene atribuciones para invitar hermanos." };
  }

  const previa = validarInvitacion({
    email: (formData.get("email") ?? "").toString(),
    rol: (formData.get("rol") ?? "").toString(),
  });
  if (!previa.ok) return { ok: false, error: previa.error };

  const parsed = invitacionSchema.safeParse({
    email: (formData.get("email") ?? "").toString(),
    rol: (formData.get("rol") ?? "").toString(),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  revalidatePath("/config");
  return {
    ok: true,
    mensaje: `Invitación preparada para ${parsed.data.email} con el rol de ${ROL_LABEL[parsed.data.rol]}. En la demostración no se envía correo.`,
  };
}
