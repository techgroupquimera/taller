"use server";

/**
 * Server Actions del módulo Cuadro lógico (registro de HH∴).
 * Todas validan con zod, verifican puedeEscribir("cuadro") y revalidan la ruta.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { CARGOS, type Miembro, type Oficio, type EstadoMiembro } from "@/lib/types";
import { validarCoherenciaGrados, normalizarTelefono } from "./logic";

export type FormState = { ok: boolean; error?: string };

const ESTADOS = [
  "activo",
  "sueno",
  "plancha_quite",
  "irradiado",
  "honorario",
  "fallecido",
] as const;

/** Normaliza un string de formulario: "" → null. */
function txt(v: FormDataEntryValue | null): string | null {
  const s = (v ?? "").toString().trim();
  return s.length ? s : null;
}

/** ISO yyyy-mm-dd o null. */
const fechaOpcional = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha con formato inválido (use AAAA-MM-DD).")
  .nullable()
  .optional()
  .or(z.literal(null));

/** Periodo "AAAA-AAAA" (p.ej. 2025-2026) o null. */
const periodoOpcional = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{4}$/, "El periodo debe tener el formato AAAA-AAAA.")
  .nullable()
  .optional()
  .or(z.literal(null));

const miembroSchema = z
  .object({
    nombres: z
      .string()
      .trim()
      .min(2, "Los nombres son obligatorios.")
      .max(80, "Los nombres son demasiado largos."),
    apellidos: z
      .string()
      .trim()
      .min(2, "Los apellidos son obligatorios.")
      .max(80, "Los apellidos son demasiado largos."),
    grado: z.coerce
      .number()
      .int("El grado debe ser un número entero.")
      .min(1, "Grado inválido.")
      .max(3, "El MVP simbólico solo admite grados 1 a 3."),
    estado: z.enum(ESTADOS, { message: "Estado inválido." }),
    ci: z
      .string()
      .trim()
      .max(20, "C.I. demasiado larga.")
      .nullable()
      .optional(),
    telefono: z
      .string()
      .trim()
      .regex(/^\+?[\d\s-]{7,20}$/, "Teléfono inválido (use solo dígitos, espacios o +).")
      .nullable()
      .optional()
      .or(z.literal(null)),
    email: z
      .string()
      .trim()
      .email("Correo inválido.")
      .nullable()
      .optional()
      .or(z.literal(null)),
    profesion: z.string().trim().max(80, "Profesión demasiado larga.").nullable().optional(),
    direccion: z.string().trim().max(200, "Dirección demasiado larga.").nullable().optional(),
    fecha_nacimiento: fechaOpcional,
    fecha_iniciacion: fechaOpcional,
    fecha_companero: fechaOpcional,
    fecha_maestro: fechaOpcional,
    matricula: z.string().trim().max(30, "Matrícula demasiado larga.").nullable().optional(),
    notas: z.string().trim().max(2000, "Las notas son demasiado extensas.").nullable().optional(),
    cargo: z.string().trim().nullable().optional(),
    periodo: periodoOpcional,
  })
  .superRefine((d, ctx) => {
    // Coherencia: el grado declarado exige sus fechas previas y orden cronológico.
    const v = validarCoherenciaGrados({
      grado: d.grado,
      fecha_iniciacion: d.fecha_iniciacion ?? null,
      fecha_companero: d.fecha_companero ?? null,
      fecha_maestro: d.fecha_maestro ?? null,
    });
    if (!v.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: v.error ?? "Fechas incoherentes." });
    }
    // Oficio sin periodo, o periodo sin oficio: ambos o ninguno.
    if (d.cargo && (CARGOS as readonly string[]).includes(d.cargo) && !d.periodo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Indique el periodo del oficio asignado.",
        path: ["periodo"],
      });
    }
  });

function leerMiembro(formData: FormData) {
  return {
    nombres: (formData.get("nombres") ?? "").toString(),
    apellidos: (formData.get("apellidos") ?? "").toString(),
    grado: (formData.get("grado") ?? "1").toString(),
    estado: (formData.get("estado") ?? "activo").toString(),
    ci: txt(formData.get("ci")),
    telefono: txt(formData.get("telefono")),
    email: txt(formData.get("email")),
    profesion: txt(formData.get("profesion")),
    direccion: txt(formData.get("direccion")),
    fecha_nacimiento: txt(formData.get("fecha_nacimiento")),
    fecha_iniciacion: txt(formData.get("fecha_iniciacion")),
    fecha_companero: txt(formData.get("fecha_companero")),
    fecha_maestro: txt(formData.get("fecha_maestro")),
    matricula: txt(formData.get("matricula")),
    notas: txt(formData.get("notas")),
    cargo: txt(formData.get("cargo")),
    periodo: txt(formData.get("periodo")),
  };
}

/** Sincroniza el oficio activo de un hermano según cargo/periodo del formulario. */
async function sincronizarOficio(
  miembroId: string,
  cargo: string | null,
  periodo: string | null,
) {
  const oficios = await repo.list<Oficio>("oficio", { miembro_id: miembroId });
  const activos = oficios.filter((o) => o.activo);

  // Sin cargo: dar de baja los oficios activos.
  if (!cargo || !(CARGOS as readonly string[]).includes(cargo)) {
    for (const o of activos) await repo.update("oficio", o.id, { activo: false });
    return;
  }

  const per = periodo ?? "2025-2026";
  const yaTiene = activos.find((o) => o.cargo === cargo && o.periodo === per);

  // Baja de los demás oficios activos (un hermano sostiene un mallete a la vez).
  for (const o of activos) {
    if (o.id !== yaTiene?.id) await repo.update("oficio", o.id, { activo: false });
  }
  if (yaTiene) return;

  await repo.insert<Oficio>("oficio", {
    miembro_id: miembroId,
    cargo,
    periodo: per,
    desde: new Date().toISOString().slice(0, 10),
    hasta: null,
    activo: true,
  });
}

/** Alta de un nuevo hermano en el cuadro. */
export async function crearMiembro(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("cuadro"))) {
    return { ok: false, error: "No tiene atribuciones para registrar HH∴." };
  }

  const parsed = miembroSchema.safeParse(leerMiembro(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const d = parsed.data;

  const creado = await repo.insert<Miembro>("miembro", {
    nombres: d.nombres,
    apellidos: d.apellidos,
    ci: d.ci ?? null,
    fecha_nacimiento: d.fecha_nacimiento ?? null,
    email: d.email ?? null,
    telefono: normalizarTelefono(d.telefono),
    direccion: d.direccion ?? null,
    profesion: d.profesion ?? null,
    foto_url: null,
    grado: d.grado,
    estado: d.estado,
    fecha_iniciacion: d.fecha_iniciacion ?? null,
    fecha_companero: d.fecha_companero ?? null,
    fecha_maestro: d.fecha_maestro ?? null,
    matricula: d.matricula ?? null,
    notas: d.notas ?? null,
  });

  await sincronizarOficio(creado.id, d.cargo ?? null, d.periodo ?? null);

  revalidatePath("/cuadro");
  revalidatePath(`/cuadro/${creado.id}`);
  redirect(`/cuadro/${creado.id}`);
}

/** Edición de los datos de un hermano. */
export async function actualizarMiembro(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await puedeEscribir("cuadro"))) {
    return { ok: false, error: "No tiene atribuciones para editar el cuadro." };
  }

  const existente = await repo.get<Miembro>("miembro", id);
  if (!existente) return { ok: false, error: "El hermano no existe en el cuadro." };

  const parsed = miembroSchema.safeParse(leerMiembro(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const d = parsed.data;

  await repo.update<Miembro>("miembro", id, {
    nombres: d.nombres,
    apellidos: d.apellidos,
    ci: d.ci ?? null,
    fecha_nacimiento: d.fecha_nacimiento ?? null,
    email: d.email ?? null,
    telefono: normalizarTelefono(d.telefono),
    direccion: d.direccion ?? null,
    profesion: d.profesion ?? null,
    grado: d.grado,
    estado: d.estado,
    fecha_iniciacion: d.fecha_iniciacion ?? null,
    fecha_companero: d.fecha_companero ?? null,
    fecha_maestro: d.fecha_maestro ?? null,
    matricula: d.matricula ?? null,
    notas: d.notas ?? null,
  });

  await sincronizarOficio(id, d.cargo ?? null, d.periodo ?? null);

  revalidatePath("/cuadro");
  revalidatePath(`/cuadro/${id}`);
  redirect(`/cuadro/${id}`);
}

const aumentoSchema = z.object({ id: z.string().min(1) });

/**
 * Aumenta el grado del hermano (1→2→3) y registra la fecha del aumento de salario.
 * Aprendiz → Compañero fija fecha_companero; Compañero → Maestro fija fecha_maestro.
 */
export async function aumentarGrado(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("cuadro"))) {
    return { ok: false, error: "No tiene atribuciones para conferir aumentos de salario." };
  }

  const parsed = aumentoSchema.safeParse({ id: (formData.get("id") ?? "").toString() });
  if (!parsed.success) return { ok: false, error: "Hermano inválido." };

  const m = await repo.get<Miembro>("miembro", parsed.data.id);
  if (!m) return { ok: false, error: "El hermano no existe." };
  if (m.grado >= 3) return { ok: false, error: "El hermano ya ostenta el grado de Maestro." };

  const hoy = new Date().toISOString().slice(0, 10);
  const nuevoGrado = m.grado + 1;
  const patch: Partial<Miembro> = { grado: nuevoGrado };
  if (nuevoGrado === 2 && !m.fecha_companero) patch.fecha_companero = hoy;
  if (nuevoGrado === 3 && !m.fecha_maestro) patch.fecha_maestro = hoy;

  await repo.update<Miembro>("miembro", m.id, patch);

  revalidatePath("/cuadro");
  revalidatePath(`/cuadro/${m.id}`);
  return { ok: true };
}

const estadoSchema = z.object({
  id: z.string().min(1),
  estado: z.enum(ESTADOS),
});

/** Cambia el estado del hermano en el cuadro (activo, en sueños, etc.). */
export async function cambiarEstado(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await puedeEscribir("cuadro"))) {
    return { ok: false, error: "No tiene atribuciones para cambiar el estado de un hermano." };
  }

  const parsed = estadoSchema.safeParse({
    id: (formData.get("id") ?? "").toString(),
    estado: (formData.get("estado") ?? "").toString(),
  });
  if (!parsed.success) return { ok: false, error: "Estado inválido." };

  const m = await repo.get<Miembro>("miembro", parsed.data.id);
  if (!m) return { ok: false, error: "El hermano no existe." };

  const nuevoEstado = parsed.data.estado as EstadoMiembro;
  await repo.update<Miembro>("miembro", m.id, { estado: nuevoEstado });

  // Al pasar a no-activo, se dan de baja los oficios vigentes.
  if (nuevoEstado !== "activo") {
    const oficios = await repo.list<Oficio>("oficio", { miembro_id: m.id });
    for (const o of oficios.filter((x) => x.activo)) {
      await repo.update("oficio", o.id, { activo: false });
    }
  }

  revalidatePath("/cuadro");
  revalidatePath(`/cuadro/${m.id}`);
  return { ok: true };
}
