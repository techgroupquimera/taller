"use client";

/**
 * Formulario compartido para alta y edición de una entrada del blog.
 * Usa useActionState con la Server Action que se le pase (crear o actualizar).
 * El slug se autogenera desde el título mientras no se haya editado a mano.
 */
import { useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Globe, Eye, EyeOff, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  Card,
  CardContent,
  Field,
  Input,
  Textarea,
  Button,
  Label,
} from "@/components/ui";
import { slugify } from "@/lib/utils";
import type { Post } from "@/lib/types";
import type { PostFormState } from "./actions";
import { slugDisponible, contarPalabras, tiempoLecturaMin } from "./logic";

export function PostForm({
  action,
  post,
  submitLabel,
  slugsExistentes = [],
}: {
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>;
  post?: Post;
  submitLabel: string;
  /** Slugs ya usados por OTRAS entradas, para avisar de colisiones en vivo. */
  slugsExistentes?: string[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<PostFormState, FormData>(action, {
    ok: false,
  });

  const [titulo, setTitulo] = useState(post?.titulo ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  // Mientras el slug no se haya tocado a mano, sigue al título.
  const [slugManual, setSlugManual] = useState(Boolean(post?.slug));
  const [publicado, setPublicado] = useState(post?.publicado ?? false);
  const [publico, setPublico] = useState(post?.publico ?? false);
  const [contenido, setContenido] = useState(post?.contenido ?? "");

  const fechaDefault = (post?.fecha ?? new Date().toISOString()).slice(0, 10);
  const slugVisible = slugManual ? slug : slugify(titulo);

  // Verificación de slug único contra las otras entradas (pura, en vivo).
  const otrosPosts = slugsExistentes.map((s) => ({ id: "", slug: s } as Post));
  const slugLibre = slugVisible.length === 0 || slugDisponible(slugVisible, otrosPosts);
  const palabras = contarPalabras(contenido);
  const minutos = tiempoLecturaMin(contenido);

  return (
    <form action={formAction}>
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Cuerpo de la entrada */}
        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
              Contenido de la entrada
            </h3>

            <Field label="Título">
              <Input
                name="titulo"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="¿Qué es la Masonería?"
              />
            </Field>

            <Field
              label="Enlace permanente (slug)"
              hint="Se genera del título. Edítelo solo si necesita una URL específica."
            >
              <div className="flex items-center gap-2">
                <Link2 size={16} className="shrink-0 text-muted" />
                <Input
                  name="slug"
                  value={slugVisible}
                  onChange={(e) => {
                    setSlugManual(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="que-es-la-masoneria"
                />
              </div>
              {slugVisible.length > 0 ? (
                slugLibre ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-success">
                    <CheckCircle2 size={13} />
                    Enlace disponible.
                  </p>
                ) : (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-warning">
                    <AlertTriangle size={13} />
                    Ya existe una entrada con este enlace; se le añadirá un sufijo al guardar.
                  </p>
                )
              ) : null}
            </Field>

            <Field label="Extracto" hint="Resumen breve que se muestra en el portal y listados.">
              <Textarea
                name="extracto"
                defaultValue={post?.extracto ?? ""}
                rows={2}
                placeholder="Una institución filosófica, filantrópica y progresista."
              />
            </Field>

            <Field label="Contenido">
              <Textarea
                name="contenido"
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
                className="min-h-72 font-[inherit] leading-relaxed"
                placeholder="Redacte aquí el cuerpo de la entrada…"
              />
              {palabras > 0 ? (
                <p className="mt-1 text-xs text-muted">
                  {palabras} palabras · {minutos} min de lectura
                </p>
              ) : null}
            </Field>
          </CardContent>
        </Card>

        {/* Ajustes de publicación */}
        <div className="flex flex-col gap-5">
          <Card>
            <CardContent className="pt-5">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
                Publicación
              </h3>

              <Field label="Fecha de la entrada">
                <Input type="date" name="fecha" defaultValue={fechaDefault} />
              </Field>

              <Field label="Imagen de portada (URL)">
                <Input
                  name="portada_url"
                  defaultValue={post?.portada_url ?? ""}
                  placeholder="https://…/portada.jpg"
                />
              </Field>

              {/* Toggle: publicado / borrador */}
              <button
                type="button"
                onClick={() => setPublicado((v) => !v)}
                className="mb-3 flex w-full items-center justify-between rounded-[var(--radius)] border border-border px-3 py-2.5 text-left transition-colors hover:bg-surface-2/60"
              >
                <span className="flex items-center gap-2">
                  {publicado ? (
                    <Eye size={16} className="text-success" />
                  ) : (
                    <EyeOff size={16} className="text-muted" />
                  )}
                  <span>
                    <span className="block text-sm font-medium text-foreground">
                      {publicado ? "Publicada" : "Borrador"}
                    </span>
                    <span className="block text-xs text-muted">
                      {publicado ? "Visible según su alcance." : "Solo visible para el cuadro."}
                    </span>
                  </span>
                </span>
                <Toggle on={publicado} />
              </button>
              {publicado ? <input type="hidden" name="publicado" value="on" /> : null}

              {/* Toggle: público en el portal */}
              <button
                type="button"
                onClick={() => setPublico((v) => !v)}
                className="flex w-full items-center justify-between rounded-[var(--radius)] border border-border px-3 py-2.5 text-left transition-colors hover:bg-surface-2/60"
              >
                <span className="flex items-center gap-2">
                  <Globe size={16} className={publico ? "text-midnight" : "text-muted"} />
                  <span>
                    <span className="block text-sm font-medium text-foreground">
                      {publico ? "Pública (portal)" : "Reservada"}
                    </span>
                    <span className="block text-xs text-muted">
                      {publico ? "Aparece en el portal público." : "No sale al exterior del Taller."}
                    </span>
                  </span>
                </span>
                <Toggle on={publico} />
              </button>
              {publico ? <input type="hidden" name="publico" value="on" /> : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <Label>Vista del enlace</Label>
              <p className="mt-1 break-all text-xs text-muted">
                /noticias/<span className="text-midnight">{slugVisible || "…"}</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {state.error ? (
        <p className="mt-4 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="mt-4 rounded-[var(--radius)] border border-success/30 bg-success/10 px-4 py-2 text-sm text-success">
          Cambios guardados.
        </p>
      ) : null}

      <div className="mt-6 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" variant="gold" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Pequeño interruptor visual (no es un control de formulario). */
function Toggle({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors " +
        (on ? "bg-gold" : "bg-border")
      }
    >
      <span
        className={
          "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform " +
          (on ? "translate-x-4" : "translate-x-0.5")
        }
      />
    </span>
  );
}
