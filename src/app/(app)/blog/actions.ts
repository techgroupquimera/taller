"use server";

/**
 * Server Actions del módulo Blog (administración de entradas / Post).
 * Toda escritura valida con zod, verifica permisos con puedeEscribir("blog")
 * y revalida tanto /blog como /noticias (portal público). Acceso a datos
 * SOLO vía repo. El slug se autogenera con slugify de "@/lib/utils".
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { repo } from "@/lib/data/repo";
import { puedeEscribir, getProfile } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import type { Post } from "@/lib/types";
import { slugUnico as calcularSlugUnico } from "./logic";

/** Estado devuelto a useActionState para los formularios. */
export interface PostFormState {
  ok: boolean;
  error?: string;
  errores?: Record<string, string[]>;
}

const postSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(3, "El título de la entrada es obligatorio.")
    .max(200, "El título es demasiado largo."),
  slug: z
    .string()
    .trim()
    .max(220, "El enlace permanente es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? slugify(v) : "")),
  extracto: z
    .string()
    .trim()
    .max(400, "El extracto es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  contenido: z
    .string()
    .trim()
    .max(40000, "El contenido es demasiado extenso.")
    .optional()
    .transform((v) => (v && v.length ? v : null)),
  portada_url: z
    .string()
    .trim()
    .max(500, "El enlace de portada es demasiado largo.")
    .optional()
    .transform((v) => (v && v.length ? v : null))
    .refine(
      (v) => v === null || /^https?:\/\//i.test(v),
      "El enlace de portada debe comenzar con http:// o https://"
    ),
  fecha: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length ? v : null))
    .refine(
      (v) => v === null || !Number.isNaN(new Date(v).getTime()),
      "Fecha no válida."
    ),
  publicado: z.coerce.boolean().optional().default(false),
  publico: z.coerce.boolean().optional().default(false),
});

function parse(formData: FormData) {
  return postSchema.safeParse({
    titulo: formData.get("titulo"),
    slug: formData.get("slug"),
    extracto: formData.get("extracto"),
    contenido: formData.get("contenido"),
    portada_url: formData.get("portada_url"),
    fecha: formData.get("fecha"),
    // Los checkboxes envían "on" solo cuando están marcados.
    publicado: formData.get("publicado") != null,
    publico: formData.get("publico") != null,
  });
}

/**
 * Asegura que el slug sea único dentro de la logia. Si ya existe (en otro
 * post), añade un sufijo numérico. Si está vacío, lo deriva del título.
 */
async function slugUnico(
  base: string,
  titulo: string,
  excluirId?: string
): Promise<string> {
  const posts = await repo.list<Post>("post");
  return calcularSlugUnico(base, titulo, posts, excluirId);
}

/** Crea una nueva entrada del blog. Tras crearla redirige a su editor. */
export async function crearPost(
  _prev: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  if (!(await puedeEscribir("blog"))) {
    return { ok: false, error: "No tiene atribuciones para publicar en el blog." };
  }

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const d = parsed.data;
  const slug = await slugUnico(d.slug, d.titulo);
  const fechaISO = d.fecha ? new Date(d.fecha).toISOString() : new Date().toISOString();
  const profile = await getProfile();

  const creado = await repo.insert<Post>("post", {
    titulo: d.titulo,
    slug,
    extracto: d.extracto,
    contenido: d.contenido,
    portada_url: d.portada_url,
    publicado: d.publicado,
    publico: d.publico,
    autor_id: profile?.miembro_id ?? null,
    fecha: fechaISO,
  });

  revalidatePath("/blog");
  revalidatePath("/noticias");
  revalidatePath(`/blog/${creado.id}`);
  redirect(`/blog/${creado.id}`);
}

/** Actualiza una entrada existente desde su editor. */
export async function actualizarPost(
  id: string,
  _prev: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  if (!(await puedeEscribir("blog"))) {
    return { ok: false, error: "No tiene atribuciones para editar el blog." };
  }

  const existente = await repo.get<Post>("post", id);
  if (!existente) return { ok: false, error: "La entrada no existe." };

  const parsed = parse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise los datos del formulario.",
      errores: parsed.error.flatten().fieldErrors,
    };
  }

  const d = parsed.data;
  const slug = await slugUnico(d.slug, d.titulo, id);
  const fechaISO = d.fecha ? new Date(d.fecha).toISOString() : existente.fecha;

  await repo.update<Post>("post", id, {
    titulo: d.titulo,
    slug,
    extracto: d.extracto,
    contenido: d.contenido,
    portada_url: d.portada_url,
    publicado: d.publicado,
    publico: d.publico,
    fecha: fechaISO,
  });

  revalidatePath("/blog");
  revalidatePath("/noticias");
  revalidatePath(`/blog/${id}`);
  return { ok: true };
}

/**
 * Conmuta el estado publicado/borrador de una entrada. Pensada para el
 * botón rápido del listado.
 */
export async function togglePublicado(id: string): Promise<PostFormState> {
  if (!(await puedeEscribir("blog"))) {
    return { ok: false, error: "No tiene atribuciones para publicar entradas." };
  }

  const existente = await repo.get<Post>("post", id);
  if (!existente) return { ok: false, error: "La entrada no existe." };

  await repo.update<Post>("post", id, { publicado: !existente.publicado });

  revalidatePath("/blog");
  revalidatePath("/noticias");
  revalidatePath(`/blog/${id}`);
  return { ok: true };
}

/** Elimina definitivamente una entrada del blog. */
export async function eliminarPost(id: string): Promise<PostFormState> {
  if (!(await puedeEscribir("blog"))) {
    return { ok: false, error: "No tiene atribuciones para eliminar entradas." };
  }

  const existente = await repo.get<Post>("post", id);
  if (!existente) return { ok: false, error: "La entrada no existe." };

  await repo.remove("post", id);

  revalidatePath("/blog");
  revalidatePath("/noticias");
  redirect("/blog");
}
