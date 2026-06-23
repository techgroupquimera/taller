"use client";

/**
 * Formulario de ingreso (email + palabra de paso) para el modo Supabase real.
 * Llama la Server Action `iniciarSesion` vía useActionState; en éxito la propia
 * acción redirige al panel, por lo que aquí sólo gestionamos errores y el
 * estado "ingresando…".
 */
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LogIn, Loader2, TriangleAlert } from "lucide-react";
import { iniciarSesion, type LoginState } from "./actions";

const estadoInicial: LoginState = { ok: false };

export function LoginForm({
  proximo,
  errorInicial,
}: {
  proximo: string;
  errorInicial?: string;
}) {
  const [state, formAction] = useActionState(iniciarSesion, estadoInicial);
  const error = state.error ?? errorInicial;

  return (
    <form action={formAction} className="text-left">
      <input type="hidden" name="proximo" value={proximo} />

      <div className="mb-4">
        <label
          htmlFor="email"
          className="mb-1 block text-sm font-medium text-white/80"
        >
          Correo del Hermano
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="hermano@correo.com"
          className="w-full rounded-[var(--radius)] border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-white/35 focus-visible:border-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/30"
        />
        {state.errores?.email?.length ? (
          <p className="mt-1 text-xs text-danger">{state.errores.email[0]}</p>
        ) : null}
      </div>

      <div className="mb-5">
        <label
          htmlFor="password"
          className="mb-1 block text-sm font-medium text-white/80"
        >
          Palabra de paso
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="w-full rounded-[var(--radius)] border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-white/35 focus-visible:border-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/30"
        />
        {state.errores?.password?.length ? (
          <p className="mt-1 text-xs text-danger">{state.errores.password[0]}</p>
        ) : null}
      </div>

      {error ? (
        <div className="mb-4 flex items-start gap-2 rounded-[var(--radius)] border border-danger/40 bg-danger/15 px-3 py-2 text-xs text-white">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-danger" />
          <span>{error}</span>
        </div>
      ) : null}

      <BotonIngresar />

      <p className="mt-4 text-center text-[0.7rem] leading-relaxed text-white/40">
        El acceso queda registrado. Trabaje con discreción y a la mayor gloria
        del G∴A∴D∴U∴
      </p>
    </form>
  );
}

function BotonIngresar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-gold px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          Ingresando…
        </>
      ) : (
        <>
          <LogIn className="size-4" />
          Ingresar al panel
        </>
      )}
    </button>
  );
}
