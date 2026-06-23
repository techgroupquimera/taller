# Supabase — Taller

Esquema y datos de la base real para **Taller** (gestión masónica, REAA 1°–3°),
Resp∴ Log∴ "Luz del Oriente" N° 7 — Oriente de Santa Cruz de la Sierra.

La app funciona en **MODO DEMO** (datos en memoria) sin tocar Supabase. Cuando
quieras persistencia real, sigue estos pasos. El código de la app **no cambia**:
el repo (`src/lib/data/repo.ts`) conmuta a Supabase automáticamente al detectar
las variables de entorno.

```
supabase/
├─ migrations/
│  └─ 0001_init.sql   ← extensión, enums, tablas, RLS, funciones, storage
├─ seed.sql           ← datos demo (los mismos de src/lib/data/seed.ts)
└─ README.md          ← este archivo
```

---

## 1. Crear el proyecto

1. Entra a <https://supabase.com> e inicia sesión.
2. **New project** → nombre `taller`, contraseña de base de datos (guárdala),
   región más cercana (p. ej. *South America (São Paulo)*).
3. Espera a que termine de aprovisionar (1–2 min).

## 2. Correr la migración

1. En el panel del proyecto: menú izquierdo → **SQL Editor** → **New query**.
2. Abre `supabase/migrations/0001_init.sql`, copia **todo** su contenido y pégalo.
3. Pulsa **Run**. Crea: extensión `pgcrypto`, los tipos enum, las 13 tablas,
   los índices, las funciones `current_logia_id()` / `current_rol()`, las
   políticas RLS (habilitado en todas las tablas) y los buckets de Storage.

> Si usas la **Supabase CLI** en vez del panel:
> ```bash
> supabase link --project-ref <tu-ref>
> supabase db push          # aplica supabase/migrations/*
> ```

## 3. Correr el seed (datos demo)

1. **SQL Editor** → **New query**.
2. Pega el contenido de `supabase/seed.sql` y pulsa **Run**.
3. Verás la logia "Luz del Oriente", sus 12 HH∴, oficios, 4 tenidas, óbolos en
   Bs, movimientos del Tronco de Beneficencia, planchas, un acta, etc.

> El seed es **idempotente**: borra los datos previos de la logia demo antes de
> reinsertar, así puedes correrlo varias veces sin duplicar.
>
> Con CLI: el archivo `supabase/seed.sql` se aplica solo con `supabase db reset`
> (también re-corre las migraciones). Para cargarlo sin resetear, pégalo en el
> SQL Editor.

## 4. Copiar URL y anon key a `.env.local`

1. Panel → **Project Settings** (engranaje) → **API**.
2. Copia **Project URL** y la clave **anon / public**.
3. En la raíz del repo crea/edita `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

4. Reinicia el dev server (`npm run dev`). El repo detecta las keys y deja de
   usar el modo demo: ahora lee y escribe en Supabase con RLS activa.

---

## 5. Crear el primer usuario (acceso real con login)

El modo demo entra como administrador sin login. Con Supabase real hay sesión:

1. Panel → **Authentication** → **Users** → **Add user** → crea uno con email y
   contraseña (p. ej. `vm@demo.taller.bo`). Copia su **User UID**.
2. **SQL Editor** → asocia ese usuario a la logia creando su `profile`:

```sql
insert into profile (id, logia_id, miembro_id, rol, email)
values ('<USER-UID-DE-AUTH>', 'log_luz_oriente', 'm_ramirez', 'admin', 'vm@demo.taller.bo');
```

   - `rol` puede ser: `admin`, `venerable`, `secretario`, `tesorero`, `orador`,
     `hospitalario`, `hermano`. Determina qué secciones puede **escribir**.
   - `miembro_id` es opcional (vincula el login con su ficha en `miembro`).

3. Inicia sesión en la app con ese email/contraseña.

---

## Notas de diseño

- **Multi-tenancy + RLS:** cada fila lleva `logia_id`. Las políticas usan
  `current_logia_id()` (lee el `profile` por `auth.uid()`) para que un H∴ solo
  vea y modifique datos de **su** logia. La lectura es para toda la logia; la
  escritura se restringe por rol según la matriz de `src/lib/auth.ts`:

  | Sección       | Roles que escriben                                    |
  |---------------|-------------------------------------------------------|
  | cuadro        | admin, venerable, secretario                          |
  | tenidas       | admin, venerable, secretario                          |
  | asistencias   | admin, venerable, secretario                          |
  | actas         | admin, venerable, secretario                          |
  | certificados  | admin, venerable, secretario                          |
  | tesorería     | admin, venerable, tesorero                             |
  | beneficencia  | admin, venerable, tesorero, hospitalario              |
  | trabajos      | admin, venerable, orador, secretario                  |
  | blog          | admin, venerable, secretario                          |
  | recordatorios | admin, venerable, secretario, tesorero                |
  | config        | admin, venerable                                      |

- **`profile`** es legible por su dueño y por admin/venerable de la logia.
- **IDs `text`:** el repo demo usa ids tipo `m_ramirez`; en producción las nuevas
  filas usan `gen_random_uuid()::text`. La columna es `text`, así que ambos
  conviven. El esquema coincide **campo por campo** con `src/lib/types.ts`
  porque el repo hace `select *` y mapea directo.

- **Storage:** cuatro buckets. La primera carpeta de cada objeto debe ser la
  `logia_id` (ruta `log_luz_oriente/archivo.pdf`):

  | Bucket         | Lectura                    | Escritura                                 |
  |----------------|----------------------------|-------------------------------------------|
  | `fotos`        | pública                    | misma logia                               |
  | `planchas`     | misma logia                | admin, venerable, orador, secretario      |
  | `actas-audio`  | misma logia                | admin, venerable, secretario              |
  | `certificados` | pública (verificación)     | admin, venerable, secretario              |
