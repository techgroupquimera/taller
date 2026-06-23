/**
 * logic.ts — Funciones de CÁLCULO PURO del módulo Portal público.
 *
 * Reglas: sin repo, sin React, sin next/*. Reciben datos por parámetro y
 * devuelven valores. Se importan desde las páginas (Server Components) y
 * pueden testearse de forma aislada.
 *
 * Cubren: ordenamiento de noticias por fecha, selección de últimas N,
 * separación destacado/resto, extracción de párrafos de contenido,
 * etiqueta de autor, mapa de autores y composición de textos SEO/OpenGraph.
 */
import type { Post, Miembro, Logia } from "@/lib/types";

/** Tipo mínimo necesario para ordenar por fecha (subconjunto de Post). */
export interface ConFecha {
  fecha: string;
}

/** Convierte una fecha ISO a milisegundos; valores inválidos → 0 (van al final). */
export function fechaMs(value: string | null | undefined): number {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Ordena una lista por su campo `fecha`, de la más reciente a la más antigua.
 * No muta el arreglo original (devuelve una copia).
 */
export function ordenarPorFechaDesc<T extends ConFecha>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => fechaMs(b.fecha) - fechaMs(a.fecha));
}

/**
 * Devuelve las `n` publicaciones más recientes, ya ordenadas por fecha desc.
 * `n` se acota a [0, length].
 */
export function ultimasNoticias<T extends ConFecha>(items: readonly T[], n: number): T[] {
  if (n <= 0) return [];
  return ordenarPorFechaDesc(items).slice(0, n);
}

/**
 * Separa la lista ordenada por fecha en { destacado, resto }: el destacado es
 * la publicación más reciente; el resto, las siguientes (todas las demás).
 */
export function destacarMasReciente<T extends ConFecha>(
  items: readonly T[]
): { destacado: T | null; resto: T[] } {
  const ordenados = ordenarPorFechaDesc(items);
  const [destacado = null, ...resto] = ordenados;
  return { destacado, resto };
}

/**
 * Otras publicaciones: ordenadas por fecha desc, excluyendo la de `excluirId`,
 * limitadas a `n`.
 */
export function otrasPublicaciones(
  posts: readonly Post[],
  excluirId: string,
  n: number
): Post[] {
  const filtradas = posts.filter((p) => p.id !== excluirId);
  return ultimasNoticias(filtradas, n);
}

/** Construye un índice id → Miembro para resolver autores sin recorrer la lista. */
export function indicePorId<T extends { id: string }>(items: readonly T[]): Map<string, T> {
  return new Map(items.map((m) => [m.id, m]));
}

/**
 * Etiqueta del autor de un post con tratamiento masónico ("Q∴H∴ Nombre Apellido").
 * Devuelve null si el post no tiene autor o no se encuentra en el índice.
 */
export function etiquetaAutor(
  post: Pick<Post, "autor_id">,
  indiceMiembros: Map<string, Pick<Miembro, "nombres" | "apellidos">>
): string | null {
  if (!post.autor_id) return null;
  const m = indiceMiembros.get(post.autor_id);
  if (!m) return null;
  const nombre = `${m.nombres} ${m.apellidos}`.trim();
  return nombre ? `Q∴H∴ ${nombre}` : null;
}

/**
 * Divide el contenido de una publicación en párrafos limpios.
 * Separa por líneas en blanco o saltos simples, recorta y descarta vacíos.
 */
export function parrafosDeContenido(contenido: string | null | undefined): string[] {
  if (!contenido) return [];
  return contenido
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Nombre largo de la Logia para títulos: "Resp∴ Log∴ {nombre}[ N° {numero}]".
 */
export function nombreLargoLogia(
  logia: Pick<Logia, "nombre" | "numero"> | null,
  fallbackNombre = "Luz del Oriente"
): string {
  const nombre = logia?.nombre ?? fallbackNombre;
  const numero = logia?.numero ?? null;
  return `Resp∴ Log∴ ${nombre}${numero ? ` N° ${numero}` : ""}`;
}

/**
 * Descripción SEO de la portada, compuesta a partir de los datos de la logia.
 * Pura y determinista para poder testearla.
 */
export function descripcionPortada(
  logia: Pick<Logia, "nombre" | "numero" | "oriente" | "lema"> | null
): string {
  const nombre = logia?.nombre ?? "Luz del Oriente";
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";
  const lema = logia?.lema ?? "Ciencia, Justicia, Trabajo";
  return `Resp∴ Log∴ ${nombre}, Oriente de ${oriente}. Orden iniciática del Rito Escocés Antiguo y Aceptado dedicada al estudio, la fraternidad y la beneficencia. ${lema}.`;
}

/** Acota un texto a `max` caracteres, agregando "…" si se truncó. */
export function recortar(texto: string, max: number): string {
  const t = texto.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/**
 * Descripción OpenGraph de una noticia: usa el extracto si existe; si no,
 * deriva un resumen del contenido. Acotada a `max` caracteres.
 */
export function descripcionNoticia(
  post: Pick<Post, "extracto" | "contenido">,
  max = 180
): string {
  if (post.extracto && post.extracto.trim()) return recortar(post.extracto, max);
  const parrafos = parrafosDeContenido(post.contenido);
  if (parrafos.length) return recortar(parrafos[0], max);
  return "Publicación de la Logia.";
}
