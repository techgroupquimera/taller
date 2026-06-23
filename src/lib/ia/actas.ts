/**
 * IA — Generación asistida de actas (planchas de trazado).
 *
 * `generarBorradorActa` produce el texto de un acta de tenida en estilo
 * masónico sobrio. Si existe `OPENAI_API_KEY` en el entorno, usa la API REST
 * de OpenAI (Whisper para transcribir audio si se entrega `audioUrl`, y
 * `gpt-4o-mini` para redactar el acta). Sin clave, devuelve un borrador de
 * ejemplo plausible claramente marcado como STUB para que el módulo funcione
 * en MODO DEMO sin dependencias externas.
 *
 * No usa ningún SDK nuevo: solo `fetch` nativo. Maneja errores con try/catch
 * y SIEMPRE devuelve un borrador utilizable (degrada con elegancia).
 */
import "server-only";
import type { Tenida } from "@/lib/types";
import { TIPO_TENIDA_LABEL, GRADO_LABEL } from "@/lib/types";

export interface GenerarBorradorInput {
  /** URL de un audio de la tenida a transcribir con Whisper (opcional). */
  audioUrl?: string | null;
  /** Transcripción/notas ya disponibles del Secretario (opcional). */
  transcripcion?: string | null;
  /** Tenida a la que pertenece el acta. */
  tenida: Tenida;
}

export interface GenerarBorradorResultado {
  /** Texto del acta redactada. */
  contenido: string;
  /** Transcripción usada (la entregada o la obtenida por Whisper). */
  transcripcion: string | null;
  /** Origen del borrador: "ia" (OpenAI) o "stub" (ejemplo local). */
  origen: "ia" | "stub";
  /** Aviso para mostrar al usuario (errores degradados / modo stub). */
  aviso: string | null;
}

const OPENAI_BASE = "https://api.openai.com/v1";

/** Fecha legible para el encabezado del acta. */
function fechaLarga(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function horaTenida(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "20:00";
  return d.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Transcribe un audio con la API de Whisper de OpenAI.
 * Devuelve null si falla (el llamador degrada al texto disponible).
 */
async function transcribirAudio(audioUrl: string, apiKey: string): Promise<string | null> {
  try {
    const audioRes = await fetch(audioUrl);
    if (!audioRes.ok) return null;
    const blob = await audioRes.blob();

    const form = new FormData();
    form.append("file", blob, "tenida.audio");
    form.append("model", "whisper-1");
    form.append("language", "es");

    const res = await fetch(`${OPENAI_BASE}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return data.text?.trim() || null;
  } catch {
    return null;
  }
}

/** Prompt de sistema con el estilo masónico y las reglas de redacción. */
function promptSistema(): string {
  return [
    "Eres el Q∴H∴ Secretario de una Respetable Logia simbólica del Rito Escocés Antiguo y Aceptado",
    "(grados 1° a 3°) en el Oriente de Santa Cruz de la Sierra, Bolivia. Tu oficio es redactar el",
    "acta (plancha de trazado) de una tenida con la mayor dignidad, sobriedad y precisión, en",
    "español formal de Bolivia. El acta es un documento oficial que será leído y aprobado por el Taller.",
    "",
    "ESTILO Y REGISTRO:",
    "- Tono solemne, impersonal y ceremonioso, en tercera persona y tiempo pasado.",
    "- Sin coloquialismos, sin adjetivación efusiva, sin juicios de valor personales del redactor.",
    "- Prosa continua de acta formal: SIN viñetas, SIN markdown, SIN títulos en negrita.",
    "",
    "FÓRMULAS MASÓNICAS (úsalas con naturalidad y corrección):",
    "- 'V∴M∴' (Venerable Maestro), 'QQ∴HH∴' (Queridos Hermanos), 'Q∴H∴' (Querido Hermano),",
    "  'Or∴' (Oriente), 'Resp∴ Log∴' (Respetable Logia), 'Hosp∴' (Hospitalario), 'Orad∴' (Orador),",
    "  'Pr∴Vig∴' y 'Seg∴Vig∴' (Vigilantes), 'plancha de trazado', 'columnas', 'saco de proposiciones',",
    "  'Tronco de Beneficencia' o 'Tronco de la Viuda', 'cadena de unión',",
    "  'a la gloria del Gran Arquitecto del Universo', 'en la debida forma', y al cierre 'T∴A∴F∴' (Triple Abrazo Fraternal).",
    "",
    "ESTRUCTURA OBLIGATORIA (en este orden, como párrafos encadenados):",
    "1. Encabezado de apertura: Oriente, fecha y hora, tipo y grado de la tenida, apertura por el V∴M∴",
    "   a la gloria del G∴A∴D∴U∴ y constatación del quórum reglamentario.",
    "2. Lectura y aprobación (o con observaciones) del acta de la tenida anterior.",
    "3. Desarrollo del orden del día: planchas leídas, instrucción, intervenciones de los QQ∴HH∴ y acuerdos.",
    "4. Tronco de Beneficencia, si corresponde, con el monto recolectado.",
    "5. Cierre de los trabajos por el V∴M∴ con la hora, circulación del saco de proposiciones y levantamiento del acta.",
    "",
    "REGLAS DURAS:",
    "- NO inventes nombres propios, montos ni hechos que no estén en los datos o notas provistos.",
    "  Si un dato falta, redacta de forma genérica pero verosímil sin fabricar identidades concretas.",
    "- Montos siempre en bolivianos con el formato 'Bs 320'.",
    "- Fechas y horas en formato boliviano, coherentes con los datos entregados.",
    "- Extensión: entre 5 y 9 párrafos. Cada párrafo trata un momento del rito.",
  ].join("\n");
}

/** Prompt de usuario con el contexto concreto de la tenida. */
function promptUsuario(input: GenerarBorradorInput): string {
  const { tenida, transcripcion } = input;
  const tipo = TIPO_TENIDA_LABEL[tenida.tipo] ?? tenida.tipo;
  const grado = GRADO_LABEL[tenida.grado] ?? `${tenida.grado}°`;
  const partes: string[] = [
    `Redacta el acta oficial (plancha de trazado) de la siguiente tenida de la`,
    `Resp∴ Log∴ "Luz del Oriente" N° 7, Or∴ de Santa Cruz de la Sierra:`,
    "",
    `- Tipo de tenida: ${tipo}`,
    `- Grado de trabajo: ${grado} (${tenida.grado}°)`,
    `- Fecha: ${fechaLarga(tenida.fecha)}`,
    `- Hora de apertura: ${horaTenida(tenida.fecha)}`,
    `- Lugar: ${tenida.lugar ?? "Templo de la Resp∴ Log∴"}`,
    `- Orden del día: ${tenida.orden_del_dia ?? "No se registró un orden del día detallado."}`,
  ];
  if (transcripcion && transcripcion.trim()) {
    partes.push(
      "",
      "Notas / transcripción de lo efectivamente ocurrido en la tenida (úsalas como fuente",
      "principal; refleja con fidelidad lo que dicen, sin contradecirlas ni añadir hechos):",
      transcripcion.trim()
    );
  } else {
    partes.push(
      "",
      "No se dispone de transcripción ni notas: redacta un acta verosímil y sobria a partir del",
      "orden del día y de las fórmulas rituales habituales, sin inventar nombres ni montos concretos."
    );
  }
  partes.push(
    "",
    "Entrega ÚNICAMENTE el cuerpo del acta en prosa continua, sin encabezados de sección ni markdown."
  );
  return partes.join("\n");
}

/** Llama a gpt-4o-mini vía REST para redactar el acta. */
async function redactarConOpenAI(
  input: GenerarBorradorInput,
  apiKey: string
): Promise<string | null> {
  try {
    const res = await fetch(`${OPENAI_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.5,
        max_tokens: 1400,
        messages: [
          { role: "system", content: promptSistema() },
          { role: "user", content: promptUsuario(input) },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Borrador de ejemplo (STUB) usado cuando no hay OPENAI_API_KEY o falla la IA.
 * Construido con los datos reales de la tenida para que se vea vivo.
 */
function borradorStub(input: GenerarBorradorInput): string {
  const { tenida, transcripcion } = input;
  const tipo = (TIPO_TENIDA_LABEL[tenida.tipo] ?? tenida.tipo).toLowerCase();
  const grado = (GRADO_LABEL[tenida.grado] ?? `${tenida.grado}°`).toLowerCase();
  const lugar = tenida.lugar ?? "Templo de la Resp∴ Log∴";
  const hora = horaTenida(tenida.fecha);

  const cuerpoOrden = tenida.orden_del_dia
    ? `Conforme al orden del día —${tenida.orden_del_dia}—, se desarrollaron los trabajos con la solemnidad acostumbrada. ` +
      `Los QQ∴HH∴ intervinieron en el marco de la mayor armonía, enriqueciendo la labor del Taller con sus luces.`
    : `Se desarrolló el orden del día previsto, con intervenciones de los QQ∴HH∴ en el marco de la mayor armonía.`;

  const cuerpoNotas =
    transcripcion && transcripcion.trim()
      ? `\n\nDe lo registrado por el Secretario se destaca: ${transcripcion.trim()}`
      : "";

  return (
    `— BORRADOR GENERADO AUTOMÁTICAMENTE (EJEMPLO) —\n` +
    `Revisar, corregir y completar con los hechos reales antes de someterlo a aprobación de la Resp∴ Log∴.\n\n` +
    `En el Or∴ de Santa Cruz de la Sierra, siendo las ${hora} horas del ${fechaLarga(
      tenida.fecha
    )}, el V∴M∴ ordenó cubrir el Templo y, comprobado el número reglamentario de QQ∴HH∴ y la presencia ` +
    `de las Luces y Dignidades, declaró abiertos los trabajos de esta tenida ${tipo} en el grado de ${grado}, ` +
    `a la gloria del Gran Arquitecto del Universo.\n\n` +
    `El Q∴H∴ Secretario dio lectura al acta de la tenida anterior, la cual fue aprobada por unanimidad sin observaciones.\n\n` +
    `${cuerpoOrden}${cuerpoNotas}\n\n` +
    `El Q∴H∴ Hosp∴ hizo circular el Tronco de Beneficencia en favor de la Viuda y el huérfano, recolectándose ` +
    `la suma destinada a las obras de caridad del Taller.\n\n` +
    `Circulado el saco de proposiciones sin novedad y no habiendo más asuntos que tratar, el V∴M∴ cerró los ` +
    `trabajos en la debida forma, invitando a los QQ∴HH∴ a perseverar en la senda de la Virtud. Se levantó la ` +
    `presente acta en el lugar de costumbre, ${lugar}. T∴A∴F∴`
  );
}

/**
 * Genera el borrador de un acta. Nunca lanza: ante cualquier error o ausencia
 * de clave, devuelve el stub con un aviso explicativo.
 */
export async function generarBorradorActa(
  input: GenerarBorradorInput
): Promise<GenerarBorradorResultado> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  // Sin clave → borrador de ejemplo (modo demo).
  if (!apiKey) {
    return {
      contenido: borradorStub(input),
      transcripcion: input.transcripcion?.trim() || null,
      origen: "stub",
      aviso:
        "Sin OPENAI_API_KEY configurada: se generó un borrador de ejemplo. Configure la clave para redacción con IA real.",
    };
  }

  try {
    let transcripcion = input.transcripcion?.trim() || null;
    let avisoTranscripcion: string | null = null;

    // 1) Transcribir audio si se entregó y no hay transcripción previa.
    if (input.audioUrl && !transcripcion) {
      const texto = await transcribirAudio(input.audioUrl, apiKey);
      if (texto) {
        transcripcion = texto;
      } else {
        avisoTranscripcion = "No se pudo transcribir el audio; se redactó a partir del orden del día.";
      }
    }

    // 2) Redactar el acta con gpt-4o-mini.
    const contenido = await redactarConOpenAI({ ...input, transcripcion }, apiKey);

    if (!contenido) {
      return {
        contenido: borradorStub({ ...input, transcripcion }),
        transcripcion,
        origen: "stub",
        aviso:
          "La IA no devolvió texto (cuota o error de la API); se generó un borrador de ejemplo. Revíselo con cuidado.",
      };
    }

    return {
      contenido,
      transcripcion,
      origen: "ia",
      aviso: avisoTranscripcion,
    };
  } catch {
    // Cualquier fallo inesperado → degradar al stub sin romper la UI.
    return {
      contenido: borradorStub(input),
      transcripcion: input.transcripcion?.trim() || null,
      origen: "stub",
      aviso: "Ocurrió un error al consultar la IA; se generó un borrador de ejemplo.",
    };
  }
}
