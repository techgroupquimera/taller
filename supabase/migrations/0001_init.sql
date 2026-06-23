-- ════════════════════════════════════════════════════════════════════════
--  Taller — Esquema inicial (Supabase / PostgreSQL)
--  SaaS de gestión masónica (REAA simbólico 1°–3°).
--  Resp∴ Log∴ "Luz del Oriente" N° 7 — Oriente de Santa Cruz de la Sierra.
--
--  Este esquema refleja CAMPO POR CAMPO las interfaces de src/lib/types.ts.
--  El repo de la app hace `select *` y mapea directo: los nombres de columna
--  son CRÍTICOS y deben coincidir exactamente.
--
--  Multi-tenancy: cada fila pertenece a una `logia_id`. RLS aísla por logia.
--  La autorización de escritura por rol replica src/lib/auth.ts.
-- ════════════════════════════════════════════════════════════════════════

-- ───────────────────────────── Extensiones ─────────────────────────────
create extension if not exists pgcrypto;          -- gen_random_uuid()

-- ──────────────────────────────── Enums ────────────────────────────────
-- Reflejan EXACTAMENTE las uniones de src/lib/types.ts.

create type rol as enum (
  'admin',
  'venerable',
  'secretario',
  'tesorero',
  'orador',
  'hospitalario',
  'hermano'
);

create type estado_miembro as enum (
  'activo',
  'sueno',
  'plancha_quite',
  'irradiado',
  'honorario',
  'fallecido'
);

create type tipo_tenida as enum (
  'ordinaria',
  'extraordinaria',
  'blanca',
  'magna',
  'funebre',
  'aniversario'
);

create type estado_tenida as enum (
  'programada',
  'realizada',
  'suspendida'
);

create type estado_asistencia as enum (
  'presente',
  'ausente',
  'justificado'
);

create type estado_obolo as enum (
  'pendiente',
  'pagado',
  'mora',
  'exento'
);

create type tipo_movimiento as enum (
  'ingreso',
  'egreso'
);

create type estado_plancha as enum (
  'borrador',
  'presentada',
  'aprobada',
  'archivada'
);

create type tipo_certificado as enum (
  'presencia',
  'grado',
  'aniversario'
);

create type estado_acta as enum (
  'borrador',
  'revision',
  'aprobada'
);

create type estado_recordatorio as enum (
  'pendiente',
  'enviado',
  'error',
  'cancelado'
);

-- ════════════════════════════════════════════════════════════════════════
--  TABLAS
--  Convención: id text con default gen_random_uuid()::text
--  (el repo demo genera ids text como "tabla_xxxx"; en real son uuid::text,
--   compatibles porque la columna es text). logia_id FK a logia.
--  created_at timestamptz default now().
-- ════════════════════════════════════════════════════════════════════════

-- ───────────────────────────────── logia ─────────────────────────────────
create table logia (
  id              text primary key default gen_random_uuid()::text,
  nombre          text not null,
  numero          integer,
  oriente         text not null,
  valle           text,
  rito            text not null,
  potencia        text,
  fundacion       date,
  lema            text,
  logo_url        text,
  color_primario  text,
  slug            text not null unique,
  activa          boolean not null default true,
  created_at      timestamptz not null default now()
);

-- ──────────────────────────────── profile ────────────────────────────────
-- id = auth.users.id (uuid almacenado como text para coincidir con el modelo).
create table profile (
  id          text primary key,
  logia_id    text not null references logia(id) on delete cascade,
  miembro_id  text,
  rol         rol not null default 'hermano',
  email       text,
  created_at  timestamptz not null default now()
);

-- ──────────────────────────────── miembro ────────────────────────────────
create table miembro (
  id                text primary key default gen_random_uuid()::text,
  logia_id          text not null references logia(id) on delete cascade,
  nombres           text not null,
  apellidos         text not null,
  ci                text,
  fecha_nacimiento  date,
  email             text,
  telefono          text,
  direccion         text,
  profesion         text,
  foto_url          text,
  grado             smallint not null default 1,
  estado            estado_miembro not null default 'activo',
  fecha_iniciacion  date,
  fecha_companero   date,
  fecha_maestro     date,
  matricula         text,
  notas             text,
  created_at        timestamptz not null default now()
);

-- profile.miembro_id referencia opcional a miembro (post-creación de tabla).
alter table profile
  add constraint profile_miembro_id_fkey
  foreign key (miembro_id) references miembro(id) on delete set null;

-- ───────────────────────────────── oficio ────────────────────────────────
create table oficio (
  id          text primary key default gen_random_uuid()::text,
  logia_id    text not null references logia(id) on delete cascade,
  miembro_id  text not null references miembro(id) on delete cascade,
  cargo       text not null,
  periodo     text not null,
  desde       date,
  hasta       date,
  activo      boolean not null default true
);

-- ───────────────────────────────── tenida ────────────────────────────────
create table tenida (
  id            text primary key default gen_random_uuid()::text,
  logia_id      text not null references logia(id) on delete cascade,
  fecha         timestamptz not null,
  tipo          tipo_tenida not null default 'ordinaria',
  grado         smallint not null default 1,
  lugar         text,
  orden_del_dia text,
  estado        estado_tenida not null default 'programada',
  created_at    timestamptz not null default now()
);

-- ─────────────────────────────── asistencia ──────────────────────────────
create table asistencia (
  id               text primary key default gen_random_uuid()::text,
  tenida_id        text not null references tenida(id) on delete cascade,
  miembro_id       text references miembro(id) on delete set null,
  visitante_nombre text,
  visitante_logia  text,
  estado           estado_asistencia not null default 'presente',
  es_visitante     boolean not null default false
);

-- ───────────────────────────────── obolo ─────────────────────────────────
create table obolo (
  id                 text primary key default gen_random_uuid()::text,
  logia_id           text not null references logia(id) on delete cascade,
  miembro_id         text not null references miembro(id) on delete cascade,
  periodo            text not null,
  concepto           text not null,
  monto              numeric(12,2) not null default 0,
  moneda             text not null default 'BOB',
  estado             estado_obolo not null default 'pendiente',
  fecha_vencimiento  date,
  fecha_pago         date,
  metodo             text,
  created_at         timestamptz not null default now()
);

-- ─────────────────────────────── movimiento ──────────────────────────────
create table movimiento (
  id              text primary key default gen_random_uuid()::text,
  logia_id        text not null references logia(id) on delete cascade,
  tipo            tipo_movimiento not null,
  categoria       text not null,
  descripcion     text,
  monto           numeric(12,2) not null default 0,
  moneda          text not null default 'BOB',
  fecha           date not null,
  miembro_id      text references miembro(id) on delete set null,
  obolo_id        text references obolo(id) on delete set null,
  registrado_por  text,
  es_beneficencia boolean not null default false,
  created_at      timestamptz not null default now()
);

-- ───────────────────────────────── plancha ───────────────────────────────
create table plancha (
  id           text primary key default gen_random_uuid()::text,
  logia_id     text not null references logia(id) on delete cascade,
  titulo       text not null,
  autor_id     text references miembro(id) on delete set null,
  grado        smallint not null default 1,
  tema         text,
  resumen      text,
  archivo_url  text,
  tenida_id    text references tenida(id) on delete set null,
  estado       estado_plancha not null default 'borrador',
  fecha        date,
  created_at   timestamptz not null default now()
);

-- ────────────────────────────────── acta ─────────────────────────────────
create table acta (
  id             text primary key default gen_random_uuid()::text,
  logia_id       text not null references logia(id) on delete cascade,
  tenida_id      text not null references tenida(id) on delete cascade,
  contenido      text,
  audio_url      text,
  transcripcion  text,
  estado         estado_acta not null default 'borrador',
  aprobada_por   text,
  created_at     timestamptz not null default now()
);

-- ─────────────────────────────── certificado ─────────────────────────────
create table certificado (
  id           text primary key default gen_random_uuid()::text,
  logia_id     text not null references logia(id) on delete cascade,
  miembro_id   text not null references miembro(id) on delete cascade,
  tipo         tipo_certificado not null,
  tenida_id    text references tenida(id) on delete set null,
  titulo       text not null,
  descripcion  text,
  pdf_url      text,
  codigo       text not null unique,
  emitido      date not null,
  created_at   timestamptz not null default now()
);

-- ────────────────────────────────── post ─────────────────────────────────
create table post (
  id           text primary key default gen_random_uuid()::text,
  logia_id     text not null references logia(id) on delete cascade,
  titulo       text not null,
  slug         text not null,
  extracto     text,
  contenido    text,
  portada_url  text,
  publicado    boolean not null default false,
  publico      boolean not null default false,
  autor_id     text references miembro(id) on delete set null,
  fecha        date not null,
  created_at   timestamptz not null default now(),
  unique (logia_id, slug)
);

-- ─────────────────────────────── recordatorio ────────────────────────────
create table recordatorio (
  id               text primary key default gen_random_uuid()::text,
  logia_id         text not null references logia(id) on delete cascade,
  miembro_id       text references miembro(id) on delete set null,
  tipo             text not null,
  canal            text not null default 'whatsapp',
  mensaje          text not null,
  estado           estado_recordatorio not null default 'pendiente',
  programado_para  timestamptz,
  enviado_at       timestamptz,
  created_at       timestamptz not null default now()
);

-- ──────────────────────────────── Índices ────────────────────────────────
create index on miembro      (logia_id);
create index on oficio       (logia_id);
create index on oficio       (miembro_id);
create index on tenida       (logia_id);
create index on asistencia   (tenida_id);
create index on asistencia   (miembro_id);
create index on obolo        (logia_id);
create index on obolo        (miembro_id);
create index on movimiento   (logia_id);
create index on plancha      (logia_id);
create index on acta         (logia_id);
create index on acta         (tenida_id);
create index on certificado  (logia_id);
create index on post         (logia_id);
create index on recordatorio (logia_id);
create index on profile      (logia_id);

-- ════════════════════════════════════════════════════════════════════════
--  FUNCIONES DE CONTEXTO (leen el perfil del usuario autenticado)
-- ════════════════════════════════════════════════════════════════════════

-- logia_id del usuario actual (según su profile).
create or replace function current_logia_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select logia_id from profile where id = auth.uid()::text;
$$;

-- rol del usuario actual (según su profile).
create or replace function current_rol()
returns rol
language sql
stable
security definer
set search_path = public
as $$
  select rol from profile where id = auth.uid()::text;
$$;

-- ¿El rol actual está dentro del conjunto permitido?
-- Replica la matriz PUEDE_ESCRIBIR de src/lib/auth.ts.
create or replace function tiene_rol(variadic roles rol[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(current_rol() = any(roles), false);
$$;

-- ¿La fila pertenece a la logia del usuario actual?
create or replace function es_de_mi_logia(fila_logia text)
returns boolean
language sql
stable
as $$
  select fila_logia = current_logia_id();
$$;

-- ════════════════════════════════════════════════════════════════════════
--  RLS — habilitado en TODAS las tablas.
--  Lectura: cualquier H∴ de la logia (logia_id = current_logia_id()).
--  Escritura: por rol, replicando la matriz de permisos de la app.
-- ════════════════════════════════════════════════════════════════════════

alter table logia        enable row level security;
alter table profile      enable row level security;
alter table miembro      enable row level security;
alter table oficio       enable row level security;
alter table tenida       enable row level security;
alter table asistencia   enable row level security;
alter table obolo        enable row level security;
alter table movimiento   enable row level security;
alter table plancha      enable row level security;
alter table acta         enable row level security;
alter table certificado  enable row level security;
alter table post         enable row level security;
alter table recordatorio enable row level security;

-- ───────────────────────────────── logia ─────────────────────────────────
-- Visible la propia logia. Solo admin/venerable la editan (sección "config").
create policy logia_select on logia
  for select using (id = current_logia_id());
create policy logia_write on logia
  for update using (id = current_logia_id() and tiene_rol('admin','venerable'))
  with check (id = current_logia_id());

-- ──────────────────────────────── profile ────────────────────────────────
-- Legible por su dueño y por admin/venerable de la misma logia.
create policy profile_select on profile
  for select using (
    id = auth.uid()::text
    or (logia_id = current_logia_id() and tiene_rol('admin','venerable'))
  );
-- Solo admin/venerable gestionan perfiles de su logia.
create policy profile_insert on profile
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable'));
create policy profile_update on profile
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable'))
  with check (logia_id = current_logia_id());
create policy profile_delete on profile
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable'));

-- ──────────────── Helper de políticas por sección ────────────────
-- Para cada tabla de dominio: SELECT por logia; INSERT/UPDATE/DELETE por rol.

-- miembro / oficio  → sección "cuadro" (admin, venerable, secretario)
create policy miembro_select on miembro
  for select using (logia_id = current_logia_id());
create policy miembro_insert on miembro
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy miembro_update on miembro
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy miembro_delete on miembro
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

create policy oficio_select on oficio
  for select using (logia_id = current_logia_id());
create policy oficio_insert on oficio
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy oficio_update on oficio
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy oficio_delete on oficio
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

-- tenida → sección "tenidas" (admin, venerable, secretario)
create policy tenida_select on tenida
  for select using (logia_id = current_logia_id());
create policy tenida_insert on tenida
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy tenida_update on tenida
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy tenida_delete on tenida
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

-- asistencia → sección "asistencias" (admin, venerable, secretario)
-- No tiene logia_id propia: se valida por la tenida padre.
create policy asistencia_select on asistencia
  for select using (
    exists (select 1 from tenida t where t.id = asistencia.tenida_id and t.logia_id = current_logia_id())
  );
create policy asistencia_insert on asistencia
  for insert with check (
    tiene_rol('admin','venerable','secretario')
    and exists (select 1 from tenida t where t.id = asistencia.tenida_id and t.logia_id = current_logia_id())
  );
create policy asistencia_update on asistencia
  for update using (
    tiene_rol('admin','venerable','secretario')
    and exists (select 1 from tenida t where t.id = asistencia.tenida_id and t.logia_id = current_logia_id())
  )
  with check (
    exists (select 1 from tenida t where t.id = asistencia.tenida_id and t.logia_id = current_logia_id())
  );
create policy asistencia_delete on asistencia
  for delete using (
    tiene_rol('admin','venerable','secretario')
    and exists (select 1 from tenida t where t.id = asistencia.tenida_id and t.logia_id = current_logia_id())
  );

-- obolo → sección "tesoreria" (admin, venerable, tesorero)
create policy obolo_select on obolo
  for select using (logia_id = current_logia_id());
create policy obolo_insert on obolo
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','tesorero'));
create policy obolo_update on obolo
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','tesorero'))
  with check (logia_id = current_logia_id());
create policy obolo_delete on obolo
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','tesorero'));

-- movimiento → sección "tesoreria"/"beneficencia"
-- Réplica EXACTA de la matriz de src/lib/auth.ts:
--   · caja general (es_beneficencia = false) → tesoreria  (admin, venerable, tesorero)
--   · Tronco de la Viuda (es_beneficencia = true) → beneficencia (admin, venerable, tesorero, hospitalario)
-- El hospitalario SOLO puede tocar filas de beneficencia, no la caja general.
create policy movimiento_select on movimiento
  for select using (logia_id = current_logia_id());
create policy movimiento_insert on movimiento
  for insert with check (
    logia_id = current_logia_id()
    and (
      tiene_rol('admin','venerable','tesorero')
      or (es_beneficencia and tiene_rol('hospitalario'))
    )
  );
create policy movimiento_update on movimiento
  for update using (
    logia_id = current_logia_id()
    and (
      tiene_rol('admin','venerable','tesorero')
      or (es_beneficencia and tiene_rol('hospitalario'))
    )
  )
  with check (
    logia_id = current_logia_id()
    and (
      tiene_rol('admin','venerable','tesorero')
      or (es_beneficencia and tiene_rol('hospitalario'))
    )
  );
create policy movimiento_delete on movimiento
  for delete using (
    logia_id = current_logia_id()
    and (
      tiene_rol('admin','venerable','tesorero')
      or (es_beneficencia and tiene_rol('hospitalario'))
    )
  );

-- plancha → sección "trabajos" (admin, venerable, orador, secretario)
create policy plancha_select on plancha
  for select using (logia_id = current_logia_id());
create policy plancha_insert on plancha
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','orador','secretario'));
create policy plancha_update on plancha
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','orador','secretario'))
  with check (logia_id = current_logia_id());
create policy plancha_delete on plancha
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','orador','secretario'));

-- acta → sección "actas" (admin, venerable, secretario)
create policy acta_select on acta
  for select using (logia_id = current_logia_id());
create policy acta_insert on acta
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy acta_update on acta
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy acta_delete on acta
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

-- certificado → sección "certificados" (admin, venerable, secretario)
create policy certificado_select on certificado
  for select using (logia_id = current_logia_id());
create policy certificado_insert on certificado
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy certificado_update on certificado
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy certificado_delete on certificado
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

-- post → sección "blog" (admin, venerable, secretario)
-- SELECT: los publicados+públicos son legibles por cualquiera (portal público);
-- el resto solo dentro de la logia.
create policy post_select on post
  for select using (
    (publicado and publico)
    or logia_id = current_logia_id()
  );
create policy post_insert on post
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));
create policy post_update on post
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'))
  with check (logia_id = current_logia_id());
create policy post_delete on post
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario'));

-- recordatorio → sección "recordatorios" (admin, venerable, secretario, tesorero)
create policy recordatorio_select on recordatorio
  for select using (logia_id = current_logia_id());
create policy recordatorio_insert on recordatorio
  for insert with check (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario','tesorero'));
create policy recordatorio_update on recordatorio
  for update using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario','tesorero'))
  with check (logia_id = current_logia_id());
create policy recordatorio_delete on recordatorio
  for delete using (logia_id = current_logia_id() and tiene_rol('admin','venerable','secretario','tesorero'));

-- ════════════════════════════════════════════════════════════════════════
--  STORAGE — buckets y políticas
--  fotos          → fotos de HH∴ (público de lectura, escritura por logia)
--  planchas       → trabajos PDF (privado, lectura por logia)
--  actas-audio    → audios de tenidas (privado, lectura por logia)
--  certificados   → PDFs emitidos (público de lectura por código de verificación)
--  Convención de ruta: <logia_id>/<archivo>. La 1ª carpeta es la logia.
-- ════════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public)
values
  ('fotos',        'fotos',        true),
  ('planchas',     'planchas',     false),
  ('actas-audio',  'actas-audio',  false),
  ('certificados', 'certificados', true)
on conflict (id) do nothing;

-- fotos: lectura pública; escritura solo dentro de la propia logia (carpeta = logia_id).
create policy fotos_read on storage.objects
  for select using (bucket_id = 'fotos');
create policy fotos_write on storage.objects
  for insert with check (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = current_logia_id()
  );
create policy fotos_update on storage.objects
  for update using (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = current_logia_id()
  );
create policy fotos_delete on storage.objects
  for delete using (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = current_logia_id()
  );

-- planchas: privado; lectura y escritura solo dentro de la logia.
create policy planchas_read on storage.objects
  for select using (
    bucket_id = 'planchas' and (storage.foldername(name))[1] = current_logia_id()
  );
create policy planchas_write on storage.objects
  for insert with check (
    bucket_id = 'planchas'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','orador','secretario')
  );
create policy planchas_update on storage.objects
  for update using (
    bucket_id = 'planchas'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','orador','secretario')
  );
create policy planchas_delete on storage.objects
  for delete using (
    bucket_id = 'planchas'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','orador','secretario')
  );

-- actas-audio: privado; lectura por logia, escritura por secretaría.
create policy actas_audio_read on storage.objects
  for select using (
    bucket_id = 'actas-audio' and (storage.foldername(name))[1] = current_logia_id()
  );
create policy actas_audio_write on storage.objects
  for insert with check (
    bucket_id = 'actas-audio'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );
create policy actas_audio_update on storage.objects
  for update using (
    bucket_id = 'actas-audio'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );
create policy actas_audio_delete on storage.objects
  for delete using (
    bucket_id = 'actas-audio'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );

-- certificados: lectura pública (verificación por código); escritura por secretaría.
create policy certificados_read on storage.objects
  for select using (bucket_id = 'certificados');
create policy certificados_write on storage.objects
  for insert with check (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );
create policy certificados_update on storage.objects
  for update using (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );
create policy certificados_delete on storage.objects
  for delete using (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = current_logia_id()
    and tiene_rol('admin','venerable','secretario')
  );

-- ════════════════════════════════════════════════════════════════════════
--  FIN — 0001_init.sql
-- ════════════════════════════════════════════════════════════════════════
