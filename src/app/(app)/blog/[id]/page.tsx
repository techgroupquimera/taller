import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Globe, Eye } from "lucide-react";
import { PageHeader, ButtonLink, Badge } from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatFecha, nombreCompleto } from "@/lib/format";
import type { Post, Miembro } from "@/lib/types";
import { PostForm } from "../post-form";
import { actualizarPost } from "../actions";

export default async function EditarEntradaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!(await puedeEscribir("blog"))) notFound();

  const post = await repo.get<Post>("post", id);
  if (!post) notFound();

  const [autor, todos] = await Promise.all([
    post.autor_id ? repo.get<Miembro>("miembro", post.autor_id) : Promise.resolve(null),
    repo.list<Post>("post"),
  ]);
  // Slugs de las OTRAS entradas, para la verificación de unicidad en vivo.
  const slugsExistentes = todos.filter((p) => p.id !== id).map((p) => p.slug);

  // Server Action enlazada con el id de esta entrada.
  const action = actualizarPost.bind(null, id);

  return (
    <>
      <PageHeader
        title="Editar entrada"
        subtitle={`Última fecha: ${formatFecha(post.fecha)}${
          autor ? ` · ${nombreCompleto(autor)}` : ""
        }`}
      >
        <div className="flex items-center gap-2">
          {post.publicado ? (
            <Badge tone="success">Publicada</Badge>
          ) : (
            <Badge tone="neutral">Borrador</Badge>
          )}
          {post.publico ? <Badge tone="gold">Pública</Badge> : null}
          {post.publicado && post.publico ? (
            <Link
              href={`/noticias/${post.slug}`}
              className="inline-flex items-center gap-1 text-sm text-midnight hover:underline"
            >
              <Globe size={14} />
              Ver en el portal
            </Link>
          ) : null}
          <ButtonLink href={`/blog/${post.id}/vista`} variant="outline">
            <Eye size={16} />
            Vista previa
          </ButtonLink>
          <ButtonLink href="/blog" variant="ghost">
            <ArrowLeft size={16} />
            Volver al blog
          </ButtonLink>
        </div>
      </PageHeader>

      <PostForm
        action={action}
        post={post}
        submitLabel="Guardar cambios"
        slugsExistentes={slugsExistentes}
      />
    </>
  );
}
