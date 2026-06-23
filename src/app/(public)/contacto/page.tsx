/**
 * Página de contacto pública — datos de la logia y formulario de consulta.
 * Server Component async para los datos; el formulario es un componente cliente.
 */
import type { Metadata } from "next";
import { MapPin, Mail, Clock, ShieldCheck, Triangle } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { LOGIA_ID } from "@/lib/data/seed";
import type { Logia } from "@/lib/types";
import { ContactoForm } from "./contacto-form";

export const dynamic = "force-dynamic";

const DESC_CONTACTO =
  "Póngase en contacto con la Logia. Toda consulta es tratada con absoluta discreción.";

export const metadata: Metadata = {
  title: "Contacto",
  description: DESC_CONTACTO,
  openGraph: {
    type: "website",
    locale: "es_BO",
    title: "Contacto",
    description: DESC_CONTACTO,
  },
};

export default async function ContactoPage() {
  const logia = await repo.get<Logia>("logia", LOGIA_ID);
  const nombre = logia?.nombre ?? "Luz del Oriente";
  const numero = logia?.numero ?? null;
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";
  const correo = "secretaria@luzdeloriente.bo";

  const datos = [
    {
      icon: MapPin,
      titulo: "Oriente",
      texto: `${oriente}, Bolivia`,
    },
    {
      icon: Mail,
      titulo: "Correo",
      texto: correo,
    },
    {
      icon: Clock,
      titulo: "Tenidas ordinarias",
      texto: "Primer y tercer jueves de cada mes, 20:00 h",
    },
  ];

  return (
    <div>
      {/* Encabezado */}
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center sm:py-20">
          <div className="mb-3 flex items-center justify-center gap-2 text-gold">
            <Mail className="size-5" />
            <span className="text-xs uppercase tracking-[0.3em]">Contacto</span>
          </div>
          <h1 className="font-serif text-4xl font-semibold text-white sm:text-5xl">
            Escríbanos
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-white/70">
            ¿Tiene preguntas sobre la Orden o desea solicitar información para
            tocar a las puertas del Templo? Estamos para servirle con franqueza y
            discreción.
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-14 lg:grid-cols-[1fr_1.2fr]">
        {/* Columna de datos */}
        <aside className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-white">
              Resp∴ Log∴ {nombre}
              {numero ? ` N° ${numero}` : ""}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              Atendemos las consultas del mundo profano a través del Secretario de
              la Logia.
            </p>
          </div>

          <ul className="space-y-4">
            {datos.map((d) => (
              <li
                key={d.titulo}
                className="flex items-start gap-3 rounded-[var(--radius)] border border-white/10 bg-white/[0.03] p-4"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold">
                  <d.icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-wide text-white/45">
                    {d.titulo}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-white">
                    {d.texto}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-3 rounded-[var(--radius)] border border-gold/25 bg-gold/[0.06] p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold" />
            <p className="text-sm leading-relaxed text-white/75">
              Garantizamos la confidencialidad de todo cuanto nos confíe. Su
              consulta no le compromete a nada.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/40">
            <Triangle className="size-3.5 text-gold/60" />
            <span>Ordo ab Chao · {oriente}</span>
          </div>
        </aside>

        {/* Columna del formulario */}
        <div className="rounded-[var(--radius)] border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <h2 className="mb-1 font-serif text-2xl font-semibold text-white">
            Envíe su mensaje
          </h2>
          <p className="mb-6 text-sm text-white/60">
            Complete el formulario y nos pondremos en contacto con usted.
          </p>
          <ContactoForm />
        </div>
      </div>
    </div>
  );
}
