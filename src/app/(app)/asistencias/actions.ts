"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import type { Asistencia, EstadoAsistencia } from "@/lib/types";
import { contarQuorum, mensajeQuorum } from "./logic";

const estadoSchema = z.enum(["presente", "ausente", "justificado"]);

const registroHermanoSchema = z.object({
  miembro_id: z.string().min(1),
  estado: estadoSchema,
});

const registroVisitanteSchema = z.object({
  visitante_nombre: z.string().trim().min(1, "El nombre del visitante es obligatorio"),
  visitante_logia: z.string().trim().nullable().optional(),
  estado: estadoSchema,
});

const guardarSchema = z.object({
  tenidaId: z.string().min(1),
  hermanos: z.array(registroHermanoSchema),
  visitantes: z.array(registroVisitanteSchema),
});

export type GuardarInput = z.infer<typeof guardarSchema>;

export type GuardarResultado = {
  ok: boolean;
  mensaje: string;
};

/**
 * Pasa lista de una tenida: hace upsert por hermano (update si ya existe su
 * registro de asistencia, insert si no) y reemplaza la lista de visitantes.
 * Devuelve estado para useActionState.
 */
export async function guardarAsistencia(
  _prev: GuardarResultado | null,
  formData: FormData
): Promise<GuardarResultado> {
  if (!(await puedeEscribir("asistencias"))) {
    return { ok: false, mensaje: "No tiene atribuciones para pasar lista." };
  }

  let parsed: GuardarInput;
  try {
    const raw = JSON.parse(String(formData.get("payload") ?? "{}"));
    parsed = guardarSchema.parse(raw);
  } catch {
    return { ok: false, mensaje: "Datos de asistencia inválidos." };
  }

  const { tenidaId, hermanos, visitantes } = parsed;

  // Registros existentes de esta tenida.
  const existentes = await repo.list<Asistencia>("asistencia", { tenida_id: tenidaId });

  // ── Upsert por hermano ──
  for (const reg of hermanos) {
    const previo = existentes.find(
      (a) => !a.es_visitante && a.miembro_id === reg.miembro_id
    );
    if (previo) {
      if (previo.estado !== reg.estado) {
        await repo.update("asistencia", previo.id, { estado: reg.estado });
      }
    } else {
      await repo.insert("asistencia", {
        tenida_id: tenidaId,
        miembro_id: reg.miembro_id,
        visitante_nombre: null,
        visitante_logia: null,
        estado: reg.estado satisfies EstadoAsistencia,
        es_visitante: false,
      });
    }
  }

  // ── Visitantes: se reemplaza la lista completa ──
  const visitantesPrevios = existentes.filter((a) => a.es_visitante);
  for (const v of visitantesPrevios) {
    await repo.remove("asistencia", v.id);
  }
  for (const v of visitantes) {
    await repo.insert("asistencia", {
      tenida_id: tenidaId,
      miembro_id: null,
      visitante_nombre: v.visitante_nombre,
      visitante_logia: v.visitante_logia?.trim() ? v.visitante_logia.trim() : null,
      estado: v.estado satisfies EstadoAsistencia,
      es_visitante: true,
    });
  }

  revalidatePath("/asistencias");

  const { totalPresentes } = contarQuorum(
    hermanos.map((h) => h.estado),
    visitantes.map((v) => v.estado)
  );

  return {
    ok: true,
    mensaje: mensajeQuorum(totalPresentes),
  };
}
