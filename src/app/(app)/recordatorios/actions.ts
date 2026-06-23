"use server";

/**
 * Server Actions del módulo Recordatorios (WhatsApp).
 *
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("recordatorios")
 * y revalida la ruta. Acceso a datos SOLO vía repo. El envío real se delega a
 * la capa @/lib/whatsapp/send (Meta Cloud API / Twilio / simulación demo).
 *
 * - generarRecordatoriosObolos: crea recordatorios para HH∴ con óbolos en mora.
 * - generarCitacion:            genera citación a una tenida programada para los activos.
 * - enviarRecordatorio:         envía un recordatorio por WhatsApp y marca su estado.
 * - cancelarRecordatorio:       anula un recordatorio pendiente.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { nombreCompleto, formatBs, formatFechaHora, formatPeriodo } from "@/lib/format";
import { TIPO_TENIDA_LABEL } from "@/lib/types";
import type { Recordatorio, Miembro, Obolo, Tenida } from "@/lib/types";
import { enviarWhatsApp } from "@/lib/whatsapp/send";
import { PLANTILLA_DEFECTO } from "./constants";
import {
  agruparMoraPorHermano,
  construirMensajeObolo,
  construirMensajeCitacion,
  historialEnviados,
  historialCsv,
  instanteAviso,
  marcaTenida,
  miembrosYaCitados,
  plantillaPorId,
  type FilaHistorialCsv,
} from "./logic";

export interface RecordatorioActionState {
  ok: boolean;
  mensaje?: string;
  error?: string;
}

/** Resuelve el cuerpo de una plantilla por id (o la de defecto del tipo). */
function cuerpoPlantilla(
  tipo: "obolo" | "citacion",
  plantillaId: string | null | undefined
): string {
  const id = plantillaId || PLANTILLA_DEFECTO[tipo];
  const p = plantillaPorId(id) ?? plantillaPorId(PLANTILLA_DEFECTO[tipo]);
  return p?.cuerpo ?? "";
}

/** Programa por defecto a las 14:00 del día siguiente (hora discreta para avisos). */
function programadoPorDefecto(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(14, 0, 0, 0);
  return d.toISOString();
}

/* ──────────────── generarRecordatoriosObolos ──────────────── */

/**
 * Crea un recordatorio fraternal por cada HH∴ con óbolos en mora que aún no
 * tenga un recordatorio de óbolo pendiente. Devuelve cuántos se generaron.
 */
export async function generarRecordatoriosObolos(
  plantillaId?: string | null
): Promise<RecordatorioActionState> {
  if (!(await puedeEscribir("recordatorios"))) {
    return { ok: false, error: "No tiene atribuciones para generar recordatorios." };
  }

  const [obolos, miembros, existentes] = await Promise.all([
    repo.list<Obolo>("obolo", { estado: "mora" }),
    repo.list<Miembro>("miembro"),
    repo.list<Recordatorio>("recordatorio", { tipo: "obolo", estado: "pendiente" }),
  ]);

  if (!obolos.length) {
    return { ok: true, mensaje: "No hay HH∴ con óbolos en mora. El Taller está al día." };
  }

  const porMiembro = new Map(miembros.map((m) => [m.id, m]));
  const yaTiene = existentes
    .map((r) => r.miembro_id)
    .filter((id): id is string => Boolean(id));

  // Agrupar la mora por hermano (un recordatorio por HH∴, sumando montos).
  const grupos = agruparMoraPorHermano(
    obolos.filter((o): o is Obolo & { miembro_id: string } => Boolean(o.miembro_id)),
    yaTiene
  );

  const cuerpo = cuerpoPlantilla("obolo", plantillaId);
  let creados = 0;
  const programado = programadoPorDefecto();

  for (const { miembroId, total, periodos } of grupos) {
    const m = porMiembro.get(miembroId);
    if (!m) continue;
    if (m.estado !== "activo") continue; // no importunamos a HH∴ en sueños/honorarios
    if (!m.telefono) continue;

    const detallePeriodos = periodos.map((p) => formatPeriodo(p)).join(", ");

    const mensaje = construirMensajeObolo(
      cuerpo,
      m,
      formatBs(total),
      detallePeriodos
    );

    await repo.insert<Recordatorio>("recordatorio", {
      miembro_id: m.id,
      tipo: "obolo",
      canal: "whatsapp",
      mensaje,
      estado: "pendiente",
      programado_para: programado,
      enviado_at: null,
    });
    creados++;
  }

  revalidatePath("/recordatorios");

  if (creados === 0) {
    return {
      ok: true,
      mensaje: "Los HH∴ en mora ya tienen un recordatorio pendiente.",
    };
  }
  return {
    ok: true,
    mensaje: `${creados} recordatorio(s) fraternal(es) de óbolos generado(s).`,
  };
}

/* ──────────────────────── generarCitacion ──────────────────────── */

const citacionSchema = z.object({
  tenidaId: z.string().min(1, "Seleccione una tenida."),
  plantillaId: z.string().optional(),
});

/**
 * Genera una citación por WhatsApp a TODOS los HH∴ activos para una tenida
 * programada. Crea un recordatorio por hermano. No duplica si ya existe una
 * citación pendiente del mismo hermano para esa tenida (se rastrea por mensaje).
 */
export async function generarCitacion(
  _prev: RecordatorioActionState | null,
  formData: FormData
): Promise<RecordatorioActionState> {
  if (!(await puedeEscribir("recordatorios"))) {
    return { ok: false, error: "No tiene atribuciones para emitir citaciones." };
  }

  const parsed = citacionSchema.safeParse({
    tenidaId: formData.get("tenidaId"),
    plantillaId: formData.get("plantillaId") ?? undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const tenida = await repo.get<Tenida>("tenida", parsed.data.tenidaId);
  if (!tenida) return { ok: false, error: "La tenida no existe." };
  if (tenida.estado !== "programada") {
    return { ok: false, error: "Solo se cita a tenidas programadas." };
  }

  const [miembros, existentes] = await Promise.all([
    repo.list<Miembro>("miembro", { estado: "activo" }),
    repo.list<Recordatorio>("recordatorio", { tipo: "citacion", estado: "pendiente" }),
  ]);

  // Marca de tenida embebida para no duplicar la misma citación pendiente.
  const marca = marcaTenida(tenida.id);
  const yaCitado = miembrosYaCitados(existentes, tenida.id);

  const tipoLabel = TIPO_TENIDA_LABEL[tenida.tipo];
  // Citar con anticipación: 24h antes de la tenida (o ya, si la fecha es inválida).
  const programado = instanteAviso(tenida.fecha) ?? programadoPorDefecto();

  const cuerpo = cuerpoPlantilla("citacion", parsed.data.plantillaId);
  let creados = 0;
  for (const m of miembros) {
    if (yaCitado.has(m.id)) continue;
    if (!m.telefono) continue;

    const mensaje = construirMensajeCitacion(
      cuerpo,
      m,
      tipoLabel,
      formatFechaHora(tenida.fecha),
      tenida.lugar,
      tenida.orden_del_dia,
      marca
    );

    await repo.insert<Recordatorio>("recordatorio", {
      miembro_id: m.id,
      tipo: "citacion",
      canal: "whatsapp",
      mensaje,
      estado: "pendiente",
      programado_para: programado,
      enviado_at: null,
    });
    creados++;
  }

  revalidatePath("/recordatorios");

  if (creados === 0) {
    return {
      ok: true,
      mensaje: "Todos los HH∴ activos ya tienen citación pendiente para esta tenida.",
    };
  }
  return {
    ok: true,
    mensaje: `Citación generada para ${creados} HH∴ activo(s) a la tenida ${tipoLabel}.`,
  };
}

/* ──────────────────────── enviarRecordatorio ──────────────────────── */

const enviarSchema = z.object({
  recordatorioId: z.string().min(1, "Recordatorio no válido."),
});

/**
 * Envía un recordatorio por WhatsApp (Meta/Twilio/simulado) y actualiza su
 * estado a "enviado" o "error" según el resultado. Para citaciones (sin
 * miembro_id) usa el teléfono del primer destinatario citado de esa tenida;
 * por eso las citaciones se generan una por hermano (cada una con su teléfono).
 */
export async function enviarRecordatorio(
  recordatorioId: string
): Promise<RecordatorioActionState> {
  if (!(await puedeEscribir("recordatorios"))) {
    return { ok: false, error: "No tiene atribuciones para enviar recordatorios." };
  }

  const parsed = enviarSchema.safeParse({ recordatorioId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const rec = await repo.get<Recordatorio>("recordatorio", parsed.data.recordatorioId);
  if (!rec) return { ok: false, error: "El recordatorio no existe." };
  if (rec.estado === "cancelado") {
    return { ok: false, error: "El recordatorio fue cancelado." };
  }
  if (rec.estado === "enviado") {
    return { ok: false, error: "Este recordatorio ya fue enviado." };
  }

  // Resolver el teléfono destinatario.
  let telefono: string | null = null;
  let nombre = "Hermano";
  if (rec.miembro_id) {
    const m = await repo.get<Miembro>("miembro", rec.miembro_id);
    telefono = m?.telefono ?? null;
    if (m) nombre = nombreCompleto(m);
  }

  if (!telefono) {
    await repo.update<Recordatorio>("recordatorio", rec.id, { estado: "error" });
    revalidatePath("/recordatorios");
    return {
      ok: false,
      error: `No hay número de WhatsApp para ${nombre}. Registre su teléfono en el Cuadro.`,
    };
  }

  const res = await enviarWhatsApp({ telefono, mensaje: rec.mensaje });

  if (res.ok) {
    await repo.update<Recordatorio>("recordatorio", rec.id, {
      estado: "enviado",
      enviado_at: new Date().toISOString(),
    });
    revalidatePath("/recordatorios");
    return {
      ok: true,
      mensaje: res.simulado
        ? `Envío simulado a ${nombre} (sin proveedor configurado).`
        : `Recordatorio enviado a ${nombre} por WhatsApp.`,
    };
  }

  await repo.update<Recordatorio>("recordatorio", rec.id, { estado: "error" });
  revalidatePath("/recordatorios");
  return {
    ok: false,
    error: res.error ?? `No se pudo enviar el recordatorio a ${nombre}.`,
  };
}

/* ──────────────────────── cancelarRecordatorio ──────────────────────── */

/**
 * Cancela (anula) un recordatorio pendiente o en error, sin enviarlo.
 */
export async function cancelarRecordatorio(
  recordatorioId: string
): Promise<RecordatorioActionState> {
  if (!(await puedeEscribir("recordatorios"))) {
    return { ok: false, error: "No tiene atribuciones para cancelar recordatorios." };
  }

  const parsed = enviarSchema.safeParse({ recordatorioId });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const rec = await repo.get<Recordatorio>("recordatorio", parsed.data.recordatorioId);
  if (!rec) return { ok: false, error: "El recordatorio no existe." };
  if (rec.estado === "enviado") {
    return { ok: false, error: "No se puede cancelar un recordatorio ya enviado." };
  }
  if (rec.estado === "cancelado") {
    return { ok: true, mensaje: "El recordatorio ya estaba cancelado." };
  }

  await repo.update<Recordatorio>("recordatorio", rec.id, { estado: "cancelado" });
  revalidatePath("/recordatorios");
  return { ok: true, mensaje: "Recordatorio cancelado." };
}

/* ──────────────────────── exportarHistorialCsv ──────────────────────── */

export interface ExportarCsvState {
  ok: boolean;
  csv?: string;
  error?: string;
}

/**
 * Genera el CSV del historial de recordatorios ENVIADOS para descarga.
 * Resuelve nombres y fechas y delega el armado del CSV a la lógica pura.
 */
export async function exportarHistorialCsv(): Promise<ExportarCsvState> {
  if (!(await puedeEscribir("recordatorios"))) {
    return { ok: false, error: "No tiene atribuciones para exportar el historial." };
  }

  const [recordatorios, miembros] = await Promise.all([
    repo.list<Recordatorio>("recordatorio"),
    repo.list<Miembro>("miembro"),
  ]);

  const porMiembro = new Map(miembros.map((m) => [m.id, m]));
  const enviados = historialEnviados(recordatorios);

  if (!enviados.length) {
    return { ok: false, error: "No hay recordatorios enviados para exportar." };
  }

  const filas: FilaHistorialCsv[] = enviados.map((r) => {
    const m = r.miembro_id ? porMiembro.get(r.miembro_id) : null;
    return {
      destinatario: m ? nombreCompleto(m) : "Citación general",
      tipo: r.tipo,
      estado: r.estado,
      programado: formatFechaHora(r.programado_para),
      enviado: formatFechaHora(r.enviado_at),
      mensaje: r.mensaje,
    };
  });

  return { ok: true, csv: historialCsv(filas) };
}
