/**
 * Noticias del portal público — lista de publicaciones (posts) publicadas y
 * marcadas como públicas. Server Component async: lee del repo.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Newspaper, CalendarDays, ArrowRight } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { LOGIA_ID } from "@/lib/data/seed";
import { formatFecha } from "@/lib/format";
import { EmptyState } from "@/components/ui";
import type { Post, Miembro } from "@/lib/types";
import { destacarMasReciente, indicePorId, etiquetaAutor } from "../logic";

export const dynamic = "force-dynamic";

const DESC_NOTICIAS =
  "Noticias, planchas de difusión y comunicados públicos de la Logia.";

export const metadata: Metadata = {
  title: "Noticias",
  description: DESC_NOTICIAS,
  openGraph: {
    type: "website",
    locale: "es_BO",
    title: "Noticias y publicaciones",
    description: DESC_NOTICIAS,
  },
};

export default async function NoticiasPage() {
  const [posts, miembros] = await Promise.all([
    repo.list<Post>("post", { publicado: true, publico: true }),
    repo.list<Miembro>("miembro"),
  ]);

  const miembroPorId = indicePorId(miembros);
  const { destacado, resto } = destacarMasReciente(posts);
  const hayPublicaciones = destacado !== null;

  const autorDe = (p: Post) => etiquetaAutor(p, miembroPorId);

  return (
    <div>
      {/* Encabezado */}
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-5xl px-6 py-16 text-center sm:py-20">
          <div className="mb-3 flex items-center justify-center gap-2 text-gold">
            <Newspaper className="size-5" />
            <span className="text-xs uppercase tracking-[0.3em]">
              Cámara de las Columnas
            </span>
          </div>
          <h1 className="font-serif text-4xl font-semibold text-white sm:text-5xl">
            Noticias y publicaciones
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-white/70">
            Reflexiones, comunicados y planchas de difusión que nuestra Logia
            comparte con el mundo profano.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-14">
        {!hayPublicaciones ? (
          <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-2">
            <EmptyState
              icon={<Newspaper className="size-8" />}
              title="Aún no hay publicaciones"
              description="Cuando la Logia publique una noticia, aparecerá en esta cartelera. Vuelva pronto."
            />
          </div>
        ) : (
          <>
            {/* Publicación destacada (la más reciente) */}
            {destacado ? (
              <Link
                href={`/noticias/${destacado.slug}`}
                className="group mb-12 block overflow-hidden rounded-[var(--radius)] border border-white/10 bg-white/[0.03] transition-colors hover:border-gold/40"
              >
                <div className="p-8 sm:p-10">
                  <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-gold/80">
                    Lo más reciente
                  </span>
                  <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-white transition-colors group-hover:text-gold sm:text-4xl">
                    {destacado.titulo}
                  </h2>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/45">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-gold" />
                      {formatFecha(destacado.fecha)}
                    </span>
                    {autorDe(destacado) ? <span>· {autorDe(destacado)}</span> : null}
                  </p>
                  {destacado.extracto ? (
                    <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
                      {destacado.extracto}
                    </p>
                  ) : null}
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-gold">
                    Leer publicación
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ) : null}

            {/* Resto en cuadrícula */}
            {resto.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {resto.map((p) => (
                  <Link
                    key={p.id}
                    href={`/noticias/${p.slug}`}
                    className="group flex flex-col rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-gold/40"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs text-white/45">
                      <CalendarDays className="size-3.5 text-gold" />
                      {formatFecha(p.fecha)}
                    </span>
                    <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-white transition-colors group-hover:text-gold">
                      {p.titulo}
                    </h3>
                    {p.extracto ? (
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-white/65">
                        {p.extracto}
                      </p>
                    ) : null}
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-gold">
                      Leer
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
