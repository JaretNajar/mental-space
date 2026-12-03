-- =============================================================================
-- Mental Space · Esquema de base de datos (Supabase / PostgreSQL)
-- Cómo usarlo: Supabase > SQL Editor > New query > pega este archivo > Run.
-- Se puede ejecutar más de una vez sin errores.
-- =============================================================================

create extension if not exists pgcrypto;

-- Recursos de ayuda ----------------------------------------------------------
create table if not exists resources (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  type text check (type in ('linea', 'centro', 'hospital', 'universidad', 'organizacion')),
  phone text,
  website text,
  address text,
  region text,            -- 'nacional' o región de Oaxaca
  state text default 'Oaxaca',
  lat double precision,
  lng double precision,
  hours text,
  is_24h boolean default false,
  age_groups text[] default '{all}',
  note text,
  verified_at date        -- fecha de la última verificación
);

-- Contenido adaptado por edad ------------------------------------------------
create table if not exists content (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  topic text,             -- categoría: emociones, estres, perdidas, habitos, relaciones
  icon text,
  title text,
  summary text,
  body jsonb,             -- {que_es, senales, que_hacer, cuando_ayuda}
  source_name text,
  source_url text,
  age_groups text[] default '{all}',
  sort_order int
);

create table if not exists quotes (
  id serial primary key,
  text text not null,
  author text
);

-- Diario de ánimo sincronizado de forma anónima (solo un código UUID) -------
create table if not exists mood_entries (
  id uuid primary key default gen_random_uuid(),
  anon_code uuid not null,
  client_id text not null,
  mood smallint check (mood between 1 and 5),
  emotion text check (char_length(emotion) <= 40),
  note text check (char_length(note) <= 500),
  created_at timestamptz default now(),
  unique (anon_code, client_id)
);
create index if not exists mood_entries_code_idx on mood_entries (anon_code);

-- Retroalimentación ------------------------------------------------------------
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  message text check (char_length(message) <= 1000),
  rating smallint check (rating between 1 and 5),
  age_group text,
  created_at timestamptz default now()
);

-- Límite de solicitudes por IP (la IP se guarda cifrada con SHA-256, nunca en claro)
create table if not exists rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

-- Suma una solicitud y responde si todavía está dentro del límite.
create or replace function hit_rate_limit(p_key text, p_window_seconds int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count int;
begin
  insert into rate_limits (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1
  returning count into v_count;

  -- Limpieza ocasional de ventanas viejas
  if random() < 0.02 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max;
end;
$$;

-- Solo el servidor (service_role) puede usar el límite de solicitudes
revoke all on function hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function hit_rate_limit(text, int, int) to service_role;

-- =============================================================================
-- Row Level Security: todo cerrado por defecto.
-- Lectura pública SOLO en resources, content y quotes.
-- La escritura la hacen las funciones /api con la service_role key (variable de entorno),
-- que no pasa por RLS. El navegador nunca recibe esa clave.
-- =============================================================================
alter table resources enable row level security;
alter table content enable row level security;
alter table quotes enable row level security;
alter table mood_entries enable row level security;
alter table feedback enable row level security;
alter table rate_limits enable row level security;

drop policy if exists "Lectura pública de recursos" on resources;
create policy "Lectura pública de recursos" on resources for select to anon, authenticated using (true);

drop policy if exists "Lectura pública de contenido" on content;
create policy "Lectura pública de contenido" on content for select to anon, authenticated using (true);

drop policy if exists "Lectura pública de frases" on quotes;
create policy "Lectura pública de frases" on quotes for select to anon, authenticated using (true);
-- mood_entries, feedback y rate_limits no tienen políticas: nadie fuera del servidor puede leerlas.

-- =============================================================================
-- Permisos de tabla (GRANT).
-- Algunos proyectos nuevos de Supabase no dan permisos automáticos sobre las tablas,
-- y entonces la API falla con "permission denied for table ..." (código 42501).
-- RLS sigue activo: anon/authenticated solo pueden leer lo que permiten las políticas de arriba.
-- =============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on resources, content, quotes to anon, authenticated;
revoke all on mood_entries, feedback, rate_limits from anon, authenticated;
