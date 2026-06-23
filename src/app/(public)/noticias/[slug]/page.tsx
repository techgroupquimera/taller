/**
 * Detalle de una noticia pública, localizada por su slug. Server Component async.
 * Solo muestra posts publicados y públicos; cualquier otro caso → notFound().
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, ArrowRight, Newspaper } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { formatFecha, nombreCompleto } from "@/lib/format";
import type { Post, Miembro } from "@/lib/types";
import {
  parrafosDeContenido,
  otrasPublicaciones,
  descripcionNoticia,
} from "../../logic";

export const dynamic = "force-dynamic";

async function postPublicoPorSlug(slug: string): Promise<Post | null> {
  const posts = await repo.list<Post>("post", {
    slug,
    publicado: true,
    publico: true,
  });
  return posts[0] ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await postPublicoPorSlug(slug);
  if (!post) return { title: "Publicación no encontrada" };
  const descripcion = descripcionNoticia(post);
  return {
    title: post.titulo,
    description: descripcion,
    openGraph: {
      type: "article",
      locale: "es_BO",
      title: post.titulo,
      description: descripcion,
      publishedTime: post.fecha,
    },
  };
}

export default async function NoticiaDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await postPublicoPorSlug(slug);
  if (!post) notFound();

  const [miembros, todos] = await Promise.all([
    repo.list<Miembro>("miembro"),
    repo.list<Post>("post", { publicado: true, publico: true }),
  ]);

  const autor = post.autor_id
    ? miembros.find((m) => m.id === post.autor_id) ?? null
    : null;

  // Párrafos del contenido.
  const parrafos = parrafosDeContenido(post.contenido);

  // Otras publicaciones (excluyendo la actual).
  const otras = otrasPublicaciones(todos, post.id, 2);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
      <div className="mb-8">
        <Link
          href="/noticias"
          className="inline-flex items-center gap-1.5 text-sm text-white/55 transition-colors hover:text-gold"
        >
          <ArrowLeft className="size-4" />
          Volver a noticias
        </Link>
      </div>

      <article>
        <header className="border-b border-white/10 pb-8">
          <h1 className="font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl">
            {post.titulo}
          </h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4 text-gold" />
              {formatFecha(post.fecha)}
            </span>
            {autor ? <span>· Por Q∴H∴ {nombreCompleto(autor)}</span> : null}
          </p>
          {post.extracto ? (
            <p className="mt-5 font-serif text-xl italic leading-relaxed text-gold-soft">
              {post.extracto}
            </p>
          ) : null}
        </header>

        <div className="prose-templo mt-8 space-y-5">
          {parrafos.length ? (
            parrafos.map((p, i) => (
              <p key={i} className="leading-relaxed text-white/80">
                {p}
              </p>
            ))
          ) : (
            <p className="leading-relaxed text-white/60">
              Esta publicación aún no tiene contenido.
            </p>
          )}
        </div>
      </article>

      {/* Otras publicaciones */}
      {otras.length ? (
        <section className="mt-16 border-t border-white/10 pt-10">
          <div className="mb-6 flex items-center gap-2 text-gold">
            <Newspaper className="size-4" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em]">
              Otras publicaciones
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {otras.map((o) => (
              <Link
                key={o.id}
                href={`/noticias/${o.slug}`}
                className="group rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-gold/40"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-white/45">
                  <CalendarDays className="size-3.5 text-gold" />
                  {formatFecha(o.fecha)}
                </span>
                <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-white transition-colors group-hover:text-gold">
                  {o.titulo}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-gold">
                  Leer
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
