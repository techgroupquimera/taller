/**
 * Página PÚBLICA de verificación de certificados (fuera del panel).
 * Valida un certificado por su código y muestra si es auténtico.
 * Server Component async: busca el código vía repo y renderiza el veredicto.
 *
 * No requiere sesión: cualquiera con el código puede comprobar la autenticidad.
 */
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  Award,
  CalendarDays,
  FileText,
} from "lucide-react";
import { repo } from "@/lib/data/repo";
import { formatFecha, nombreCompleto, gradoAbrev, gradoLabel } from "@/lib/format";
import type { Certificado, Logia, Miembro } from "@/lib/types";

export const dynamic = "force-dynamic";

const TIPO_LABEL: Record<Certificado["tipo"], string> = {
  presencia: "Certificado de presencia",
  grado: "Certificado de grado",
  aniversario: "Certificado de aniversario",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  return {
    title: `Verificación · ${decodeURIComponent(codigo)}`,
    description: "Verificación pública de autenticidad de certificados del Taller.",
  };
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-midnight px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-6 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-gold/80">
            Oriente de Santa Cruz de la Sierra
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-white">
            Verificación de certificados
          </h1>
        </div>
        <div className="rounded-[var(--radius)] border border-gold/30 bg-surface p-1 shadow-2xl">
          <div className="rounded-[calc(var(--radius)-2px)] border border-border p-6 sm:p-8">
            {children}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-white/50">
          Taller — Gestión Masónica · Resp∴ Log∴ Luz del Oriente N° 7
        </p>
      </div>
    </main>
  );
}

export default async function VerificarPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo: raw } = await params;
  const codigo = decodeURIComponent(raw).trim().toUpperCase();

  const todos = await repo.list<Certificado>("certificado");
  const certificado = todos.find((c) => c.codigo.toUpperCase() === codigo) ?? null;

  if (!certificado) {
    return (
      <Marco>
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-danger/10">
            <ShieldAlert className="size-8 text-danger" />
          </div>
          <h2 className="text-xl font-bold text-midnight">
            Certificado no reconocido
          </h2>
          <p className="mt-2 text-sm text-muted">
            No existe ningún certificado emitido con el código{" "}
            <span className="font-mono font-semibold text-midnight">{codigo}</span>.
            Verifique que lo haya transcrito correctamente, tal como figura al pie
            del diploma.
          </p>
          <p className="mt-4 rounded-[var(--radius)] border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
            Si recibió este documento como auténtico, contacte a la Secretaría del
            Taller antes de darlo por válido.
          </p>
        </div>
      </Marco>
    );
  }

  const [miembro, logia] = await Promise.all([
    repo.get<Miembro>("miembro", certificado.miembro_id),
    repo.get<Logia>("logia", certificado.logia_id),
  ]);

  const nombre = miembro ? nombreCompleto(miembro) : "Hermano del Taller";
  const nombreLogia = logia?.nombre ?? "Luz del Oriente";
  const numero = logia?.numero ?? 7;
  const oriente = logia?.oriente ?? "Santa Cruz de la Sierra";

  return (
    <Marco>
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-success/10">
          <ShieldCheck className="size-8 text-success" />
        </div>
        <span className="inline-flex items-center rounded-full bg-success/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-success">
          Certificado auténtico
        </span>
        <p className="mt-3 text-sm text-muted">
          El siguiente certificado fue emitido y consta en los registros de la
          Resp∴ Log∴ {nombreLogia} N° {numero}.
        </p>
      </div>

      <div className="mt-6 rounded-[var(--radius)] border border-border bg-surface-2/40 p-5">
        <dl className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 size-4 shrink-0 text-gold" />
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Hermano
              </dt>
              <dd className="font-semibold text-midnight">
                {nombre}
                {miembro ? (
                  <span className="ml-2 font-normal text-muted">
                    {gradoAbrev(miembro.grado)} · {gradoLabel(miembro.grado)}
                  </span>
                ) : null}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 size-4 shrink-0 text-gold" />
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Documento
              </dt>
              <dd className="font-medium text-foreground">
                {certificado.titulo}
                <span className="ml-2 text-muted">
                  ({TIPO_LABEL[certificado.tipo]})
                </span>
              </dd>
              {certificado.descripcion ? (
                <dd className="mt-1 text-muted">{certificado.descripcion}</dd>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold" />
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                Emitido
              </dt>
              <dd className="font-medium text-foreground">
                {formatFecha(certificado.emitido)} · Oriente de {oriente}
              </dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-col items-center gap-1 border-t border-border pt-5 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">
          Código de verificación
        </p>
        <p className="font-mono text-lg font-bold tracking-wider text-midnight">
          {certificado.codigo}
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-muted">
        ¿Necesita el documento original?{" "}
        <Link
          href={`/certificados/${certificado.id}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-midnight underline hover:text-gold"
        >
          Ver el diploma en PDF
        </Link>
        .
      </p>
    </Marco>
  );
}
