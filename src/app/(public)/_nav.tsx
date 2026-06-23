"use client";

/**
 * Navegación pública del portal (header). Cliente: resalta el enlace activo y
 * gestiona el menú móvil. Vive dentro del módulo portal-publico.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/noticias", label: "Noticias" },
  { href: "/contacto", label: "Contacto" },
];

function activo(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicNav() {
  const pathname = usePathname() ?? "/";
  const [abierto, setAbierto] = React.useState(false);

  return (
    <nav className="flex items-center gap-1">
      {/* Escritorio */}
      <ul className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className={cn(
                "rounded-[var(--radius)] px-3 py-2 text-sm font-medium transition-colors",
                activo(pathname, l.href)
                  ? "text-gold"
                  : "text-white/70 hover:text-white"
              )}
            >
              {l.label}
            </Link>
          </li>
        ))}
        <li className="ml-2">
          <Link
            href="/login"
            className="rounded-[var(--radius)] border border-gold/40 px-3.5 py-2 text-sm font-medium text-gold transition-colors hover:bg-gold/10"
          >
            Acceso de Hermanos
          </Link>
        </li>
      </ul>

      {/* Móvil */}
      <button
        type="button"
        aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className="inline-flex size-10 items-center justify-center rounded-[var(--radius)] text-white/80 hover:bg-white/10 md:hidden"
      >
        {abierto ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {abierto ? (
        <div className="absolute inset-x-0 top-full z-50 border-b border-white/10 bg-[var(--midnight)] shadow-xl md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col px-6 py-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setAbierto(false)}
                  className={cn(
                    "block rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors",
                    activo(pathname, l.href)
                      ? "bg-white/5 text-gold"
                      : "text-white/75 hover:bg-white/5 hover:text-white"
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-white/10 pt-2">
              <Link
                href="/login"
                onClick={() => setAbierto(false)}
                className="block rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium text-gold hover:bg-gold/10"
              >
                Acceso de Hermanos
              </Link>
            </li>
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
