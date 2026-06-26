import Link from "next/link";
import { PenSquare, Newspaper, Globe, FileText, Eye } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import {
  PageHeader,
  Card,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  ButtonLink,
  EmptyState,
  StatCard,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { formatFecha, nombreCompleto } from "@/lib/format";
import type { Post, Miembro } from "@/lib/types";
import { PostAcciones } from "./post-acciones";
import {
  FILTROS_BLOG,
  FILTRO_BLOG_LABEL,
  parseFiltro,
  ordenarPosts,
  filtrarPosts,
  contarPosts,
  conteoPorFiltro,
  tiempoLecturaMin,
} from "./logic";

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { filtro: filtroRaw } = await searchParams;
  const filtro = parseFiltro(filtroRaw);

  const [posts, miembros, escribir] = await Promise.all([
    repo.list<Post>("post"),
    repo.list<Miembro>("miembro"),
    puedeEscribir("blog"),
  ]);

  const autorPorId = new Map(miembros.map((m) => [m.id, nombreCompleto(m)]));

  const conteos = contarPosts(posts);
  const porFiltro = conteoPorFiltro(posts);
  const visibles = ordenarPosts(filtrarPosts(posts, filtro));

  return (
    <>
      <PageHeader
        title="Blog del Taller"
        subtitle="Entradas y noticias del Supremo Consejo Masónico de Santa Cruz"
      >
        {escribir ? (
          <ButtonLink href="/blog/nueva" variant="gold">
            <PenSquare size={16} />
            Nueva entrada
          </ButtonLink>
        ) : null}
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <StatCard label="Entradas" value={conteos.total} icon={<Newspaper size={22} />} />
        <StatCard label="Publicadas" value={conteos.publicadas} tone="success" />
        <StatCard label="Borradores" value={conteos.borradores} tone="warning" icon={<FileText size={22} />} />
        <StatCard label="En el portal público" value={conteos.enPortal} tone="gold" icon={<Globe size={22} />} />
      </div>

      {/* Filtro publicadas / borradores (links, Server Component) */}
      <div className="mb-4 flex flex-wrap gap-1 border-b border-border">
        {FILTROS_BLOG.map((f) => {
          const activo = f === filtro;
          return (
            <Link
              key={f}
              href={f === "todas" ? "/blog" : `/blog?filtro=${f}`}
              scroll={false}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
                activo
                  ? "border-b-2 border-gold text-midnight"
                  : "text-muted hover:text-foreground"
              )}
            >
              {FILTRO_BLOG_LABEL[f]}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  activo ? "bg-gold/20 text-accent-foreground" : "bg-black/5 text-muted"
                )}
              >
                {porFiltro[f]}
              </span>
            </Link>
          );
        })}
      </div>

      <Card>
        {visibles.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileText size={28} />}
              title={
                conteos.total === 0
                  ? "Aún no hay entradas"
                  : filtro === "publicadas"
                    ? "No hay entradas publicadas"
                    : "No hay borradores"
              }
              description={
                conteos.total === 0
                  ? "Redacte la primera entrada del blog para compartir la voz del Taller, dentro y fuera del Templo."
                  : "No hay entradas que coincidan con este filtro."
              }
              action={
                escribir && conteos.total === 0 ? (
                  <ButtonLink href="/blog/nueva" variant="gold" size="sm">
                    <PenSquare size={16} />
                    Nueva entrada
                  </ButtonLink>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="pl-4">Entrada</TH>
                <TH>Estado</TH>
                <TH>Alcance</TH>
                <TH>Fecha</TH>
                <TH>Autor</TH>
                <TH className="text-right">Vista previa</TH>
                {escribir ? <TH className="pr-4 text-right">Acciones</TH> : null}
              </TR>
            </THead>
            <TBody>
              {visibles.map((p) => {
                const autor = p.autor_id ? autorPorId.get(p.autor_id) : null;
                const minutos = tiempoLecturaMin(p.contenido);
                return (
                  <TR key={p.id}>
                    <TD className="pl-4">
                      <Link href={`/blog/${p.id}`} className="group block max-w-md">
                        <p className="font-medium text-midnight group-hover:underline">
                          {p.titulo}
                        </p>
                        {p.extracto ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{p.extracto}</p>
                        ) : (
                          <p className="mt-0.5 text-xs text-muted">/{p.slug}</p>
                        )}
                      </Link>
                    </TD>
                    <TD>
                      {p.publicado ? (
                        <Badge tone="success">Publicada</Badge>
                      ) : (
                        <Badge tone="neutral">Borrador</Badge>
                      )}
                    </TD>
                    <TD>
                      {p.publico ? (
                        <Badge tone="gold">Público</Badge>
                      ) : (
                        <Badge tone="info">Interno</Badge>
                      )}
                    </TD>
                    <TD className="whitespace-nowrap text-muted">{formatFecha(p.fecha)}</TD>
                    <TD className="whitespace-nowrap">
                      {autor ? (
                        <span className="text-foreground">{autor}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`/blog/${p.id}/vista`}
                        className="inline-flex items-center gap-1 text-sm text-midnight hover:underline"
                        title="Ver vista previa de la entrada"
                      >
                        <Eye size={14} />
                        <span className="hidden sm:inline">
                          {minutos > 0 ? `${minutos} min` : "Ver"}
                        </span>
                      </Link>
                    </TD>
                    {escribir ? (
                      <TD className="pr-4">
                        <PostAcciones id={p.id} titulo={p.titulo} publicado={p.publicado} />
                      </TD>
                    ) : null}
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
