"use client";

/**
 * Formulario de contacto público (cliente). Usa useActionState con la Server
 * Action enviarContacto. Inputs con estilo oscuro propio del portal templo.
 */
import { useActionState } from "react";
import { Send, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { enviarContacto, type ContactoFormState } from "./actions";

const inputClase =
  "w-full rounded-[var(--radius)] border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30";

const initial: ContactoFormState = { ok: false };

function FieldError({ errores }: { errores?: string[] }) {
  if (!errores?.length) return null;
  return <p className="mt-1 text-xs text-red-300">{errores[0]}</p>;
}

export function ContactoForm() {
  const [state, formAction, pending] = useActionState(enviarContacto, initial);

  if (state.ok) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[var(--radius)] border border-success/40 bg-success/10 p-8 text-center">
        <CheckCircle2 className="size-10 text-[var(--gold-soft)]" />
        <h3 className="font-serif text-xl font-semibold text-white">
          Mensaje recibido
        </h3>
        <p className="max-w-md text-sm leading-relaxed text-white/75">
          {state.mensaje}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? (
        <div className="flex items-start gap-2 rounded-[var(--radius)] border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      {/* Honeypot anti-spam (oculto) */}
      <div className="hidden" aria-hidden>
        <label>
          No rellenar
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="nombre"
            className="mb-1 block text-sm font-medium text-white/80"
          >
            Nombre completo
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            placeholder="Su nombre y apellidos"
            className={inputClase}
          />
          <FieldError errores={state.errores?.nombre} />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-sm font-medium text-white/80"
          >
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="su.correo@ejemplo.com"
            className={inputClase}
          />
          <FieldError errores={state.errores?.email} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="telefono"
            className="mb-1 block text-sm font-medium text-white/80"
          >
            Teléfono / WhatsApp{" "}
            <span className="text-white/40">(opcional)</span>
          </label>
          <input
            id="telefono"
            name="telefono"
            type="tel"
            placeholder="+591 7XX XX XXX"
            className={inputClase}
          />
          <FieldError errores={state.errores?.telefono} />
        </div>

        <div>
          <label
            htmlFor="asunto"
            className="mb-1 block text-sm font-medium text-white/80"
          >
            Asunto <span className="text-white/40">(opcional)</span>
          </label>
          <input
            id="asunto"
            name="asunto"
            type="text"
            placeholder="Motivo de su consulta"
            className={inputClase}
          />
          <FieldError errores={state.errores?.asunto} />
        </div>
      </div>

      <div>
        <label
          htmlFor="mensaje"
          className="mb-1 block text-sm font-medium text-white/80"
        >
          Mensaje
        </label>
        <textarea
          id="mensaje"
          name="mensaje"
          required
          rows={6}
          placeholder="Cuéntenos en qué podemos servirle…"
          className={`${inputClase} min-h-32 resize-y`}
        />
        <FieldError errores={state.errores?.mensaje} />
      </div>

      <p className="text-xs text-white/45">
        Sus datos serán tratados con absoluta reserva y empleados únicamente para
        responder su consulta.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-[var(--radius)] bg-gold px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Enviando…
          </>
        ) : (
          <>
            <Send className="size-4" />
            Enviar mensaje
          </>
        )}
      </button>
    </form>
  );
}
