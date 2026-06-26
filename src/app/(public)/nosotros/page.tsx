/**
 * Página pública "Nosotros" — qué es la Logia, su historia, valores y el sentido
 * del trabajo masónico. Server Component async: lee la logia del repo.
 */
import type { Metadata } from "next";
import Link from "next/link";
import {
  Microscope,
  Scale,
  Hammer,
  Compass,
  Triangle,
  HeartHandshake,
  BookOpenText,
  ArrowRight,
} from "lucide-react";
import { repo } from "@/lib/data/repo";
import { LOGIA_ID } from "@/lib/data/seed";
import { formatFecha } from "@/lib/format";
import type { Logia } from "@/lib/types";

export const dynamic = "force-dynamic";

const DESC_NOSOTROS =
  "Quiénes somos: una Logia del Rito Escocés Antiguo y Aceptado en el Oriente de Santa Cruz de la Sierra, Bolivia. Historia, valores y principios.";

export const metadata: Metadata = {
  title: "Nosotros",
  description: DESC_NOSOTROS,
  openGraph: {
    type: "article",
    locale: "es_BO",
    title: "Nosotros",
    description: DESC_NOSOTROS,
  },
};

const VALORES = [
  {
    icon: Microscope,
    titulo: "Ciencia",
    texto:
      "Cultivamos el estudio y la razón como medios para buscar la verdad y combatir la ignorancia y el fanatismo.",
  },
  {
    icon: Scale,
    titulo: "Justicia",
    texto:
      "Promovemos la equidad, la tolerancia y el respeto, dando a cada cual lo que en derecho le corresponde.",
  },
  {
    icon: Hammer,
    titulo: "Trabajo",
    texto:
      "Creemos en el esfuerzo constante para pulir nuestra piedra interior y edificar una sociedad más justa.",
  },
];

const PRINCIPIOS = [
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
      "Sostenemos el Tronco de la Viuda: la ayuda mutua entre Hermanos y la solidaridad con los necesitados.",
  },
  {
    icon: Triangle,
    titulo: "Libertad de conciencia",
    texto:
      "Acogemos a hombres libres y de buenas costumbres sin distinción de credo religioso ni filiación política.",
  },
];

export default async function NosotrosPage() {
  const logia = await repo.get<Logia>("logia", LOGIA_ID);
  const nombre = logia?.nombre ?? "Luz del Oriente";
  const numero = logia?.numero ?? null;
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";
  const fundacion = logia?.fundacion ?? null;
  const rito = logia?.rito ?? "REAA";
  const potencia = logia?.potencia ?? null;

  return (
    <div>
      {/* Encabezado */}
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center sm:py-20">
          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-gold/80">
            Quiénes somos
          </p>
          <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
            Nuestra Orden
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/70">
            El {nombre}
            {numero ? ` N° ${numero}` : ""} trabaja en el Oriente de {oriente} bajo
            el Rito Escocés Antiguo y Aceptado, custodiando los grados IV al XXXIII,
            dedicado al estudio, la virtud y la fraternidad.
          </p>
        </div>
      </header>

      {/* Qué es la masonería */}
      <section className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-4 flex items-center gap-2 text-gold">
          <BookOpenText className="size-5" />
          <span className="text-xs uppercase tracking-[0.3em]">
            La Orden
          </span>
        </div>
        <h2 className="font-serif text-3xl font-semibold text-white">
          ¿Qué es la Masonería?
        </h2>
        <div className="mt-6 space-y-4 text-white/75">
          <p className="leading-relaxed">
            La Francmasonería es una institución esencialmente filosófica,
            filantrópica y progresista. No es una religión ni un partido político,
            sino una escuela de formación moral que, mediante el simbolismo de los
            antiguos constructores, propone a cada Hermano un camino de
            perfeccionamiento interior.
          </p>
          <p className="leading-relaxed">
            Sus miembros se reúnen en Logia, taller donde se cultiva el respeto, la
            tolerancia y el amor fraternal. Allí, valiéndose de herramientas
            simbólicas —la escuadra, el compás, el cincel y el mazo— el masón
            aprende a pulir la piedra bruta de sus imperfecciones para contribuir,
            con su ejemplo, al progreso de la humanidad.
          </p>
        </div>
      </section>

      {/* Valores */}
      <section className="border-y border-white/10 bg-black/15">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="mb-2 text-center font-serif text-3xl font-semibold text-white">
            Nuestros valores
          </h2>
          <p className="mx-auto mb-10 max-w-xl text-center text-sm text-white/60">
            Tres principios resumen el ideal que guía nuestros trabajos.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            {VALORES.map((v) => (
              <div
                key={v.titulo}
                className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-7 text-center"
              >
                <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full border border-gold/40 text-gold">
                  <v.icon className="size-6" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-gold">
                  {v.titulo}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  {v.texto}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Historia */}
      <section className="mx-auto max-w-3xl px-6 py-16">
        <h2 className="font-serif text-3xl font-semibold text-white">
          Nuestra historia
        </h2>
        <div className="mt-6 space-y-4 text-white/75">
          <p className="leading-relaxed">
            El {nombre}
            {numero ? ` N° ${numero}` : ""} fue erigido
            {fundacion ? ` el ${formatFecha(fundacion)}` : ""} en el Oriente de
            {" "}
            {oriente}, congregando a un grupo de Hermanos animados por el deseo de
            difundir la luz del conocimiento y servir a su comunidad.
          </p>
          <p className="leading-relaxed">
            Desde entonces, nuestras columnas han visto pasar generaciones de
            Aprendices, Compañeros y Maestros que, tenida tras tenida, han sostenido
            con dignidad la cadena de unión y el compromiso con los principios de la
            Orden.
          </p>
        </div>

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-5">
            <dt className="text-xs uppercase tracking-wide text-white/45">
              Oriente
            </dt>
            <dd className="mt-1 font-medium text-white">{oriente}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-5">
            <dt className="text-xs uppercase tracking-wide text-white/45">
              Rito
            </dt>
            <dd className="mt-1 font-medium text-white">{rito}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-5">
            <dt className="text-xs uppercase tracking-wide text-white/45">
              Fundación
            </dt>
            <dd className="mt-1 font-medium text-white">
              {fundacion ? formatFecha(fundacion) : "—"}
            </dd>
          </div>
        </dl>

        {potencia ? (
          <p className="mt-6 text-sm text-white/50">
            Trabajamos en regularidad bajo los auspicios de la {potencia}.
          </p>
        ) : null}
      </section>

      {/* Principios */}
      <section className="border-y border-white/10 bg-black/15">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="mb-10 text-center font-serif text-3xl font-semibold text-white">
            Cómo trabajamos
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {PRINCIPIOS.map((p) => (
              <div
                key={p.titulo}
                className="rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-7"
              >
                <div className="mb-4 flex size-11 items-center justify-center rounded-full border border-gold/40 text-gold">
                  <p.icon className="size-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-white">
                  {p.titulo}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  {p.texto}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h2 className="font-serif text-2xl font-semibold text-white">
          ¿Desea conocernos?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/65">
          Si comparte nuestros valores y siente la inquietud de tocar a las puertas
          del Templo, escríbanos. Toda consulta será tratada con la discreción que
          la Orden merece.
        </p>
        <Link
          href="/contacto"
          className="mt-6 inline-flex items-center gap-2 rounded-[var(--radius)] bg-gold px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-gold-soft"
        >
          Ponerse en contacto
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
