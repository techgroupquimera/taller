/**
 * Navegación lateral. Archivo "fuente de verdad" de las rutas del panel.
 * Los nombres de icono corresponden a lucide-react (ver app-shell.tsx).
 */
export interface NavItem {
  href: string;
  label: string;
  icon: string;
}
export interface NavSection {
  titulo: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    titulo: "Resumen",
    items: [
      { href: "/dashboard", label: "Tablero", icon: "LayoutDashboard" },
      { href: "/calendario", label: "Calendario", icon: "CalendarRange" },
    ],
  },
  {
    titulo: "Cuerpo Masónico",
    items: [
      { href: "/cuerpos", label: "Supremo Consejo", icon: "Building2" },
      { href: "/cuadro", label: "Cuadro de HH∴", icon: "Users" },
      { href: "/promociones", label: "Promociones", icon: "TrendingUp" },
    ],
  },
  {
    titulo: "Secretaría",
    items: [
      { href: "/tenidas", label: "Tenidas", icon: "CalendarDays" },
      { href: "/asistencias", label: "Asistencias", icon: "ClipboardCheck" },
      { href: "/actas", label: "Actas", icon: "FileText" },
    ],
  },
  {
    titulo: "Tesorería",
    items: [
      { href: "/obolos", label: "Óbolos", icon: "Coins" },
      { href: "/tesoreria", label: "Tesorería", icon: "Wallet" },
    ],
  },
  {
    titulo: "Trabajos",
    items: [
      { href: "/trabajos", label: "Planchas", icon: "ScrollText" },
      { href: "/certificados", label: "Certificados", icon: "Award" },
    ],
  },
  {
    titulo: "Comunicación",
    items: [
      { href: "/recordatorios", label: "Recordatorios", icon: "MessageCircle" },
      { href: "/blog", label: "Blog", icon: "Newspaper" },
    ],
  },
  {
    titulo: "Sistema",
    items: [
      { href: "/reportes", label: "Reportes", icon: "BarChart3" },
      { href: "/config", label: "Configuración", icon: "Settings" },
      { href: "/perfil", label: "Mi perfil", icon: "UserCircle" },
    ],
  },
];
