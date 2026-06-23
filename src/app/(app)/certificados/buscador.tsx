"use client";

/**
 * Buscador de la lista de certificados. Cliente: actualiza el parámetro de
 * búsqueda `?q=` en la URL (sin recargar la página) para que el Server
 * Component vuelva a filtrar con `buscarCertificados` de logic.ts.
 */
import { useState, useTransition, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui";

export function BuscadorCertificados({
  defaultValue,
  total,
  mostrados,
}: {
  defaultValue: string;
  total: number;
  mostrados: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [valor, setValor] = useState(defaultValue);
  const [pending, startTransition] = useTransition();

  // Mantiene el campo en sincronía si cambian los params desde fuera.
  useEffect(() => {
    setValor(defaultValue);
  }, [defaultValue]);

  function aplicar(termino: string) {
    const q = termino.trim();
    const url = q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname;
    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    aplicar(valor);
  }

  const filtrando = defaultValue.trim().length > 0;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          type="search"
          name="q"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="Buscar por código, hermano, título o tipo…"
          aria-label="Buscar certificados"
          className="pl-9 pr-9"
        />
        {valor ? (
          <button
            type="button"
            onClick={() => {
              setValor("");
              aplicar("");
            }}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      <p className="text-xs text-muted">
        {pending
          ? "Buscando…"
          : filtrando
          ? `Mostrando ${mostrados} de ${total} certificado${total === 1 ? "" : "s"}.`
          : `${total} certificado${total === 1 ? "" : "s"} emitido${
              total === 1 ? "" : "s"
            }.`}
      </p>
    </form>
  );
}
