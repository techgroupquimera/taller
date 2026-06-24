# Contexto para agentes — Build del escocismo (Taller → Supremo Consejo IV–XXXIII)

Proyecto: `C:\Users\user Xe\Desktop\TECHAGENTS 1.0\taller` (Next.js 16 App Router + React 19 + Tailwind v4 + Supabase). Rama actual: `escocismo`. App de gestión masónica del **Supremo Consejo Masónico de Santa Cruz**.

## LEER PRIMERO (obligatorio)
- `docs/AGENT-CONTRACT.md` — reglas de oro y patrón de módulo. RESPETAR.
- `docs/IMPLEMENTACION-CLIENTE.txt` — datos reales del cliente (cuerpos, cargos, hoja de vida, actas, requisitos).
- Mira un módulo existente como plantilla antes de escribir (p.ej. `src/app/(app)/cuadro/`).

## FUNDACIONES YA HECHAS (no reescribir, solo usar)
- Tipos nuevos en `@/lib/types`: `Cuerpo, Taller, MiembroTaller, MiembroFicha, MiembroHijo, MiembroEstudio, RegistroSimbolismo, CargoSimbolismo, RegistroYork, CargoYork, RegistroEscocismo, CargoEscocismo, Balaustrada, CargoCuerpo, CuestionarioLiturgico`. `Miembro` tiene `codigo_masonico`, `cuerpo_id`, `tratamiento`. `Tenida/Plancha/Oficio/Acta` tienen `cuerpo_id`/`taller_id` (acta además `grado`). Labels `GRADO_LABEL`/`GRADO_ABREV` cubren 1..33. `GRADOS_CON_ACTA`, `NIVEL_ESTUDIO_LABEL`, `CUERPOS_YORK`, `PREGUNTAS_INSPECTOR`, `ESTADO_CUESTIONARIO_LABEL`.
- `@/lib/grados` (PURO): `GRADOS_ESCOCISMO`, `puedeVerGrado(gM,gDoc)`, `visiblePorGrado(items,gMax)`, `ocultosPorGrado`, `gradoRomano(n)`, `gradoCompleto(n)`.
- `@/lib/grados-server` (server-only): `gradoUsuario()` → grado del usuario logueado (admin/venerable → 33).
- `@/lib/promocion` (PURO): `REQUISITOS`, `SECUENCIA_ESCOCISMO`, `gradoSiguiente(g)`, `evaluarElegibilidad(historial)` → `{gradoActual,gradoSiguiente,elegible,descripcion,chequeos[],faltantes[]}`. `HistorialMiembro = {grado,mesesEnGradoActual,asistenciasContadas,balaustradasContadas,tieneOficialidad}`.
- Tablas demo (repo): `cuerpo, taller, miembro_taller, miembro_ficha, miembro_hijo, miembro_estudio, registro_simbolismo, cargo_simbolismo, registro_york, cargo_york, registro_escocismo, cargo_escocismo, balaustrada, cargo_cuerpo, cuestionario_liturgico` (+ las originales). Seed con el Supremo Consejo (8 cuerpos, 13 talleres, 8 miembros, H∴ Oscar Franco `m_franco` código `SCMSC-B 1109` con hoja de vida completa).
- Navegación `@/lib/nav` ya tiene sección "Cuerpo Masónico" → `/cuerpos`, `/cuadro`, `/promociones`. Iconos `Building2`,`TrendingUp` registrados en `app-shell.tsx`.

## REGLAS DE ORO (del contrato)
- Datos SOLO vía `repo` de `@/lib/data/repo`: `repo.list("tabla",{filtro})`, `repo.get`, `repo.insert`, `repo.update`, `repo.remove`. El filtro es por IGUALDAD; el filtro por grado (`<=`) se hace en `logic.ts` con `visiblePorGrado` tras `repo.list`.
- UI SOLO desde `@/components/ui` (Button, ButtonLink, Card+CardHeader/Title/Description/Content/Footer, Badge[tone], Table+THead/TBody/TR/TH/TD, Label, Input, Textarea, Select, Field, Avatar, PageHeader, StatCard, EmptyState, Tabs). Formato desde `@/lib/format` (formatBs, formatFecha, gradoLabel, gradoAbrev, nombreCompleto, iniciales). Iconos lucide-react. NO instalar dependencias.
- Next 16: `page.tsx` = Server Component async; `params`/`searchParams` son Promesas (`const {id} = await params`). Mutaciones en `actions.ts` con `"use server"`, validar con zod + `puedeEscribir("seccion")` de `@/lib/auth` + `revalidatePath`. Interactividad en componentes `"use client"`.
- `logic.ts` = funciones PURAS testeables. Cero texto en inglés en la UI. Estados vacíos con `<EmptyState/>`.
- Si agregás un icono nuevo a `nav.ts`, registralo también en el whitelist `ICONS` de `src/components/app-shell.tsx`.

## Estructura del Supremo Consejo (cuerpos → grado tope → talleres)
1. Logia de Perfección (IV-XIV) → Lealtad N°1, Libertad N°2, Fortaleza N°6, Unidad N°12, Honor y Virtud Ñandereko N°13
2. Capítulo Rosacruz (XVIII) → Estrella de Grigota N°1, Unión y Armonía N°7
3. Tribunal del Tabernáculo (XXIV) → Arcadia N°1
4. Caballeros del Sol (XXVIII) → Sol Invictus N°1
5. Areópago Kadosh (XXX) → Paititi N°1
6. Soberano Tribunal (XXXI) → Osiris N°1
7. Consistorio (XXXII) → Lucero del Alba N°2
8. Supremo Consejo (XXXIII) → Santo Imperio

## Acceso por grado (clave)
Un miembro de grado G ve/asiste tenidas, actas y planchas de grado ≤ G. En cada listado de esos módulos: filtrar con `visiblePorGrado(items, await gradoUsuario())` y, si hay ocultos, mostrar aviso "N de grados superiores no visibles". Marcar el grado de cada item con `<Badge tone="gold">{gradoAbrev(grado)}</Badge>`.

## Calidad de cierre
Tu código debe typecheckear. Verificá tus archivos con `npx tsc --noEmit` si podés. No rompas los tests existentes. Mantené el estilo sobrio (azul medianoche + oro) y español correcto con acentos.
