/**
 * Layout del portal público (grupo de rutas (public)): /nosotros, /noticias,
 * /noticias/[slug], /contacto. Cabecera con navegación pública y pie de página.
 *
 * Server Component async: lee la logia del repo para encabezado y pie. La
 * portada (/) tiene su propio diseño a pantalla completa y no usa este layout.
 */
import Link from "next/link";
import { repo } from "@/lib/data/repo";
import { LOGIA_ID } from "@/lib/data/seed";
import type { Logia } from "@/lib/types";
import { PublicNav } from "./_nav";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const logia = await repo.get<Logia>("logia", LOGIA_ID);
  const nombre = logia?.nombre ?? "Supremo Consejo Masónico de Santa Cruz";
  const numero = logia?.numero ?? null;
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";
  const lema = logia?.lema ?? "Ordo Ab Chao";
  const potencia = logia?.potencia ?? null;
  const anio = new Date().getFullYear();

  return (
    <div className="bg-templo flex min-h-screen flex-col text-white">
      {/* ───────────────────────────── Header ───────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--midnight)]/90 backdrop-blur">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg border border-gold/40 text-xl text-gold">
              ⟁
            </span>
            <span className="leading-tight">
              <span className="block font-display text-base font-semibold text-white">
                {nombre}
                {numero ? ` N° ${numero}` : ""}
              </span>
              <span className="block text-[0.7rem] uppercase tracking-[0.2em] text-gold/70">
                Oriente de {oriente}
              </span>
            </span>
          </Link>
          <PublicNav />
        </div>
      </header>

      {/* ───────────────────────────── Contenido ───────────────────────────── */}
      <main className="flex-1">{children}</main>

      {/* ───────────────────────────── Footer ───────────────────────────── */}
      <footer className="border-t border-white/10 bg-black/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg border border-gold/40 text-lg text-gold">
                ⟁
              </span>
              <span className="font-display text-lg text-gold">
                {nombre}
                {numero ? ` N° ${numero}` : ""}
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
              Custodio del Rito Escocés Antiguo y Aceptado en Bolivia, de los
              grados IV al XXXIII, dedicado al estudio, la fraternidad y la
              beneficencia en el Oriente de {oriente}.
            </p>
            <p className="mt-4 font-serif italic text-gold-soft">«{lema}»</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold/80">
              Navegación
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/" className="text-white/65 hover:text-white">
                  Inicio
                </Link>
              </li>
              <li>
                <Link href="/nosotros" className="text-white/65 hover:text-white">
                  Nosotros
                </Link>
              </li>
              <li>
                <Link href="/noticias" className="text-white/65 hover:text-white">
                  Noticias
                </Link>
              </li>
              <li>
                <Link href="/contacto" className="text-white/65 hover:text-white">
                  Contacto
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold/80">
              Hermanos
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/login" className="text-white/65 hover:text-white">
                  Acceso al panel
                </Link>
              </li>
              <li>
                <Link href="/contacto" className="text-white/65 hover:text-white">
                  Solicitar información
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-center text-xs text-white/40 sm:flex-row sm:text-left">
            <p>
              © {anio} {nombre}
              {numero ? ` N° ${numero}` : ""}
              {potencia ? ` · ${potencia}` : ""}
            </p>
            <p>Oriente de {oriente}, Bolivia</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
