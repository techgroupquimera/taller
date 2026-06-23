# Despliegue de Taller — VPS Contabo (Docker + Traefik)

Guía operativa para poner **Taller** en producción en el VPS de Quimera
(`38.242.129.78`) bajo el dominio **`taller.quimeracloud.com`**, sirviendo por
HTTPS con certificado Let's Encrypt gestionado por Traefik.

> Stack: Next.js 16 (salida `standalone`) en una imagen `node:24-alpine`,
> orquestada con `docker compose`, detrás del Traefik compartido del VPS.

---

## 0. Requisitos previos

En el VPS deben existir ya (patrón estándar de Quimera):

- Docker + Docker Compose v2 instalados.
- Traefik corriendo como reverse proxy con:
  - entrypoints `web` (80) y `websecure` (443),
  - un `certresolver` llamado **`letsencrypt`**,
  - una red Docker externa llamada **`traefik`**.

Verifica la red externa (créala solo si no existe):

```bash
docker network ls | grep traefik || docker network create traefik
```

---

## 1. Subir el código al VPS

Recomendado: un directorio propio para la app.

```bash
ssh root@38.242.129.78
mkdir -p /opt/taller && cd /opt/taller
# Clona el repo (o haz git pull si ya existe)
git clone <URL-DEL-REPO> .
```

Quedan en `/opt/taller`: `Dockerfile`, `.dockerignore`, `docker-compose.yml`,
`next.config.ts` y el resto de la app.

---

## 2. Variables de entorno (.env)

Crea `/opt/taller/.env` a partir de `.env.example`. **Sin credenciales de
Supabase la app arranca en MODO DEMO** (datos en memoria), útil para una primera
verificación; con las keys reales conmuta a Supabase automáticamente.

```bash
cp .env.example .env
nano .env
```

Variables que conviene setear en producción:

| Variable | Para qué | Obligatoria |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase | Sí (prod real) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anónima (cliente) | Sí (prod real) |
| `SUPABASE_SERVICE_ROLE_KEY` | Tareas admin en servidor (recordatorios). **Nunca exponer al cliente** | Recomendada |
| `NEXT_PUBLIC_SITE_URL` | `https://taller.quimeracloud.com` (portal, verificación de certificados) | Sí |
| `NEXT_PUBLIC_DEMO` | `true` fuerza modo demo aunque haya keys; déjala vacía o `false` en prod | No |
| `OPENAI_API_KEY` | Actas automáticas (transcripción + redacción) | Opcional |
| `WHATSAPP_TOKEN` / `WHATSAPP_PHONE_ID` | Recordatorios de óbolos / citaciones (Meta Cloud API) | Opcional |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_WHATSAPP_FROM` | Alternativa Twilio para WhatsApp | Opcional |

> Las variables `NEXT_PUBLIC_*` se incrustan en el bundle del cliente **en el
> build**. Si cambias una de ellas, reconstruye la imagen (paso 3), no basta con
> reiniciar el contenedor.

Protege el archivo:

```bash
chmod 600 .env
```

---

## 3. Construir la imagen y levantar el servicio

```bash
cd /opt/taller
docker compose build          # construye taller:latest (multi-stage)
docker compose up -d          # levanta el contenedor en segundo plano
```

Comprobaciones:

```bash
docker compose ps             # estado del servicio "taller" (healthy)
docker compose logs -f taller # logs en vivo (Ctrl+C para salir)
```

Traefik detecta el contenedor por las labels y emite el certificado al primer
acceso por HTTPS. La primera emisión puede tardar unos segundos.

### Redeploy (nueva versión)

```bash
cd /opt/taller
git pull
docker compose build
docker compose up -d           # recrea solo si cambió la imagen
docker image prune -f          # opcional: limpia capas viejas
```

---

## 4. DNS en Cloudflare

Apunta el subdominio al VPS:

1. Cloudflare → dominio **`quimeracloud.com`** → pestaña **DNS**.
2. **Add record**:
   - **Type:** `A`
   - **Name:** `taller`  (queda `taller.quimeracloud.com`)
   - **IPv4 address:** `38.242.129.78`
   - **TTL:** Auto
   - **Proxy status:** **DNS only** (nube gris) para la primera emisión del
     certificado Let's Encrypt por Traefik. Una vez emitido y verificado el
     HTTPS, puedes activar el proxy (nube naranja) si el Traefik del VPS está
     configurado para trabajar detrás de Cloudflare. En la duda, déjalo en
     **DNS only**: es lo que funciona con el `certresolver=letsencrypt` por
     defecto.

Verifica la propagación:

```bash
dig +short taller.quimeracloud.com    # debe devolver 38.242.129.78
curl -I https://taller.quimeracloud.com
```

---

## 5. Migraciones de Supabase

La app accede a datos **solo** vía el repo (`@/lib/data/repo`), que conmuta entre
modo demo y Supabase real. Para producción real necesitas el esquema en Supabase.

### Opción A — Supabase CLI (recomendada)

Desde tu máquina o el VPS, con la CLI instalada y el proyecto enlazado:

```bash
# Enlazar el proyecto (una sola vez); pide la DB password del proyecto
supabase link --project-ref <PROJECT_REF>

# Aplicar las migraciones del repo (carpeta supabase/migrations) al proyecto remoto
supabase db push
```

Para crear una migración nueva a partir de cambios locales:

```bash
supabase migration new <nombre_descriptivo>
# edita el .sql generado en supabase/migrations/, luego:
supabase db push
```

### Opción B — SQL directo (sin CLI)

1. Supabase → tu proyecto → **SQL Editor**.
2. Pega y ejecuta el/los `.sql` de `supabase/migrations/` en orden cronológico.

### Notas

- Configura **RLS** (Row Level Security) y políticas por logia antes de exponer
  datos reales: el modelo es multi-logia y la discreción del Taller es innegociable.
- Tras migrar, setea las keys en `/opt/taller/.env` (paso 2), reconstruye y
  redeploya (paso 3) para salir de MODO DEMO.
- Las tareas que usan `SUPABASE_SERVICE_ROLE_KEY` (recordatorios de óbolos /
  citaciones) corren **solo en el servidor**; verifica que esa key esté en `.env`
  y nunca en variables `NEXT_PUBLIC_*`.

---

## 6. Operación y diagnóstico

```bash
docker compose restart taller      # reinicio rápido
docker compose down                # detener y quitar el contenedor
docker compose logs --tail=200 taller
docker stats taller                # CPU / memoria en vivo
docker inspect --format '{{.State.Health.Status}}' taller   # healthcheck
```

Si el HTTPS no levanta:

- Confirma que el contenedor está en la red `traefik`
  (`docker network inspect traefik`).
- Revisa los logs de Traefik (no de esta app) por errores de ACME/Let's Encrypt.
- Verifica que el DNS de Cloudflare ya resuelve a `38.242.129.78` y, para la
  primera emisión, que el registro esté en **DNS only**.
- Asegúrate de que `NEXT_PUBLIC_SITE_URL=https://taller.quimeracloud.com`.

---

## Resumen de un vistazo

```bash
# En el VPS
cd /opt/taller
cp .env.example .env && nano .env        # 1. credenciales
docker compose build                     # 2. imagen
docker compose up -d                     # 3. arriba
# Cloudflare: A  taller → 38.242.129.78 (DNS only)
supabase link --project-ref <REF> && supabase db push   # 4. migraciones
```
