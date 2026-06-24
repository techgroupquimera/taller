"use server";

/**
 * Server Actions del módulo Actas. Toda escritura verifica `puedeEscribir("actas")`.
 * Acceso a datos solo vía `repo`. IA vía `@/lib/ia/actas`.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { puedeEscribir, getProfile } from "@/lib/auth";
import { generarBorradorActa } from "@/lib/ia/actas";
import { PREGUNTAS_INSPECTOR } from "@/lib/types";
import type { Acta, Tenida, CuestionarioLiturgico } from "@/lib/types";

export interface ActaActionState {
  ok: boolean;
  error?: string;
  mensaje?: string;
  /** Para "generar con IA": contenido propuesto a volcar en el editor. */
  contenido?: string;
  origen?: "ia" | "stub";
}

/** Crea un acta nueva para una tenida sin acta y redirige a su editor. */
export async function crearActa(_prev: ActaActionState, formData: FormData): Promise<ActaActionState> {
  if (!(await puedeEscribir("actas"))) {
    return { ok: false, error: "No tiene atribuciones para crear actas." };
  }

  const parsed = z
    .object({ tenida_id: z.string().min(1, "Seleccione una tenida.") })
    .safeParse({ tenida_id: formData.get("tenida_id") });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const tenida = await repo.get<Tenida>("tenida", parsed.data.tenida_id);
  if (!tenida) {
    return { ok: false, error: "La tenida indicada no existe." };
  }

  const existentes = await repo.list<Acta>("acta", { tenida_id: tenida.id });
  if (existentes.length > 0) {
    return { ok: false, error: "Esa tenida ya tiene un acta registrada." };
  }

  const acta = await repo.insert<Acta>("acta", {
    tenida_id: tenida.id,
    contenido: null,
    audio_url: null,
    transcripcion: null,
    estado: "borrador",
    aprobada_por: null,
    // Desnormaliza grado/cuerpo/taller de la tenida para el acceso por grado.
    grado: tenida.grado,
    cuerpo_id: tenida.cuerpo_id ?? null,
    taller_id: tenida.taller_id ?? null,
  });

  revalidatePath("/actas");
  redirect(`/actas/${acta.id}`);
}

/** Guarda contenido / transcripción / estado del acta desde el editor. */
export async function guardarActa(_prev: ActaActionState, formData: FormData): Promise<ActaActionState> {
  if (!(await puedeEscribir("actas"))) {
    return { ok: false, error: "No tiene atribuciones para editar actas." };
  }

  const parsed = z
    .object({
      id: z.string().min(1),
      contenido: z.string().max(20000).optional().default(""),
      transcripcion: z.string().max(20000).optional().default(""),
      estado: z.enum(["borrador", "revision", "aprobada"]),
    })
    .safeParse({
      id: formData.get("id"),
      contenido: formData.get("contenido") ?? "",
      transcripcion: formData.get("transcripcion") ?? "",
      estado: formData.get("estado"),
    });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const acta = await repo.get<Acta>("acta", parsed.data.id);
  if (!acta) return { ok: false, error: "El acta no existe." };

  const profile = await getProfile();
  const patch: Partial<Acta> = {
    contenido: parsed.data.contenido.trim() || null,
    transcripcion: parsed.data.transcripcion.trim() || null,
    estado: parsed.data.estado,
  };
  // Si se marca como aprobada, registrar quién la aprobó.
  if (parsed.data.estado === "aprobada") {
    patch.aprobada_por = profile?.miembro_id ?? acta.aprobada_por ?? null;
  } else {
    patch.aprobada_por = null;
  }

  await repo.update<Acta>("acta", acta.id, patch);

  revalidatePath("/actas");
  revalidatePath(`/actas/${acta.id}`);
  return { ok: true, mensaje: "Acta guardada correctamente." };
}

/** Aprueba el acta (atajo de un clic desde el editor). */
export async function aprobarActa(_prev: ActaActionState, formData: FormData): Promise<ActaActionState> {
  if (!(await puedeEscribir("actas"))) {
    return { ok: false, error: "No tiene atribuciones para aprobar actas." };
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) return { ok: false, error: "Acta inválida." };

  const acta = await repo.get<Acta>("acta", id.data);
  if (!acta) return { ok: false, error: "El acta no existe." };
  if (!acta.contenido || !acta.contenido.trim()) {
    return { ok: false, error: "No se puede aprobar un acta sin contenido." };
  }

  const profile = await getProfile();
  await repo.update<Acta>("acta", acta.id, {
    estado: "aprobada",
    aprobada_por: profile?.miembro_id ?? null,
  });

  revalidatePath("/actas");
  revalidatePath(`/actas/${acta.id}`);
  return { ok: true, mensaje: "Acta aprobada." };
}

/**
 * Genera un borrador con IA. Devuelve el contenido propuesto en el estado
 * (sin persistirlo): el editor lo vuelca en el Textarea y el Secretario decide
 * si lo guarda.
 */
export async function generarConIA(_prev: ActaActionState, formData: FormData): Promise<ActaActionState> {
  if (!(await puedeEscribir("actas"))) {
    return { ok: false, error: "No tiene atribuciones para generar actas." };
  }

  const id = z.string().min(1).safeParse(formData.get("id"));
  if (!id.success) return { ok: false, error: "Acta inválida." };

  const acta = await repo.get<Acta>("acta", id.data);
  if (!acta) return { ok: false, error: "El acta no existe." };

  const tenida = await repo.get<Tenida>("tenida", acta.tenida_id);
  if (!tenida) return { ok: false, error: "No se encontró la tenida del acta." };

  // Toma la transcripción más reciente escrita en el editor, si la hay.
  const transDelForm = (formData.get("transcripcion") as string | null)?.trim() || null;

  const resultado = await generarBorradorActa({
    audioUrl: acta.audio_url,
    transcripcion: transDelForm ?? acta.transcripcion,
    tenida,
  });

  return {
    ok: true,
    contenido: resultado.contenido,
    origen: resultado.origen,
    mensaje:
      resultado.aviso ??
      (resultado.origen === "ia"
        ? "Borrador redactado con IA. Revíselo antes de guardar."
        : "Borrador de ejemplo generado."),
  };
}

// ───────────── Cuestionario del Inspector Litúrgico ─────────────

export interface CuestionarioActionState {
  ok: boolean;
  error?: string;
  mensaje?: string;
}

/**
 * Guarda (insert/update) el cuestionario del Inspector Litúrgico ligado a un
 * acta y su tenida. Las respuestas llegan como JSON {pregunta: respuesta}.
 * Se gatea con `puedeEscribir("actas")`. Se marca "completado" si hay alguna
 * respuesta con contenido; en caso contrario queda "pendiente".
 */
export async function guardarCuestionario(
  _prev: CuestionarioActionState,
  formData: FormData
): Promise<CuestionarioActionState> {
  if (!(await puedeEscribir("actas"))) {
    return { ok: false, error: "No tiene atribuciones para llenar el cuestionario." };
  }

  const parsed = z
    .object({
      acta_id: z.string().min(1),
      respuestas: z.string().optional().default("{}"),
      observaciones: z.string().max(4000).optional().default(""),
    })
    .safeParse({
      acta_id: formData.get("acta_id"),
      respuestas: formData.get("respuestas") ?? "{}",
      observaciones: formData.get("observaciones") ?? "",
    });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const acta = await repo.get<Acta>("acta", parsed.data.acta_id);
  if (!acta) return { ok: false, error: "El acta no existe." };

  // Normaliza el JSON de respuestas restringiéndolo a las preguntas conocidas.
  let respuestas: Record<string, string> = {};
  try {
    const crudo = JSON.parse(parsed.data.respuestas) as Record<string, unknown>;
    for (const pregunta of PREGUNTAS_INSPECTOR) {
      const v = crudo[pregunta];
      if (typeof v === "string" && v.trim()) respuestas[pregunta] = v.trim();
    }
  } catch {
    respuestas = {};
  }

  const observaciones = parsed.data.observaciones.trim() || null;
  const completado = Object.keys(respuestas).length > 0 || Boolean(observaciones);
  const estado = completado ? "completado" : "pendiente";

  const profile = await getProfile();

  const existentes = await repo.list<CuestionarioLiturgico>("cuestionario_liturgico", {
    acta_id: acta.id,
  });
  const previo = existentes[0];

  if (previo) {
    await repo.update<CuestionarioLiturgico>("cuestionario_liturgico", previo.id, {
      respuestas,
      observaciones,
      estado,
      inspector_id: profile?.miembro_id ?? previo.inspector_id ?? null,
    });
  } else {
    await repo.insert<CuestionarioLiturgico>("cuestionario_liturgico", {
      tenida_id: acta.tenida_id,
      acta_id: acta.id,
      inspector_id: profile?.miembro_id ?? null,
      respuestas,
      observaciones,
      estado,
    });
  }

  revalidatePath(`/actas/${acta.id}`);
  return {
    ok: true,
    mensaje:
      estado === "completado"
        ? "Cuestionario del Inspector Litúrgico guardado."
        : "Cuestionario guardado como pendiente.",
  };
}
