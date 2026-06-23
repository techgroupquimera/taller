/**
 * Lógica PURA del módulo Blog (administración de entradas / Post).
 *
 * Sin repo, sin React, sin next/*. Funciones puras: reciben datos por
 * parámetro y devuelven valores. Se usan desde la página (Server Component)
 * y quedan exportadas para que la etapa de tests las pruebe.
 */
import { slugify } from "@/lib/utils";
import type { Post } from "@/lib/types";

/** Filtro de listado por estado de publicación. */
export type FiltroBlog = "todas" | "publicadas" | "borradores";

/** Lista de filtros válidos, en orden de presentación (para construir tabs). */
export const FILTROS_BLOG: FiltroBlog[] = ["todas", "publicadas", "borradores"];

/** Etiqueta legible (es-BO) para cada filtro. */
export const FILTRO_BLOG_LABEL: Record<FiltroBlog, string> = {
  todas: "Todas",
  publicadas: "Publicadas",
  borradores: "Borradores",
};

/**
 * Normaliza un valor crudo (p.ej. de searchParams) a un FiltroBlog válido.
 * Cualquier valor desconocido cae en "todas".
 */
export function parseFiltro(value: string | undefined | null): FiltroBlog {
  return value === "publicadas" || value === "borradores" ? value : "todas";
}

/**
 * Ordena las entradas por fecha descendente (más reciente primero).
 * No muta el arreglo de entrada.
 */
export function ordenarPosts(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  );
}

/**
 * Filtra las entradas según el estado de publicación pedido.
 * "todas" devuelve todas; "publicadas" solo publicado=true;
 * "borradores" solo publicado=false. No muta la entrada.
 */
export function filtrarPosts(posts: Post[], filtro: FiltroBlog): Post[] {
  if (filtro === "publicadas") return posts.filter((p) => p.publicado);
  if (filtro === "borradores") return posts.filter((p) => !p.publicado);
  return [...posts];
}

/** Conteos del listado: total, publicadas, borradores y en portal público. */
export interface ConteoBlog {
  total: number;
  publicadas: number;
  borradores: number;
  enPortal: number;
}

/** Calcula los conteos a partir de la lista completa de entradas. */
export function contarPosts(posts: Post[]): ConteoBlog {
  const publicadas = posts.filter((p) => p.publicado).length;
  return {
    total: posts.length,
    publicadas,
    borradores: posts.length - publicadas,
    enPortal: posts.filter((p) => p.publicado && p.publico).length,
  };
}

/** Cantidad de entradas que corresponden a cada filtro (para badges en tabs). */
export function conteoPorFiltro(posts: Post[]): Record<FiltroBlog, number> {
  const c = contarPosts(posts);
  return {
    todas: c.total,
    publicadas: c.publicadas,
    borradores: c.borradores,
  };
}

/**
 * Deriva el slug efectivo de una entrada: si hay slug propuesto lo normaliza,
 * si no, lo genera del título; si todo queda vacío, usa "entrada".
 */
export function slugEfectivo(slugPropuesto: string, titulo: string): string {
  const raiz = slugPropuesto && slugPropuesto.length ? slugify(slugPropuesto) : slugify(titulo);
  return raiz && raiz.length ? raiz : "entrada";
}

/**
 * ¿El slug está disponible dentro de la logia? Es único si ningún OTRO post
 * (distinto de excluirId) ya lo usa. Comparación tras slugify para evitar
 * falsos positivos por mayúsculas/acentos.
 */
export function slugDisponible(
  slug: string,
  posts: Post[],
  excluirId?: string
): boolean {
  const objetivo = slugify(slug);
  return !posts.some((p) => p.id !== excluirId && slugify(p.slug) === objetivo);
}

/**
 * Devuelve un slug único: parte de la raíz derivada y, si ya está tomado,
 * añade sufijos numéricos (-2, -3, …) hasta encontrar uno libre.
 */
export function slugUnico(
  slugPropuesto: string,
  titulo: string,
  posts: Post[],
  excluirId?: string
): string {
  const raiz = slugEfectivo(slugPropuesto, titulo);
  if (slugDisponible(raiz, posts, excluirId)) return raiz;
  let n = 2;
  while (!slugDisponible(`${raiz}-${n}`, posts, excluirId)) n++;
  return `${raiz}-${n}`;
}

/** Cantidad de palabras de un texto (0 si vacío/nulo). */
export function contarPalabras(texto: string | null | undefined): number {
  if (!texto) return 0;
  const limpio = texto.trim();
  if (!limpio) return 0;
  return limpio.split(/\s+/).filter(Boolean).length;
}

/**
 * Minutos estimados de lectura a partir del contenido (~200 palabras/min).
 * Siempre devuelve al menos 1 si hay alguna palabra.
 */
export function tiempoLecturaMin(texto: string | null | undefined): number {
  const palabras = contarPalabras(texto);
  if (palabras === 0) return 0;
  return Math.max(1, Math.round(palabras / 200));
}

/**
 * Genera el texto de la vista previa de una entrada: usa el extracto si existe;
 * si no, recorta el contenido a maxCaracteres añadiendo «…».
 */
export function resumenVistaPrevia(
  post: Pick<Post, "extracto" | "contenido">,
  maxCaracteres = 280
): string {
  const fuente = (post.extracto && post.extracto.trim()) || (post.contenido && post.contenido.trim()) || "";
  if (fuente.length <= maxCaracteres) return fuente;
  return fuente.slice(0, maxCaracteres).trimEnd() + "…";
}

/** URL pública (portal) de una entrada a partir de su slug. */
export function urlPublica(slug: string): string {
  return `/noticias/${slug}`;
}
