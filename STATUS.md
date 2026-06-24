# STATUS — Taller (léeme primero, Johnny)

Esta hoja te dice **en qué punto está el sistema hoy** y **exactamente qué pegar, paso a paso,
para activar lo real**. Está escrita para ti: no necesitas saber programar. Donde diga "pega
esto", es copiar y pegar. Si algo no aparece donde digo, avísame y lo reviso.

Fecha de este estado: **7 de junio de 2026** — MVP **construido, compilado y verificado**, listo para demo y para conectar.

---

## 🆕 ACTUALIZACIÓN 24/06/2026 — RECONSTRUCCIÓN AL ESCOCISMO REAA (IV–XXXIII)

A pedido del cliente real (**Supremo Consejo Masónico de Santa Cruz**), Taller pasó de ser
solo simbólico (1°–3°) a tener como **núcleo el escocismo (grados IV–XXXIII)**. Base: el doc
del cliente `docs/IMPLEMENTACION-CLIENTE.txt`. Trabajo en la rama **`escocismo`** (no en
`master`/Vercel hasta tu aprobación).

**Qué se agregó (todo verde: 943 tests, typecheck limpio, build OK):**
- **Estructura del Supremo Consejo**: 8 cuerpos (Logia de Perfección IV-XIV → Supremo Consejo XXXIII) + 13 talleres. Pantalla nueva **/cuerpos**.
- **Hoja de Vida completa** por hermano (7 secciones: personales, familia, contacto/trabajo, formación, simbolismo, Rito York, escocismo) en **/cuadro/[id]/hoja-de-vida** + **export a PDF**. Identificador = **Código Masónico** (ej. SCMSC-B 1109).
- **Acceso por grado**: cada H∴ ve/asiste solo tenidas, actas y planchas de su grado o menor.
- **/promociones**: motor de elegibilidad de grado (con las reglas del doc).
- **Cuestionario del Inspector Litúrgico** tras cada tenida; cargos por cuerpo; actas por grado.
- Demo cargado con el Supremo Consejo y el H∴ **Oscar Franco (SCMSC-B 1109)** con su hoja de vida real completa.
- Base de datos real: migración **`supabase/migrations/0002_escocismo.sql`** + `seed.sql` actualizado (con `current_grado()` y RLS de acceso por grado).

**⏳ PENDIENTE DEL CLIENTE (no bloquea el demo):** confirmar/afinar la **tabla completa de
requisitos de promoción para los grados altos (19°–33°)**. El doc trae las reglas en una matriz
comprimida; las cargué lo más fiel posible, pero las cifras exactas de antigüedad/asistencias
conviene validarlas con el Supremo Consejo. Mientras tanto el motor funciona con lo cargado.

**Para publicar:** revisás el demo (`npm run dev`) → si lo aprobás, hago merge de `escocismo`
a `master` y Vercel publica solo.

---

## 0. RETOMÁ ACÁ (cuando vuelvas otro día)

**Qué es:** *Taller*, sistema de gestión masónica (REAA simbólico 1°–3°). Producto Quimera, MVP
piloto para una logia del Oriente de Santa Cruz. Carpeta: `Desktop\TECHAGENTS 1.0\taller`.

**Para volver a verlo en 30 segundos:**
1. Terminal en la carpeta `taller`.
2. `npm run dev`  →  abrí **http://localhost:3000**  →  botón **Entrar al panel**.
3. Si dice que el puerto 3000 está ocupado: hay un server viejo prendido; cerralo (en la
   terminal donde quedó, Ctrl+C) o reiniciá la PC, y volvé a `npm run dev`.

**Estado técnico verificado hoy (no es promesa, está probado):**
- ✅ `npm run build` pasa limpio. **49 rutas** compiladas. `npx tsc --noEmit` sin errores.
- ✅ **Suite de tests: 915 pruebas en 24 archivos, todas en verde** (`npm test`). Cubre formato,
  dominio, repo, permisos, integridad del seed y la lógica pura de cada módulo (`logic.ts`).
- ✅ Las páginas del panel + portal público responden **200**; cero errores de runtime.
- ✅ El **PDF** de certificado se genera de verdad (presencia/grado/aniversario, `%PDF` descargable).
- ✅ **Exportes CSV** funcionando: cuadro, óbolos, asistencia, tesorería, morosos, membresía,
  oficiales, planchas (todos con montos en Bs).
- ✅ **Seguridad:** 13 tablas con RLS + 66 políticas por rol; permisos en cada acción de escritura.
- ✅ Corre **en MODO DEMO** sin pagar nada ni pegar llaves (datos de ejemplo en memoria).
- 🧪 Para correr los tests: `npm test`. Para desarrollo continuo: `npm run test:watch`.

**Lo que falta (decisión/acción tuya, todo guiado abajo):** pegar 3 llaves (Supabase
obligatorio, OpenAI y WhatsApp opcionales) y, si querés, desplegar al VPS. **Aún no creé el
repo en GitHub** — si lo querés en `Team-Quimera`, pedímelo y lo hago en el próximo turno.

**Construido con:** Next.js 16 + React 19 + Supabase + Tailwind v4. Convenciones técnicas en
`docs/AGENT-CONTRACT.md`. Detalle de módulos en `README.md`. Despliegue en `DEPLOY.md`.

---

## 1. ¿Qué hay listo hoy?

**Todo el sistema ya está construido y se puede mostrar al cliente AHORA MISMO**, sin pagar
nada, sin base de datos y sin llaves. Esto es el **MODO DEMO**.

Para verlo:

1. Abre una terminal en la carpeta del proyecto (`taller`).
2. Escribe: `npm install` (la primera vez; instala lo necesario) y espera.
3. Escribe: `npm run dev`.
4. Abre el navegador en **http://localhost:3000**.

Verás el panel completo de la Resp∴ Log∴ "Luz del Oriente" N° 7 con datos de ejemplo reales:
12 HH∴, tenidas, óbolos en Bs, planchas, un acta y movimientos de tesorería. **Todo es
clickeable.** Las altas y ediciones funcionan, pero se borran al apagar el servidor (es
memoria temporal, a propósito).

> En modo demo entras directo como **Venerable / Administrador**, sin login. Perfecto para
> demostraciones de venta.

### Módulos terminados (navegables hoy)
Tablero · Calendario · Cuadro lógico · Tenidas · Asistencias · Actas · Óbolos · Tesorería
(con Tronco de Beneficencia) · Planchas/Trabajos · Certificados PDF · Recordatorios WhatsApp ·
Blog/Portal público · Reportes (asistencia, membresía, morosos, tesorería) · Configuración ·
Mi perfil · Verificación pública de certificados.

---

## 2. ¿Qué queda como "stub" esperando llaves?

"Stub" = la pantalla y los botones ya existen y se ven vivos, pero **no llaman al servicio
externo de verdad** hasta que pegues la llave correspondiente. Son solo tres cosas:

| Función | Estado hoy | Se activa pegando… |
| --- | --- | --- |
| **Guardar datos de verdad** (que no se borren) | Memoria temporal (demo) | **Supabase** (sección 3) |
| **Actas con IA** (transcribir audio y redactar) | Botón presente, no transcribe aún | **OpenAI** (sección 4) |
| **Enviar WhatsApp de verdad** | Programa y muestra el mensaje, no lo envía aún | **WhatsApp** (sección 5) |

Todo lo demás **ya funciona** sin tocar nada.

---

## 3. Activar lo REAL — Base de datos (Supabase) — OBLIGATORIO para producción

Esto es lo único imprescindible para dejar de usar datos de ejemplo y tener datos reales que
**no se borran**, con login y separación de logias.

**Paso 1 — Crear el proyecto:**
1. Entra a **https://supabase.com** y crea una cuenta (puedes usar el correo de Quimera).
2. Botón **New project**. Ponle nombre (ej. `taller-luz-oriente`), elige una contraseña de
   base de datos (guárdala) y la región más cercana. Crea el proyecto y espera ~2 minutos.

**Paso 2 — Crear las tablas y los datos iniciales:**
1. En el menú izquierdo de Supabase, entra a **SQL Editor**.
2. Abre el archivo `supabase/migrations/0001_init.sql` del proyecto, **copia todo su
   contenido**, pégalo en el SQL Editor y presiona **Run**. Esto crea todas las tablas.
3. Repite con `supabase/seed.sql` (los datos iniciales de la logia): copiar todo → pegar →
   **Run**.

> Los dos archivos (`supabase/migrations/0001_init.sql` y `supabase/seed.sql`) **ya están en el
> proyecto** y coinciden con el modelo de datos. Solo copialos y corrélos en el orden indicado.
> Pasos detallados de Supabase también en `supabase/README.md`.

**Paso 3 — Copiar las dos llaves:**
1. En Supabase ve a **Project Settings → API**.
2. Copia el **Project URL** y la llave **anon public**.

**Paso 4 — Pegarlas en `.env.local`:**
1. En la carpeta del proyecto, copia el archivo `.env.example` y renombra la copia a
   `.env.local`.
2. Abre `.env.local` y completa estas dos líneas (sin comillas, sin espacios):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi....(la llave anon)
   ```

3. Guarda y reinicia el servidor: detén `npm run dev` (Ctrl+C) y vuelve a correrlo.

**Listo.** En cuanto haya URL y llave anon, el modo demo se apaga **solo** y la app usa la
base real con login. (Si alguna vez quieres volver a la demo sin borrar las llaves, pon
`NEXT_PUBLIC_DEMO=true` en `.env.local`.)

> **Dato de seguridad:** existe también `SUPABASE_SERVICE_ROLE_KEY` (en Settings → API, la
> llave `service_role`). Es una llave **muy poderosa**: se usa solo del lado servidor para
> tareas como enviar recordatorios automáticos. **Nunca** la compartas ni la subas a un repo
> público. Pégala en `.env.local` solo cuando vayamos a automatizar envíos.

---

## 4. Activar Actas con IA (OpenAI) — OPCIONAL

Para que el módulo de **Actas** transcriba audio de la tenida y ayude a redactar el acta:

1. Entra a **https://platform.openai.com**, crea cuenta y carga saldo (es de pago por uso,
   centavos por acta).
2. Ve a **API keys → Create new secret key** y copia la llave (empieza con `sk-...`).
3. En `.env.local` completa:

   ```
   OPENAI_API_KEY=sk-........
   ```

   (Las líneas `TALLER_TRANSCRIBE_MODEL` y `TALLER_REDACCION_MODEL` ya traen un valor por
   defecto razonable; no las toques salvo que yo te indique.)
4. Guarda y reinicia el servidor.

Sin esta llave, el módulo de Actas sigue funcionando para escribir y aprobar actas a mano;
solo no transcribe ni redacta automáticamente.

---

## 5. Activar WhatsApp (recordatorios) — OPCIONAL

Para enviar de verdad los recordatorios de capitación y las citaciones a tenida. Hay dos
caminos; elige **uno**.

**Opción A — Meta WhatsApp Cloud API (recomendada):**
1. Crea una app en **https://developers.facebook.com** con el producto **WhatsApp**.
2. Obtén el **token de acceso** y el **Phone Number ID** del número de WhatsApp Business.
3. En `.env.local` completa:

   ```
   WHATSAPP_TOKEN=EAAG........
   WHATSAPP_PHONE_ID=1234567890
   ```

**Opción B — Twilio (alternativa):**
1. Cuenta en **https://twilio.com**, activa **WhatsApp**.
2. En `.env.local` completa:

   ```
   TWILIO_ACCOUNT_SID=AC........
   TWILIO_AUTH_TOKEN=........
   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
   ```

3. Guarda y reinicia el servidor.

Sin estas llaves, el módulo de Recordatorios deja programar y ver el mensaje exacto que se
enviaría, pero no lo envía. (Para enviar **automáticamente** a una hora programada hará falta
una tarea programada en el servidor; eso se configura en el despliegue.)

---

## 6. Resumen de `.env.local`

Copia `.env.example` → `.env.local` y rellena solo lo que quieras activar. Cada bloque es
independiente:

| Quiero… | Pego estas variables | ¿Obligatorio? |
| --- | --- | --- |
| Datos reales + login | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí, para producción |
| Envíos automáticos del servidor | `SUPABASE_SERVICE_ROLE_KEY` | Solo si automatizamos |
| Actas con IA | `OPENAI_API_KEY` | Opcional |
| WhatsApp (Meta) | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Opcional |
| WhatsApp (Twilio) | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | Opcional |
| Dirección pública del sitio | `NEXT_PUBLIC_SITE_URL` | Recomendado al desplegar |

**Regla de oro:** el archivo `.env.local` **nunca** se sube a GitHub (ya está ignorado). Las
llaves son privadas.

---

## 7. Cómo desplegar (ponerlo online)

Una vez con Supabase configurado, el sitio puede vivir en el **VPS Contabo de Quimera**
(Docker + Traefik) bajo un dominio del cliente, igual que las webs que ya entregamos.

El paso a paso técnico del despliegue (build, contenedor, dominio, certificado y la tarea
programada para los envíos automáticos de WhatsApp) **ya está escrito en `DEPLOY.md`**, junto
con el `Dockerfile` y el `docker-compose.yml` con labels de Traefik para el VPS Contabo
(dominio previsto `taller.quimeracloud.com`). Falta solo ejecutarlo cuando definamos el dominio
final del cliente. Para la **demo de venta no necesitas desplegar nada**: basta correrlo en tu
máquina con `npm run dev`.

---

## 8. Próximos pasos sugeridos

1. **Mostrar la demo** al Taller / cliente tal como está (`npm run dev`). Es lo más persuasivo:
   ya se ve completo y vivo.
2. **Crear el proyecto Supabase** y correr los dos SQL (sección 3). Con eso pasamos de demo a
   real en minutos.
3. **Cargar los datos reales** de la logia (HH∴, oficios, óbolos) desde el panel ya conectado.
4. **Activar WhatsApp** (sección 5) — es el "wow" para el Tesorero: recordatorios de capitación
   automáticos.
5. **Activar IA de actas** (sección 4) si el Secretario lo valora.
6. **Desplegar** en el VPS con el dominio del cliente (sección 7 / `DEPLOY.md`).

Cualquier duda en un paso, dímela tal cual la ves en pantalla y te guío clic por clic.
