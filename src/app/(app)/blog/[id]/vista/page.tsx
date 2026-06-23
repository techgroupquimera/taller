import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Globe, PenSquare, Clock } from "lucide-react";
import { PageHeader, ButtonLink, Badge, Card, CardContent } from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFecha, nombreCompleto } from "@/lib/format";
import type { Post, Miembro } from "@/lib/types";
import { tiempoLecturaMin, contarPalabras, urlPublica } from "../../logic";

/**
 * Vista previa (solo lectura) de una entrada del blog, tal como se vería
 * publicada: portada, título, metadatos y contenido con saltos de párrafo.
 */
export default async function VistaPreviaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const post = await repo.get<Post>("post", id);
  if (!post) notFound();

  const [autor, escribir] = await Promise.all([
    post.autor_id ? repo.get<Miembro>("miembro", post.autor_id) : Promise.resolve(null),
    puedeEscribir("blog"),
  ]);

  const minutos = tiempoLecturaMin(post.contenido);
  const palabras = contarPalabras(post.contenido);
  const parrafos = (post.contenido ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <PageHeader title="Vista previa" subtitle="Así se verá la entrada publicada">
        <div className="flex flex-wrap items-center gap-2">
          {post.publicado ? (
            <Badge tone="success">Publicada</Badge>
          ) : (
            <Badge tone="neutral">Borrador</Badge>
          )}
          {post.publico ? <Badge tone="gold">Pública</Badge> : <Badge tone="info">Interna</Badge>}
          {post.publicado && post.publico ? (
            <Link
              href={urlPublica(post.slug)}
              className="inline-flex items-center gap-1 text-sm text-midnight hover:underline"
            >
              <Globe size={14} />
              Ver en el portal
            </Link>
          ) : null}
          {escribir ? (
            <ButtonLink href={`/blog/${post.id}`} variant="outline" size="sm">
              <PenSquare size={16} />
              Editar
            </ButtonLink>
          ) : null}
          <ButtonLink href="/blog" variant="ghost" size="sm">
            <ArrowLeft size={16} />
            Volver al blog
          </ButtonLink>
        </div>
      </PageHeader>

      <Card className="mx-auto max-w-3xl">
        {post.portada_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.portada_url}
            alt={post.titulo}
            className="aspect-[16/7] w-full rounded-t-[var(--radius)] object-cover"
          />
        ) : null}
        <CardContent className="pt-6">
          <article>
            <p className="mb-2 break-all text-xs text-muted">{urlPublica(post.slug)}</p>
            <h1 className="text-3xl font-bold leading-tight text-midnight">{post.titulo}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span>{formatFecha(post.fecha)}</span>
              {autor ? <span>· {nombreCompleto(autor)}</span> : null}
              {minutos > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} />
                  {minutos} min de lectura
                </span>
              ) : null}
            </div>

            {post.extracto ? (
              <p className="mt-5 border-l-2 border-gold pl-4 text-lg italic text-foreground">
                {post.extracto}
              </p>
            ) : null}

            <div className="mt-6 space-y-4 leading-relaxed text-foreground">
              {parrafos.length > 0 ? (
                parrafos.map((parr, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {parr}
                  </p>
                ))
              ) : (
                <p className="italic text-muted">
                  Esta entrada aún no tiene contenido redactado.
                </p>
              )}
            </div>

            {palabras > 0 ? (
              <p className="mt-8 border-t border-border pt-3 text-xs text-muted">
                {palabras} palabras
              </p>
            ) : null}
          </article>
        </CardContent>
      </Card>
    </>
  );
}
