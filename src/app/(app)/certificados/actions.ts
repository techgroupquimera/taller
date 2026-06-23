"use server";

/**
 * Server Actions del módulo Certificados.
 * Emite certificados con un código de verificación único (formato LO7-XXX-####).
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("certificados")
 * y revalida las rutas. Acceso a datos SOLO vía repo.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import type { Certificado, Miembro, TipoCertificado } from "@/lib/types";
import { generarCodigoUnico } from "./logic";

/** Estado devuelto a useActionState para el formulario de emisión. */
export interface CertificadoFormState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const TIPOS = ["presencia", "grado", "aniversario"] as const;

const certificadoSchema = z.object({
  miembro_id: z.string().min(1, "Seleccione al hermano."),
  tipo: z.enum(TIPOS, { message: "Seleccione el tipo de certificado." }),
  tenida_id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  titulo: z
    .string()
    .trim()
    .min(3, "El título es demasiado corto.")
    .max(160, "El título es demasiado largo."),
  descripcion: z
    .string()
    .trim()
    .max(2000, "La descripción es demasiado larga.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
});

function parse(formData: FormData) {
  return certificadoSchema.safeParse({
    miembro_id: formData.get("miembro_id"),
    tipo: formData.get("tipo"),
    tenida_id: formData.get("tenida_id"),
    titulo: formData.get("titulo"),
    descripcion: formData.get("descripcion"),
  });
}

/**
 * Genera un código de verificación único con formato LO7-<PREFIJO>-####.
 * Lee los códigos ya emitidos del repo y delega el cálculo correlativo a la
 * función pura `generarCodigoUnico` (testeable en logic.ts).
 */
async function generarCodigo(tipo: TipoCertificado): Promise<string> {
  const existentes = await repo.list<Certificado>("certificado");
  return generarCodigoUnico(tipo, existentes.map((c) => c.codigo));
}

/**
 * Emite (crea) un nuevo certificado con su código único.
 * Tras emitirlo redirige al listado. `redirect` lanza, así que va fuera del try.
 */
export async function emitirCertificado(
  _prev: CertificadoFormState,
  formData: FormData
): Promise<CertificadoFormState> {
  if (!(await puedeEscribir("certificados"))) {
    return { ok: false, error: "No tiene atribuciones para emitir certificados." };
  }

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const miembro = await repo.get<Miembro>("miembro", parsed.data.miembro_id);
  if (!miembro) {
    return {
      ok: false,
      error: "El hermano seleccionado no existe.",
      errores: { miembro_id: ["Hermano no válido."] },
    };
  }

  const codigo = await generarCodigo(parsed.data.tipo);

  await repo.insert<Certificado>("certificado", {
    miembro_id: parsed.data.miembro_id,
    tipo: parsed.data.tipo,
    tenida_id: parsed.data.tenida_id,
    titulo: parsed.data.titulo,
    descripcion: parsed.data.descripcion,
    pdf_url: null,
    codigo,
    emitido: new Date().toISOString().slice(0, 10),
  });

  revalidatePath("/certificados");
  redirect("/certificados");
}

/** Anula (elimina) un certificado emitido. */
export async function anularCertificado(id: string): Promise<CertificadoFormState> {
  if (!(await puedeEscribir("certificados"))) {
    return { ok: false, error: "No tiene atribuciones para anular certificados." };
  }

  const existente = await repo.get<Certificado>("certificado", id);
  if (!existente) return { ok: false, error: "El certificado no existe." };

  await repo.remove("certificado", id);

  revalidatePath("/certificados");
  return { ok: true };
}
