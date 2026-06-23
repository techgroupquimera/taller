# Taller

**Gestión masónica para el Rito Escocés Antiguo y Aceptado (REAA, grados simbólicos 1°–3°).**
Construido para la Resp∴ Log∴ "Luz del Oriente" N° 7, Oriente de Santa Cruz de la Sierra, Bolivia.

Taller ordena la administración de una logia con la discreción que la Orden merece: cuadro
lógico, tenidas, asistencias, óbolos y tesorería (con Tronco de Beneficencia), trabajos,
actas, certificados, recordatorios por WhatsApp, portal público y reportes — todo en español
de Bolivia y moneda en bolivianos (Bs).

> **Para empezar en 30 segundos:** `npm install && npm run dev` → abre
> [http://localhost:3000](http://localhost:3000). Arranca en **MODO DEMO** con datos de
> ejemplo reales, **sin necesidad de ninguna clave ni base de datos**.

---

## Índice

- [¿Qué es Taller?](#qué-es-taller)
- [Módulos](#módulos)
- [Stack tecnológico](#stack-tecnológico)
- [Modo Demo](#modo-demo-sin-keys)
- [Estructura de carpetas](#estructura-de-carpetas)
- [Cómo pasar a producción (real)](#cómo-pasar-a-producción-real)
- [Roles y permisos](#roles-y-permisos)

---

## ¿Qué es Taller?

Una sola herramienta para que la Secretaría, la Tesorería y el Venerable Maestro lleven la
vida administrativa del Taller sin planillas dispersas ni cuadernos sueltos:

- **Para el Secretario:** el cuadro lógico al día, tenidas convocadas, asistencias tomadas,
  actas redactadas (con ayuda de IA) y certificados emitidos en PDF.
- **Para el Tesorero:** óbolos (capitaciones) controlados HH∴ por HH∴, libro de caja con
  ingresos y egresos, y el **Tronco de Beneficencia** ("Tronco de la Viuda") separado del
  resto del movimiento.
- **Para el Venerable Maestro:** una vista de conjunto — tablero, calendario y reportes —
  para gobernar el Taller con datos a la mano.
- **Para todo Hermano:** un portal público sobrio (noticias, historia, contacto) y la
  posibilidad de consultar su propio estado.

Cada logia es un inquilino aislado (multi-tenant): los datos se filtran por `logia_id` y, en
producción, Supabase RLS garantiza que una logia jamás vea los datos de otra.

---

## Módulos

La navegación del panel (`src/lib/nav.ts`) está organizada por oficios. Todos los módulos
están **implementados y navegables hoy** en modo demo.

### Resumen
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Tablero** | `/dashboard` | Indicadores del Taller: HH∴ activos, próxima tenida, óbolos al día / en mora, saldo de caja y del Tronco de Beneficencia. |
| **Calendario** | `/calendario` | Tenidas programadas y realizadas en vista de calendario, por grado y tipo. |

### Secretaría
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Cuadro lógico** | `/cuadro` | Padrón de HH∴: grado (Apr∴/Comp∴/M∴M∴), estado (activo, en sueños, plancha de quite, honorario, etc.), oficios del período y datos de contacto. Alta, edición y ficha individual. |
| **Tenidas** | `/tenidas` | Sesiones del Taller: ordinarias, extraordinarias, blancas, magnas, fúnebres y de aniversario; grado de trabajo, lugar y orden del día. Alta y edición. |
| **Asistencias** | `/asistencias` | Toma de asistencia por tenida (presente / ausente / justificado), incluyendo QQ∴ HH∴ visitantes de otras logias. |
| **Actas** | `/actas` | Redacción y aprobación de actas de tenida. Flujo borrador → revisión → aprobada. Preparado para **transcripción y redacción asistida por IA** desde audio. |

### Tesorería
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Óbolos** | `/obolos` | Capitaciones por período y HH∴: pendiente, pagado, en mora, exento. Registro de pago (fecha y método). |
| **Tesorería** | `/tesoreria` | Libro de caja: ingresos y egresos por categoría (Capitación, Alquiler, Ágape…), con el **Tronco de Beneficencia** contabilizado aparte. |

### Trabajos
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Planchas (Trabajos)** | `/trabajos` | Planchas de arquitectura por HH∴: título, tema, grado, resumen y estado (borrador, presentada, aprobada, archivada); vínculo a la tenida en que se leyeron. |
| **Certificados** | `/certificados` | Emisión de certificados (de presencia, de grado, de aniversario) en **PDF** con código de verificación único, validable en el portal público. |

### Comunicación
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Recordatorios** | `/recordatorios` | Avisos fraternales por **WhatsApp**: capitación pendiente y citaciones a tenida. Programación y estado de envío (pendiente / enviado / error). |
| **Blog / Portal** | `/blog` | Redacción de noticias y artículos; los marcados como públicos aparecen en el **portal público** (`/noticias`, `/nosotros`, `/contacto`). |

### Sistema
| Módulo | Ruta | Qué hace |
| --- | --- | --- |
| **Reportes** | `/reportes` | Reportes de asistencia, membresía, morosos y tesorería para la rendición de cuentas. |
| **Configuración** | `/config` | Datos de la logia: nombre, número, oriente, valle, rito, potencia, lema y marca. |
| **Mi perfil** | `/perfil` | Datos del HH∴ con sesión iniciada, su grado y su rol en el sistema. |

### Portal público y verificación (fuera del panel)
| Ruta | Qué hace |
| --- | --- |
| `/noticias`, `/nosotros`, `/contacto` | Cara pública sobria del Taller para profanos e interesados. |
| `/verificar/[codigo]` | Validación pública de la autenticidad de un certificado por su código. |
| `/login` | Inicio de sesión (activo solo con Supabase configurado; en demo se omite). |

---

## Stack tecnológico

- **Next.js 16** (App Router + Turbopack) — páginas como Server Components async; mutaciones
  como Server Actions.
- **React 19** + **TypeScript**.
- **Tailwind CSS v4** — estética "templo" (azul medianoche + oro, sobria y digna).
- **Supabase** (`@supabase/ssr`) — Postgres + Auth + RLS por logia. En producción.
- **lucide-react** (iconos), **date-fns** (fechas), **zod** (validación de Server Actions),
  **@react-pdf/renderer** (certificados en PDF).
- **IA** (`src/lib/ia`) — transcripción y redacción de actas (OpenAI; opcional).
- **WhatsApp** (`src/lib/whatsapp`) — envío de recordatorios (Meta Cloud API o Twilio; opcional).

> **No instales dependencias nuevas.** Todo lo necesario ya está en `package.json`.

---

## Modo Demo (sin keys)

```bash
npm install
npm run dev
# → http://localhost:3000
```

Sin credenciales de Supabase, `DEMO_MODE` se activa solo (ver `src/lib/config.ts`) y la app
funciona **100 % clickeable con datos de ejemplo en memoria**: la Resp∴ Log∴ "Luz del Oriente"
N° 7 con 12 HH∴, tenidas, óbolos en Bs, planchas, un acta aprobada y movimientos de tesorería.

En modo demo:

- No hay login: entras como **administrador / Venerable** con permisos plenos.
- Las altas y ediciones funcionan **en memoria** (se pierden al reiniciar el servidor).
- Las funciones que requieren llaves externas (IA de actas, envío real de WhatsApp) quedan
  como **stub**: la interfaz existe y se ve viva, pero no llaman al servicio real hasta pegar
  las llaves.

Todo el código accede a los datos por un **repo único** (`@/lib/data/repo`) que conmuta entre
memoria (demo) y Supabase (real) sin cambiar una línea de las páginas.

---

## Estructura de carpetas

```
taller/
├─ README.md                  ← este archivo
├─ STATUS.md                  ← estado del MVP + qué pegar en .env.local (para Johnny)
├─ .env.example               ← plantilla de variables de entorno (cópiala a .env.local)
├─ docs/
│  └─ AGENT-CONTRACT.md       ← reglas de construcción del proyecto
├─ supabase/                  ← (se añade al pasar a real) migraciones y seed SQL
│  ├─ migrations/0001_init.sql
│  └─ seed.sql
└─ src/
   ├─ app/
   │  ├─ (app)/               ← panel privado (un módulo por carpeta)
   │  │  ├─ dashboard/  calendario/
   │  │  ├─ cuadro/  tenidas/  asistencias/  actas/
   │  │  ├─ obolos/  tesoreria/
   │  │  ├─ trabajos/  certificados/
   │  │  ├─ recordatorios/  blog/
   │  │  └─ reportes/  config/  perfil/
   │  ├─ (public)/            ← portal público: noticias, nosotros, contacto
   │  ├─ login/               ← inicio de sesión (Supabase)
   │  └─ verificar/[codigo]/  ← validación pública de certificados
   ├─ components/
   │  ├─ ui/                  ← UI kit compartido (Button, Card, Table, Badge…)
   │  └─ app-shell.tsx        ← layout del panel (navegación lateral)
   └─ lib/
      ├─ types.ts             ← modelo de dominio (entidades, enums, *_LABEL, CARGOS)
      ├─ nav.ts               ← navegación lateral (fuente de verdad de rutas)
      ├─ config.ts            ← config global + bandera DEMO_MODE
      ├─ auth.ts              ← sesión y matriz de permisos por sección
      ├─ format.ts            ← formato Bs, fechas, grados, nombres
      ├─ data/
      │  ├─ repo.ts           ← API única de datos (demo ↔ Supabase)
      │  └─ seed.ts           ← datos de ejemplo del modo demo
      ├─ supabase/            ← clientes Supabase (server/browser/ssr)
      ├─ ia/                  ← actas asistidas por IA (OpenAI; opcional)
      └─ whatsapp/            ← envío de recordatorios (opcional)
```

Cada módulo del panel vive en su propia carpeta y, cuando tiene mutaciones, incluye su
`actions.ts` (`"use server"`) y sus componentes `"use client"`.

---

## Cómo pasar a producción (real)

El paso a paso completo, pensado para alguien **no técnico**, está en **[STATUS.md](./STATUS.md)**.
En resumen:

1. **Base de datos (Supabase).** Crear el proyecto, correr `supabase/migrations/0001_init.sql`
   y `supabase/seed.sql`, y pegar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   en `.env.local`. Con esto se apaga el modo demo y la app usa datos reales con login y RLS.
2. **IA de actas (opcional).** Pegar `OPENAI_API_KEY` para activar transcripción y redacción
   asistida de actas.
3. **WhatsApp (opcional).** Pegar `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_ID` (Meta Cloud API) — o
   las variables de Twilio — para enviar recordatorios reales.

Copia `.env.example` a `.env.local` y rellena solo las secciones que quieras activar. Cada
bloque es independiente: puedes tener datos reales sin IA ni WhatsApp.

---

## Roles y permisos

La **lectura** es para toda la logia; la **escritura** se controla por rol y sección
(`src/lib/auth.ts`):

| Rol | Puede escribir en |
| --- | --- |
| **Administrador** | Todo. |
| **Venerable Maestro** | Todo. |
| **Secretario** | Cuadro, tenidas, asistencias, actas, certificados, trabajos, blog, recordatorios. |
| **Tesorero** | Tesorería, óbolos, beneficencia, recordatorios. |
| **Orador** | Trabajos (planchas). |
| **Hospitalario** | Tronco de Beneficencia. |
| **Hermano** | Solo consulta de su propio estado. |

---

S∴ F∴ U∴ — _Taller, gestión digna para el Oriente de Santa Cruz._
