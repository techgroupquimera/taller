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
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar */}
      <aside
        className={cn(
          "bg-templo fixed inset-y-0 left-0 z-40 w-[260px] -translate-x-full overflow-y-auto text-white/90 transition-transform lg:static lg:translate-x-0",
          open && "translate-x-0"
        )}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold/40 text-gold">
            <span className="text-lg">⟁</span>
          </div>
          <div className="leading-tight">
            <p className="font-serif text-lg font-semibold text-gold">Taller</p>
            <p className="truncate text-xs text-white/60">{logiaNombre}</p>
          </div>
        </div>

        <nav className="px-3 pb-8">
          {NAV.map((section) => (
            <div key={section.titulo} className="mb-5">
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/40">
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
                    className={cn(
                      "mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-white/10 text-gold"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon size={17} />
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
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menú">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <p className="text-sm font-medium text-foreground">{usuario}</p>
              <p className="text-xs text-muted">{rol}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-midnight text-xs font-semibold text-gold">
              {usuario.split(" ").slice(0, 2).map((p) => p[0]).join("")}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
