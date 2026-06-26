/**
 * Portada pública — cara del Supremo Consejo Masónico de Santa Cruz (REAA,
 * grados IV–XXXIII). Landing digna, imponente y sobria para profanos y visitantes.
 *
 * Server Component async: lee la obediencia, sus cuerpos y las últimas noticias
 * públicas del repo. El acceso de los HH∴ al panel es un enlace discreto a /login.
 */
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Newspaper,
  Mail,
  BookOpenText,
  Scale,
  Hammer,
  Microscope,
  Quote,
  CalendarDays,
  Compass,
  HeartHandshake,
  Triangle,
  Landmark,
} from "lucide-react";
import { repo } from "@/lib/data/repo";
import { LOGIA_ID, logia as logiaSeed } from "@/lib/data/seed";
import { formatFecha } from "@/lib/format";
import { gradoRomano } from "@/lib/grados";
import type { Logia, Post, Cuerpo } from "@/lib/types";
import { ultimasNoticias } from "./(public)/logic";

export const dynamic = "force-dynamic";

const TITULO_PORTADA = `${logiaSeed.nombre} · Oriente de ${logiaSeed.oriente}`;
const DESCRIPCION_PORTADA = `${logiaSeed.nombre}, Oriente de ${logiaSeed.oriente}. Custodio del Rito Escocés Antiguo y Aceptado en Bolivia, de los grados IV al XXXIII. Estudio, fraternidad y beneficencia.`;

export const metadata: Metadata = {
  title: { absolute: TITULO_PORTADA },
  description: DESCRIPCION_PORTADA,
  openGraph: {
    type: "website",
    locale: "es_BO",
    title: TITULO_PORTADA,
    description: DESCRIPCION_PORTADA,
    siteName: logiaSeed.nombre,
  },
};

const VALORES = [
  {
    icon: Microscope,
    titulo: "Ciencia",
    texto:
      "El estudio sereno y la búsqueda de la verdad como camino para alumbrar la razón y disipar la ignorancia.",
  },
  {
    icon: Scale,
    titulo: "Justicia",
    texto:
      "Dar a cada uno lo que le corresponde, con rectitud y tolerancia, sobre la escuadra de la equidad.",
  },
  {
    icon: Hammer,
    titulo: "Trabajo",
    texto:
      "El perfeccionamiento constante del individuo y de la sociedad, puliendo la piedra bruta sin descanso.",
  },
];

const PILARES = [
  {
    icon: Compass,
    titulo: "Orden iniciática",
    texto:
      "Transmitimos, mediante símbolos y ritos antiguos, un método de auto-conocimiento y mejora moral.",
  },
  {
    icon: HeartHandshake,
    titulo: "Fraternidad y beneficencia",
    texto:
      "Sostenemos el Tronco de la Viuda: la ayuda mutua entre Hermanos y la solidaridad con quien lo necesita.",
  },
  {
    icon: Triangle,
    titulo: "Libertad de conciencia",
    texto:
      "Acogemos a hombres libres y de buenas costumbres, sin distinción de credo religioso ni filiación política.",
  },
];

/** Rango de grados de un cuerpo: "IV–XIV" o "XVIII°". */
function rangoGrados(c: Cuerpo): string {
  const min = c.grados_que_trabaja?.[0] ?? c.grado_tope;
  const tope = c.grado_tope;
  return min === tope ? `${gradoRomano(tope)}°` : `${gradoRomano(min)}–${gradoRomano(tope)}°`;
}

export default async function Home() {
  const [logia, posts, cuerpos] = await Promise.all([
    repo.get<Logia>("logia", LOGIA_ID),
    repo.list<Post>("post", { publicado: true, publico: true }),
    repo.list<Cuerpo>("cuerpo"),
  ]);

  const nombreLogia = logia?.nombre ?? "Supremo Consejo Masónico de Santa Cruz";
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";
  const lema = logia?.lema ?? "Ordo Ab Chao";
  const fundacion = logia?.fundacion ?? null;
  const potencia = logia?.potencia ?? null;

  const ultimas = ultimasNoticias(posts, 3);
  const cuerposOrden = [...cuerpos].sort((a, b) => a.orden - b.orden);

  return (
    <div className="bg-templo text-white">
      {/* ───────────────────────────── Hero ───────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, var(--gold) 1px, transparent 0)",
            backgroundSize: "30px 30px",
          }}
        />
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-6 py-24 text-center sm:py-32">
          <div className="mb-8 flex size-24 items-center justify-center rounded-2xl border-2 border-gold/50 bg-white/[0.03] text-5xl text-gold shadow-[0_0_80px_-12px_var(--gold)]">
            ⟁
          </div>

          <p className="mb-4 text-sm uppercase tracking-[0.35em] text-gold/80">
            Rito Escocés Antiguo y Aceptado
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight text-white sm:text-6xl">
            {nombreLogia}
          </h1>

          <div className="regla-oro mx-auto mt-7" aria-hidden />

          <p className="mt-7 max-w-2xl font-serif text-2xl italic text-gold-soft sm:text-3xl">
            «{lema}»
          </p>

          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/75">
            Cuerpo soberano que custodia y administra los altos grados de la
            Masonería escocesa, del grado <strong className="text-gold-soft">IV</strong> al{" "}
            <strong className="text-gold-soft">XXXIII</strong>, en el Oriente de {oriente}.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/noticias"
              className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius)] bg-gold px-7 py-3 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-gold-soft"
            >
              <Newspaper className="size-5" />
              Noticias y publicaciones
            </Link>
            <Link
              href="/contacto"
              className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius)] border border-white/25 px-7 py-3 text-base font-medium text-white transition-colors hover:bg-white/10"
            >
              <Mail className="size-5" />
              Contacto
            </Link>
          </div>

          {potencia ? (
            <p className="mt-10 text-sm text-white/45">
              {potencia}
              {fundacion ? ` · Erigido el ${formatFecha(fundacion)}` : ""}
            </p>
          ) : null}
        </div>
      </section>

      {/* ───────────────────── Estructura del escocismo ───────────────────── */}
      {cuerposOrden.length ? (
        <section className="border-t border-white/10 bg-black/15">
          <div className="mx-auto max-w-5xl px-6 py-20">
            <div className="mb-3 flex items-center justify-center gap-2 text-gold">
              <Landmark className="size-5" />
              <span className="text-sm uppercase tracking-[0.3em]">Los Cuerpos del Consejo</span>
            </div>
            <h2 className="text-center font-display text-3xl font-bold text-white sm:text-4xl">
              La escala filosófica, del IV al XXXIII
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-base text-white/65">
              El escocismo se trabaja en cuerpos sucesivos. Cada uno custodia un
              tramo de grados y profundiza la enseñanza iniciática del Rito.
            </p>

            <div className="mx-auto mt-12 max-w-3xl space-y-3">
              {cuerposOrden.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-4 rounded-[var(--radius)] border border-white/10 bg-white/[0.03] px-5 py-4 transition-colors hover:border-gold/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold/40 font-display text-sm font-semibold text-gold">
                    {c.orden}
                  </span>
                  <span className="flex-1 font-serif text-lg text-white">
                    {c.abreviatura ?? c.nombre}
                  </span>
                  <span className="shrink-0 rounded-full bg-gold/15 px-3 py-1 text-sm font-semibold text-gold-soft">
                    {rangoGrados(c)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ──────────────────────── Qué es la Masonería ──────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-4xl px-6 py-20">
          <div className="mb-3 flex items-center justify-center gap-2 text-gold">
            <BookOpenText className="size-5" />
            <span className="text-sm uppercase tracking-[0.3em]">Quiénes somos</span>
          </div>
          <h2 className="text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Una escuela de la fraternidad
          </h2>
          <div className="mx-auto mt-8 max-w-2xl space-y-4 text-center text-lg text-white/75">
            <p className="leading-relaxed">
              La Francmasonería es una orden iniciática que, valiéndose del
              lenguaje de los símbolos y de las herramientas de los antiguos
              constructores, invita a cada Hermano a labrar su propia piedra y a
              edificar, junto a los demás, un Templo a la virtud.
            </p>
            <p className="leading-relaxed">
              Reunidos en trabajos, los Hermanos practican la tolerancia, el
              estudio y la beneficencia, sin distinción de credos políticos ni
              religiosos, unidos por un mismo ideal de progreso y un sincero amor
              fraternal.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {PILARES.map((p) => (
              <div
                key={p.titulo}
                className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-gold/40"
              >
                <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-gold/40 text-gold">
                  <p.icon className="size-6" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{p.titulo}</h3>
                <p className="mt-2 text-base leading-relaxed text-white/70">{p.texto}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/nosotros"
              className="inline-flex items-center gap-1.5 text-base font-medium text-gold transition-colors hover:text-gold-soft"
            >
              Conozca más sobre nuestra Orden
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────────────────────────── Valores ───────────────────────────── */}
      <section className="border-t border-white/10 bg-black/15">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="mb-2 text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Ciencia, Justicia y Trabajo
          </h2>
          <p className="mx-auto mb-12 max-w-xl text-center text-base text-white/60">
            Las tres columnas que sostienen y orientan los trabajos de la Orden.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {VALORES.map((v) => (
              <div
                key={v.titulo}
                className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-7 text-center transition-colors hover:border-gold/40"
              >
                <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full border border-gold/40 text-gold">
                  <v.icon className="size-7" />
                </div>
                <h3 className="font-display text-xl font-semibold text-gold">{v.titulo}</h3>
                <p className="mt-3 text-base leading-relaxed text-white/70">{v.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────── Últimas noticias ──────────────────────── */}
      {ultimas.length ? (
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-5xl px-6 py-20">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-gold/80">Cámara de las Columnas</p>
                <h2 className="mt-1 font-display text-3xl font-bold text-white">Últimas publicaciones</h2>
              </div>
              <Link
                href="/noticias"
                className="inline-flex items-center gap-1.5 text-base font-medium text-gold transition-colors hover:text-gold-soft"
              >
                Ver todas
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {ultimas.map((p) => (
                <Link
                  key={p.id}
                  href={`/noticias/${p.slug}`}
                  className="group flex flex-col rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-gold/40"
                >
                  <span className="inline-flex items-center gap-1.5 text-sm text-white/45">
                    <CalendarDays className="size-4 text-gold" />
                    {formatFecha(p.fecha)}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-white transition-colors group-hover:text-gold">
                    {p.titulo}
                  </h3>
                  {p.extracto ? (
                    <p className="mt-2 line-clamp-3 text-base leading-relaxed text-white/65">
                      {p.extracto}
                    </p>
                  ) : null}
                  <span className="mt-4 inline-flex items-center gap-1 text-base font-medium text-gold">
                    Leer
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ─────────────────────────── Cita / cierre ─────────────────────────── */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <Quote className="mx-auto mb-5 size-9 text-gold/60" />
          <blockquote className="font-serif text-2xl italic leading-relaxed text-gold-soft sm:text-3xl">
            «Escucha, calla, juzga y obra; aprende a callar para saber hablar.»
          </blockquote>
          <p className="mt-12 text-base text-white/60">
            ¿Siente el llamado de la luz? La verdadera iniciación comienza con una
            pregunta sincera.
          </p>
          <Link
            href="/contacto"
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-[var(--radius)] border border-gold/40 px-7 py-3 text-base font-medium text-gold transition-colors hover:bg-gold/10"
          >
            <Mail className="size-5" />
            Escríbanos en discreción
          </Link>
        </div>
      </section>

      {/* ─────────────────────── Pie / acceso HH∴ ─────────────────────── */}
      <footer className="border-t border-white/10 bg-black/30">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-6 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="font-display text-lg text-gold">{nombreLogia}</p>
            <p className="mt-1 text-sm text-white/45">
              Oriente de {oriente} · {lema}
            </p>
          </div>
          <Link
            href="/login"
            className="text-sm text-white/45 underline-offset-4 transition-colors hover:text-gold hover:underline"
          >
            Acceso de Hermanos
          </Link>
        </div>
      </footer>
    </div>
  );
}
