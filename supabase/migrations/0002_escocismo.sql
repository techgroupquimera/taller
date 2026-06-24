-- ════════════════════════════════════════════════════════════════════════════
--  Migración 0002 — ESCOCISMO REAA (Supremo Consejo, grados IV–XXXIII)
--  Añade cuerpos, talleres, Hoja de Vida, cargos por cuerpo, cuestionario del
--  Inspector Litúrgico y CONTROL DE ACCESO POR GRADO sobre tenidas/actas/planchas.
--  No reescribe 0001; sólo agrega. Aplicar después de 0001_init.sql.
-- ════════════════════════════════════════════════════════════════════════════

-- ───────────────────────────── Enums nuevos ─────────────────────────────
do $$ begin
  create type nivel_estudio as enum
    ('primaria','secundaria','universitario','diplomado','maestria','doctorado','otro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_cuestionario as enum ('pendiente','completado');
exception when duplicate_object then null; end $$;

-- ───────────────────── Columnas nuevas en tablas existentes ─────────────────────
alter table miembro
  add column if not exists codigo_masonico text,
  add column if not exists cuerpo_id       text,
  add column if not exists tratamiento     text;

alter table tenida
  add column if not exists cuerpo_id text,
  add column if not exists taller_id text;

alter table plancha
  add column if not exists cuerpo_id text,
  add column if not exists taller_id text;

alter table oficio
  add column if not exists cuerpo_id text,
  add column if not exists taller_id text,
  add column if not exists grado     smallint;

alter table acta
  add column if not exists grado           smallint,
  add column if not exists cuerpo_id       text,
  add column if not exists taller_id       text,
  add column if not exists pdf_url         text,
  add column if not exists cuestionario_id text;

-- ───────────────────────────── Cuerpos y talleres ─────────────────────────────
create table if not exists cuerpo (
  id                 text primary key default gen_random_uuid()::text,
  logia_id           text not null references logia(id) on delete cascade,
  nombre             text not null,
  abreviatura        text,
  grado_tope         smallint not null,
  grados_que_trabaja smallint[] not null default '{}',
  orden              smallint not null default 1,
  descripcion        text,
  created_at         timestamptz not null default now()
);

create table if not exists taller (
  id         text primary key default gen_random_uuid()::text,
  logia_id   text not null references logia(id) on delete cascade,
  cuerpo_id  text not null references cuerpo(id) on delete cascade,
  nombre     text not null,
  numero     smallint,
  oriente    text,
  activo     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists cargo_cuerpo (
  id        text primary key default gen_random_uuid()::text,
  logia_id  text not null references logia(id) on delete cascade,
  cuerpo_id text not null references cuerpo(id) on delete cascade,
  nombre    text not null,
  orden     smallint not null default 1
);

-- FK de miembro.cuerpo_id (post-creación de cuerpo)
do $$ begin
  alter table miembro add constraint miembro_cuerpo_id_fkey
    foreign key (cuerpo_id) references cuerpo(id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists miembro_taller (
  id         text primary key default gen_random_uuid()::text,
  logia_id   text not null references logia(id) on delete cascade,
  miembro_id text not null references miembro(id) on delete cascade,
  taller_id  text not null references taller(id) on delete cascade,
  desde      date,
  activo     boolean not null default true,
  unique (miembro_id, taller_id)
);

-- ───────────────────────────── Hoja de Vida ─────────────────────────────
create table if not exists miembro_ficha (
  id                    text primary key default gen_random_uuid()::text,
  logia_id              text not null references logia(id) on delete cascade,
  miembro_id            text not null unique references miembro(id) on delete cascade,
  apellido_paterno      text,
  apellido_materno      text,
  grupo_sanguineo       text,
  lugar_nacimiento      text,
  nacionalidad          text,
  idioma                text,
  estado_civil          text,
  donador_sangre        boolean not null default false,
  donador_medula        boolean not null default false,
  donador_organos       boolean not null default false,
  padre_nombre          text,
  madre_nombre          text,
  ciudad                text,
  telefono_domicilio    text,
  situacion_laboral     text,
  areas_especializacion text,
  trabajo_lugar         text,
  trabajo_cargo         text,
  trabajo_telefono      text,
  trabajo_direccion     text,
  trabajo_ciudad        text,
  pareja_nombre         text,
  pareja_contacto       text,
  created_at            timestamptz not null default now()
);

create table if not exists miembro_hijo (
  id               text primary key default gen_random_uuid()::text,
  logia_id         text not null references logia(id) on delete cascade,
  miembro_id       text not null references miembro(id) on delete cascade,
  apellidos        text,
  nombres          text,
  fecha_nacimiento date,
  sexo             text
);

create table if not exists miembro_estudio (
  id          text primary key default gen_random_uuid()::text,
  logia_id    text not null references logia(id) on delete cascade,
  miembro_id  text not null references miembro(id) on delete cascade,
  nivel       nivel_estudio not null,
  institucion text,
  titulo      text,
  ciudad_pais text,
  anio        smallint
);

create table if not exists registro_simbolismo (
  id                    text primary key default gen_random_uuid()::text,
  logia_id              text not null references logia(id) on delete cascade,
  miembro_id            text not null references miembro(id) on delete cascade,
  logia_iniciacion      text,
  valle                 text,
  rito                  text,
  fecha_iniciacion      date,
  fecha_aumento_salario date,
  fecha_exaltacion      date,
  logia_aumento         text,
  logia_exaltacion      text,
  afiliacion_rls        text,
  cenit                 text,
  fecha_afiliacion      date,
  ritual                text
);

create table if not exists cargo_simbolismo (
  id         text primary key default gen_random_uuid()::text,
  logia_id   text not null references logia(id) on delete cascade,
  miembro_id text not null references miembro(id) on delete cascade,
  gestion    text not null,
  cargo      text not null,
  logia      text
);

create table if not exists registro_york (
  id                text primary key default gen_random_uuid()::text,
  logia_id          text not null references logia(id) on delete cascade,
  miembro_id        text not null references miembro(id) on delete cascade,
  cuerpo_york       text not null,
  capitulo          text,
  fecha_iniciacion  date,
  membership_number text,
  valle             text
);

create table if not exists cargo_york (
  id          text primary key default gen_random_uuid()::text,
  logia_id    text not null references logia(id) on delete cascade,
  miembro_id  text not null references miembro(id) on delete cascade,
  gestion     text not null,
  cargo       text not null,
  cuerpo_york text
);

create table if not exists registro_escocismo (
  id              text primary key default gen_random_uuid()::text,
  logia_id        text not null references logia(id) on delete cascade,
  miembro_id      text not null references miembro(id) on delete cascade,
  grado           smallint not null,
  cuerpo_id       text references cuerpo(id) on delete set null,
  taller          text,
  fecha_promocion date,
  numero_diploma  text,
  cenit           text
);

create table if not exists cargo_escocismo (
  id         text primary key default gen_random_uuid()::text,
  logia_id   text not null references logia(id) on delete cascade,
  miembro_id text not null references miembro(id) on delete cascade,
  gestion    text not null,
  grado      smallint,
  cargo      text not null,
  cuerpo     text
);

create table if not exists balaustrada (
  id         text primary key default gen_random_uuid()::text,
  logia_id   text not null references logia(id) on delete cascade,
  miembro_id text not null references miembro(id) on delete cascade,
  fecha      text,
  grado      smallint,
  cuerpo     text,
  nombre     text not null
);

create table if not exists cuestionario_liturgico (
  id            text primary key default gen_random_uuid()::text,
  logia_id      text not null references logia(id) on delete cascade,
  tenida_id     text not null references tenida(id) on delete cascade,
  acta_id       text references acta(id) on delete set null,
  inspector_id  text references miembro(id) on delete set null,
  respuestas    jsonb not null default '{}',
  observaciones text,
  estado        estado_cuestionario not null default 'pendiente',
  created_at    timestamptz not null default now()
);

-- ───────────────────────────── Índices ─────────────────────────────
create index if not exists idx_cuerpo_logia            on cuerpo(logia_id);
create index if not exists idx_taller_cuerpo           on taller(cuerpo_id);
create index if not exists idx_cargo_cuerpo_cuerpo     on cargo_cuerpo(cuerpo_id);
create index if not exists idx_miembro_taller_miembro  on miembro_taller(miembro_id);
create index if not exists idx_miembro_codigo          on miembro(codigo_masonico);
create index if not exists idx_tenida_grado            on tenida(grado);
create index if not exists idx_acta_grado              on acta(grado);
create unique index if not exists uq_miembro_codigo_logia
  on miembro(logia_id, codigo_masonico) where codigo_masonico is not null;

-- ───────────────────── Función: grado del usuario actual ─────────────────────
create or replace function current_grado()
returns smallint language sql stable security definer set search_path = public as $$
  select coalesce(
    (select m.grado from profile p
       join miembro m on m.id = p.miembro_id
      where p.id = auth.uid()::text),
    0
  );
$$;

-- ───────── Re-creación de políticas SELECT con predicado de grado ─────────
-- Un H∴ ve tenidas/actas/planchas de grado ≤ su grado. Las dignidades
-- (admin/venerable) ven todo (bypass).
drop policy if exists tenida_select on tenida;
create policy tenida_select on tenida for select using (
  logia_id = current_logia_id()
  and (tiene_rol('admin','venerable') or coalesce(grado, 0) <= current_grado())
);

drop policy if exists plancha_select on plancha;
create policy plancha_select on plancha for select using (
  logia_id = current_logia_id()
  and (tiene_rol('admin','venerable') or coalesce(grado, 0) <= current_grado())
);

drop policy if exists acta_select on acta;
create policy acta_select on acta for select using (
  logia_id = current_logia_id()
  and (tiene_rol('admin','venerable') or coalesce(grado, 0) <= current_grado())
);

drop policy if exists asistencia_select on asistencia;
create policy asistencia_select on asistencia for select using (
  exists (
    select 1 from tenida t
    where t.id = asistencia.tenida_id
      and t.logia_id = current_logia_id()
      and (tiene_rol('admin','venerable') or coalesce(t.grado, 0) <= current_grado())
  )
);

-- ───────────────── RLS de las tablas nuevas (patrón estándar) ─────────────────
-- SELECT: toda la obediencia. ESCRITURA: dignidades de secretaría/cuadro.
do $$
declare t text;
begin
  foreach t in array array[
    'cuerpo','taller','cargo_cuerpo','miembro_taller','miembro_ficha','miembro_hijo',
    'miembro_estudio','registro_simbolismo','cargo_simbolismo','registro_york',
    'cargo_york','registro_escocismo','cargo_escocismo','balaustrada','cuestionario_liturgico'
  ]
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists %I_select on %I;', t, t);
    execute format(
      'create policy %I_select on %I for select using (logia_id = current_logia_id());', t, t);
    execute format('drop policy if exists %I_write on %I;', t, t);
    execute format(
      'create policy %I_write on %I for all using (logia_id = current_logia_id() and tiene_rol(''admin'',''venerable'',''secretario'')) with check (logia_id = current_logia_id() and tiene_rol(''admin'',''venerable'',''secretario''));',
      t, t);
  end loop;
end $$;
