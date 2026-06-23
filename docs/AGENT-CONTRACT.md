# Contrato de construcción — Taller (LEER ANTES DE ESCRIBIR CÓDIGO)

Proyecto: **Taller**, SaaS de gestión masónica (REAA simbólico 1°–3°) para la
Resp∴ Log∴ "Luz del Oriente" N° 7, Oriente de Santa Cruz de la Sierra, Bolivia.

Stack: **Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + Tailwind v4 + Supabase**.
Idioma de toda la UI: **español (Bolivia)**. Moneda: **bolivianos (Bs)**. Tono: digno, sobrio, "templo".

## Reglas de oro

1. **Datos SOLO vía el repo genérico** `import { repo } from "@/lib/data/repo"`.
   - `repo.list("miembro", { estado: "activo" })`, `repo.get("tenida", id)`,
     `repo.insert(...)`, `repo.update(...)`, `repo.remove(...)`.
   - NUNCA importes Supabase directamente en páginas/componentes. El repo ya conmuta
     entre MODO DEMO (datos en memoria) y Supabase real. Tu código debe funcionar en demo.
2. **Tipos** desde `@/lib/types` (Miembro, Tenida, Obolo, … + enums + *_LABEL + CARGOS).
3. **UI** desde `@/components/ui` (Button, ButtonLink, Card*, Badge, Table/THead/TBody/TR/TH/TD,
   Input, Textarea, Select, Field, Label, Avatar, PageHeader, StatCard, EmptyState, Dialog, Tabs).
4. **Formato** desde `@/lib/format` (formatBs, formatFecha, formatFechaHora, gradoLabel,
   gradoAbrev, nombreCompleto, iniciales, formatPeriodo).
5. **Auth/permisos** desde `@/lib/auth` (getProfile, currentLogiaId, currentRol, puedeEscribir).
6. Iconos: `lucide-react`. Fechas: `date-fns`. Validación: `zod`. PDF: `@react-pdf/renderer`.
   **NO instales dependencias nuevas** — todo lo necesario ya está instalado.

## Convenciones Next.js 16 (¡importante, hay breaking changes!)

- Las páginas son **Server Components async** por defecto. Hacen `await repo.list(...)` y renderizan.
- `params` y `searchParams` son **Promesas**: `export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; }`.
- `cookies()` / `headers()` son **async** (ya resuelto en `@/lib/supabase/server`).
- Mutaciones = **Server Actions**: archivo `actions.ts` en tu carpeta con `"use server"` arriba.
  Cada acción: valida con zod, llama `repo.*`, y `revalidatePath("/tu-ruta")`. Devuelve estado para `useActionState` si aplica.
- Interactividad (onClick, useState) = componente `"use client"` dentro de tu carpeta.
- Server Actions son endpoints POST públicos: **verifica permisos** con `puedeEscribir("seccion")` dentro de cada acción de escritura.

## Propiedad de archivos (NO toques lo ajeno)

Cada agente escribe **solo dentro de su carpeta asignada**. Archivos COMPARTIDOS prohibidos de editar:
`src/lib/types.ts`, `src/lib/nav.ts`, `src/lib/format.ts`, `src/lib/config.ts`,
`src/lib/data/*`, `src/lib/auth.ts`, `src/lib/supabase/*`, `src/components/ui/index.tsx`,
`src/components/app-shell.tsx`, `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `src/app/globals.css`.
Si necesitas un componente nuevo, créalo DENTRO de tu carpeta de módulo.

## Patrón de página de módulo (ejemplo)

```tsx
// src/app/(app)/<modulo>/page.tsx
import { repo } from "@/lib/data/repo";
import { PageHeader, Card, Table, THead, TBody, TR, TH, TD, Badge } from "@/components/ui";
import { formatFecha } from "@/lib/format";
import type { Tenida } from "@/lib/types";

export default async function Page() {
  const items = await repo.list<Tenida>("tenida");
  return (
    <>
      <PageHeader title="Tenidas" subtitle="Sesiones del Taller" />
      <Card>{/* tabla */}</Card>
    </>
  );
}
```

## Calidad

- Debe **typecheckear** (`npx tsc --noEmit`) y verse bien en móvil y escritorio.
- Estados vacíos con `<EmptyState/>`. Nada de texto en inglés. Nada de `console.log` de relleno.
- Realista para una logia real: grados, óbolos en Bs, tenidas, planchas, tronco de beneficencia.
