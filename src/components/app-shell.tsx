"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, CalendarDays, CalendarRange, ClipboardCheck, FileText,
  Coins, Wallet, ScrollText, Award, MessageCircle, Newspaper, BarChart3,
  Settings, UserCircle, Building2, TrendingUp, Menu, X, type LucideIcon,
} from "lucide-react";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Users, CalendarDays, CalendarRange, ClipboardCheck, FileText,
  Coins, Wallet, ScrollText, Award, MessageCircle, Newspaper, BarChart3, Settings, UserCircle,
  Building2, TrendingUp,
};

/** Control de accesibilidad: alterna texto grande en toda la app (persistente). */
function TextoGrandeToggle() {
  const [grande, setGrande] = React.useState(false);

  React.useEffect(() => {
    const guardado = localStorage.getItem("taller:texto-grande") === "1";
    setGrande(guardado);
    document.documentElement.classList.toggle("texto-grande", guardado);
  }, []);

  function alternar() {
    const nuevo = !grande;
    setGrande(nuevo);
    document.documentElement.classList.toggle("texto-grande", nuevo);
    localStorage.setItem("taller:texto-grande", nuevo ? "1" : "0");
  }

  return (
    <button
      onClick={alternar}
      aria-pressed={grande}
      aria-label={grande ? "Usar texto normal" : "Usar texto grande"}
      title={grande ? "Texto normal" : "Texto grande"}
      className={cn(
        "flex h-11 items-center gap-1.5 rounded-[var(--radius)] border px-3 font-semibold transition-colors",
        grande
          ? "border-gold bg-gold/15 text-midnight"
          : "border-border text-muted hover:bg-black/5 hover:text-foreground"
      )}
    >
      <span className="text-sm">A</span>
      <span className="text-lg">A</span>
    </button>
  );
}

export function AppShell({
  children,
  logiaNombre,
  usuario,
  rol,
}: {
  children: React.ReactNode;
  logiaNombre: string;
  usuario: string;
  rol: string;
}) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[284px_1fr]">
      {/* Sidebar */}
      <aside
        className={cn(
          "bg-templo emblema-fondo fixed inset-y-0 left-0 z-40 w-[284px] -translate-x-full overflow-y-auto text-white/90 transition-transform lg:static lg:translate-x-0",
          open && "translate-x-0"
        )}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-gold/50 text-2xl text-gold shadow-[0_0_24px_-6px_rgba(200,169,81,0.5)]">
            ⟁
          </div>
          <div className="leading-tight">
            <p className="font-display text-2xl font-semibold tracking-wide text-gold">Taller</p>
            <p className="truncate text-sm text-white/65">{logiaNombre}</p>
          </div>
        </div>

        <nav className="px-3 py-5">
          {NAV.map((section) => (
            <div key={section.titulo} className="mb-6">
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold/70">
                {section.titulo}
              </p>
              {section.items.map((item) => {
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "mb-1 flex min-h-11 items-center gap-3 rounded-lg border-l-[3px] px-3 py-2.5 text-base transition-colors",
                      active
                        ? "border-gold bg-white/12 font-semibold text-gold"
                        : "border-transparent text-white/80 hover:bg-white/6 hover:text-white"
                    )}
                  >
                    <Icon size={20} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Main */}
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 py-3.5 backdrop-blur lg:px-8">
          <button
            className="flex h-11 w-11 items-center justify-center lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menú"
          >
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <TextoGrandeToggle />
            <div className="text-right leading-tight">
              <p className="font-medium text-foreground">{usuario}</p>
              <p className="text-sm text-muted">{rol}</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-midnight text-sm font-semibold text-gold">
              {usuario.split(" ").slice(0, 2).map((p) => p[0]).join("")}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
