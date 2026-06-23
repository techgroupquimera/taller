/**
 * Envío de mensajes WhatsApp — capa única para todo el sistema.
 *
 * Soporta dos proveedores vía fetch (sin SDK adicional):
 *   1. Meta WhatsApp Cloud API  → WHATSAPP_TOKEN + WHATSAPP_PHONE_ID
 *   2. Twilio (fallback)        → TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_WHATSAPP_FROM
 *
 * En MODO DEMO o sin credenciales, SIMULA el envío con éxito y lo registra,
 * de modo que el módulo de Recordatorios es clickeable de extremo a extremo
 * sin backend de mensajería. "Stub vivo al pegar las keys."
 *
 * Uso (desde Server Actions):
 *   const r = await enviarWhatsApp({ telefono: "+59170011005", mensaje: "..." });
 *   if (r.ok) { ... }
 */
import "server-only";

export interface EnviarWhatsAppParams {
  /** Teléfono del destinatario en formato internacional (p.ej. "+59170011005"). */
  telefono: string;
  /** Texto del mensaje (plano). */
  mensaje: string;
}

export type ProveedorWhatsApp = "meta" | "twilio" | "demo";

export interface EnviarWhatsAppResult {
  ok: boolean;
  /** Proveedor que atendió (o intentó atender) el envío. */
  proveedor: ProveedorWhatsApp;
  /** Identificador del mensaje devuelto por el proveedor, si aplica. */
  id?: string | null;
  /** Mensaje de error legible cuando ok === false. */
  error?: string;
  /** true cuando el envío fue simulado (sin proveedor configurado). */
  simulado: boolean;
}

/* ─────────────────────────── Configuración ─────────────────────────── */

const META_TOKEN = process.env.WHATSAPP_TOKEN ?? "";
const META_PHONE_ID = process.env.WHATSAPP_PHONE_ID ?? "";
const META_API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";

const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID ?? "";
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN ?? "";
const TWILIO_FROM = process.env.TWILIO_WHATSAPP_FROM ?? ""; // p.ej. "whatsapp:+14155238886"

/** ¿Hay credenciales de Meta Cloud API completas? */
function metaConfigurado(): boolean {
  return Boolean(META_TOKEN && META_PHONE_ID);
}

/** ¿Hay credenciales de Twilio completas? */
function twilioConfigurado(): boolean {
  return Boolean(TWILIO_SID && TWILIO_AUTH && TWILIO_FROM);
}

/** Proveedor que se usaría con la configuración actual del entorno. */
export function proveedorActivo(): ProveedorWhatsApp {
  if (metaConfigurado()) return "meta";
  if (twilioConfigurado()) return "twilio";
  return "demo";
}

/** Etiqueta legible del proveedor para la UI. */
export function proveedorLabel(p: ProveedorWhatsApp): string {
  switch (p) {
    case "meta":
      return "Meta WhatsApp Cloud API";
    case "twilio":
      return "Twilio WhatsApp";
    case "demo":
      return "Simulación (sin proveedor configurado)";
  }
}

/* ─────────────────────────── Normalización ─────────────────────────── */

/**
 * Normaliza un teléfono a solo dígitos con prefijo internacional.
 * "+591 700 11005" → "59170011005". Si no trae prefijo y son 8 dígitos
 * (celular boliviano), asume Bolivia (591).
 */
export function normalizarTelefono(telefono: string): string {
  let t = telefono.replace(/[^\d+]/g, "");
  if (t.startsWith("+")) t = t.slice(1);
  t = t.replace(/\D/g, "");
  if (t.length === 8) t = `591${t}`; // celular boliviano sin prefijo
  return t;
}

/* ─────────────────────────── Proveedores ─────────────────────────── */

async function enviarMeta(
  destino: string,
  mensaje: string
): Promise<EnviarWhatsAppResult> {
  const url = `https://graph.facebook.com/${META_API_VERSION}/${META_PHONE_ID}/messages`;
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${META_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: destino,
        type: "text",
        text: { preview_url: false, body: mensaje },
      }),
      cache: "no-store",
    });

    const data = (await resp.json().catch(() => null)) as
      | { messages?: { id?: string }[]; error?: { message?: string } }
      | null;

    if (!resp.ok) {
      const motivo =
        data?.error?.message ?? `Meta respondió ${resp.status} ${resp.statusText}`;
      return { ok: false, proveedor: "meta", error: motivo, simulado: false };
    }

    return {
      ok: true,
      proveedor: "meta",
      id: data?.messages?.[0]?.id ?? null,
      simulado: false,
    };
  } catch (e) {
    return {
      ok: false,
      proveedor: "meta",
      error: e instanceof Error ? e.message : "Error de red al contactar Meta.",
      simulado: false,
    };
  }
}

async function enviarTwilio(
  destino: string,
  mensaje: string
): Promise<EnviarWhatsAppResult> {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`;
  const auth = Buffer.from(`${TWILIO_SID}:${TWILIO_AUTH}`).toString("base64");
  const body = new URLSearchParams({
    From: TWILIO_FROM,
    To: `whatsapp:+${destino}`,
    Body: mensaje,
  });

  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
    });

    const data = (await resp.json().catch(() => null)) as
      | { sid?: string; message?: string }
      | null;

    if (!resp.ok) {
      const motivo =
        data?.message ?? `Twilio respondió ${resp.status} ${resp.statusText}`;
      return { ok: false, proveedor: "twilio", error: motivo, simulado: false };
    }

    return {
      ok: true,
      proveedor: "twilio",
      id: data?.sid ?? null,
      simulado: false,
    };
  } catch (e) {
    return {
      ok: false,
      proveedor: "twilio",
      error: e instanceof Error ? e.message : "Error de red al contactar Twilio.",
      simulado: false,
    };
  }
}

function enviarSimulado(
  destino: string,
  mensaje: string
): EnviarWhatsAppResult {
  // Registro discreto para trazabilidad en demo (no es relleno: confirma el flujo).
  console.info(
    `[whatsapp:demo] → +${destino}: ${mensaje.slice(0, 80)}${
      mensaje.length > 80 ? "…" : ""
    }`
  );
  return {
    ok: true,
    proveedor: "demo",
    id: `demo_${Date.now().toString(36)}`,
    simulado: true,
  };
}

/* ─────────────────────────── API pública ─────────────────────────── */

/**
 * Envía un mensaje de WhatsApp por el proveedor configurado.
 * Si no hay credenciales (modo demo), simula un envío exitoso y lo registra.
 */
export async function enviarWhatsApp({
  telefono,
  mensaje,
}: EnviarWhatsAppParams): Promise<EnviarWhatsAppResult> {
  const texto = (mensaje ?? "").trim();
  if (!texto) {
    return {
      ok: false,
      proveedor: proveedorActivo(),
      error: "El mensaje está vacío.",
      simulado: false,
    };
  }

  const destino = normalizarTelefono(telefono ?? "");
  if (destino.length < 8) {
    return {
      ok: false,
      proveedor: proveedorActivo(),
      error: "El destinatario no tiene un número de WhatsApp válido.",
      simulado: false,
    };
  }

  if (metaConfigurado()) return enviarMeta(destino, texto);
  if (twilioConfigurado()) return enviarTwilio(destino, texto);
  return enviarSimulado(destino, texto);
}
