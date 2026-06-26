/**
 * Acceso de los HH∴ al panel interno del Taller.
 *
 * En MODO DEMO (sin Supabase) no hay login: un botón conduce al panel.
 * Con Supabase configurado se muestra el formulario de email + palabra de paso,
 * que llama la Server Action `iniciarSesion`.
 *
 * Server Component async: decide la cara a mostrar según DEMO_MODE y redirige
 * al panel si ya hay sesión real abierta.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { DEMO_MODE } from "@/lib/config";
import { getProfile } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string; error?: string }>;
}) {
  const { proximo, error } = await searchParams;

  // Si ya hay sesión abierta, no tiene sentido el login: al panel.
  const profile = await getProfile();
  if (profile) redirect(destinoSeguro(proximo));

  return (
    <main className="bg-templo relative flex min-h-screen items-center justify-center overflow-hidden p-6 text-white">
      {/* Trama discreta de fondo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, var(--gold) 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl border border-gold/40 bg-white/[0.03] text-3xl text-gold shadow-[0_0_60px_-12px_var(--gold)]">
            ⟁
          </div>
          <p className="mb-2 text-[0.7rem] uppercase tracking-[0.35em] text-gold/80">
            Oriente de Santa Cruz de la Sierra
          </p>
          <h1 className="font-display text-3xl font-bold text-white">
            Acceso de los Hermanos
          </h1>
          <p className="mt-2 text-sm text-white/55">
            {DEMO_MODE
              ? "Modo demostración — ingrese sin palabra de paso."
              : "Reservado a los HH∴ del Supremo Consejo Masónico de Santa Cruz."}
          </p>
        </div>

        <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.04] p-7 shadow-xl backdrop-blur-sm">
          {DEMO_MODE ? (
            <div className="text-center">
              <p className="mb-6 text-sm leading-relaxed text-white/65">
                No hay backend configurado: el Taller corre con datos de
                ejemplo. Ingrese para recorrer el panel con la dignidad de un
                Venerable Maestro.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-gold px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-gold-soft"
              >
                Entrar al panel
                <ArrowRight className="size-4" />
              </Link>
              <p className="mt-5 flex items-center justify-center gap-1.5 text-[0.7rem] text-white/40">
                <ShieldCheck className="size-3.5 text-gold/70" />
                Al pegar las claves de Supabase se activa el ingreso real.
              </p>
            </div>
          ) : (
            <LoginForm proximo={destinoSeguro(proximo)} errorInicial={errorMensaje(error)} />
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-white/40">
          <KeyRound className="size-3.5" />
          <Link
            href="/"
            className="underline-offset-4 transition-colors hover:text-gold hover:underline"
          >
            Volver a la cara pública del Consejo
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Evita open-redirects: sólo admite rutas internas que comiencen con "/". */
function destinoSeguro(proximo?: string): string {
  if (proximo && proximo.startsWith("/") && !proximo.startsWith("//")) {
    return proximo;
  }
  return "/dashboard";
}

/** Traduce el código de error del callback a un mensaje sobrio. */
function errorMensaje(error?: string): string | undefined {
  if (!error) return undefined;
  if (error === "callback")
    return "No se pudo validar el enlace de acceso. Vuelva a intentarlo.";
  return "No se pudo iniciar la sesión. Vuelva a intentarlo.";
}
