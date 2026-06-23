import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader, ButtonLink } from "@/components/ui";
import { puedeEscribir } from "@/lib/auth";
import { repo } from "@/lib/data/repo";
import type { Post } from "@/lib/types";
import { PostForm } from "../post-form";
import { crearPost } from "../actions";

export default async function NuevaEntradaPage() {
  if (!(await puedeEscribir("blog"))) notFound();

  const posts = await repo.list<Post>("post");
  const slugsExistentes = posts.map((p) => p.slug);

  return (
    <>
      <PageHeader
        title="Nueva entrada"
        subtitle="Redacte una nueva entrada para el blog del Taller"
      >
        <ButtonLink href="/blog" variant="ghost">
          <ArrowLeft size={16} />
          Volver al blog
        </ButtonLink>
      </PageHeader>

      <PostForm action={crearPost} submitLabel="Crear entrada" slugsExistentes={slugsExistentes} />
    </>
  );
}
