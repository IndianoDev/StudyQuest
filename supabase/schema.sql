-- ⚔️ StudyQuest — Schema PostgreSQL para Supabase (Free Tier Multi-usuário)
-- Rode este script no SQL Editor do seu projeto Supabase para ativar:
-- 1) Sincronização privada PC <-> iPhone (studyquest_states)
-- 2) Fogueira Comunitária no mapa 2D (public_profiles + campfire_reactions)

create table if not exists public.studyquest_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  game_data jsonb not null,
  xp integer not null default 0,
  gold integer not null default 0,
  streak_count integer not null default 0,
  push_subscription jsonb,
  updated_at timestamptz not null default now()
);

alter table public.studyquest_states enable row level security;

drop policy if exists "Usuário lê seu próprio estado" on public.studyquest_states;
create policy "Usuário lê seu próprio estado"
  on public.studyquest_states for select
  using (auth.uid() = user_id);

drop policy if exists "Usuário cria seu próprio estado" on public.studyquest_states;
create policy "Usuário cria seu próprio estado"
  on public.studyquest_states for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza seu próprio estado" on public.studyquest_states;
create policy "Usuário atualiza seu próprio estado"
  on public.studyquest_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Perfil público mínimo para a Fogueira Comunitária (sem e-mail nem notas!)
-- ---------------------------------------------------------------------------
create table if not exists public.public_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Aventureiro',
  avatar text not null default 'male' check (avatar in ('male', 'female')),
  level integer not null default 1,
  streak_count integer not null default 0,
  last_study_date text, -- YYYY-MM-DD (data local do usuário)
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

drop policy if exists "Perfis públicos visíveis para usuários logados" on public.public_profiles;
create policy "Perfis públicos visíveis para usuários logados"
  on public.public_profiles for select
  to authenticated
  using (true);

drop policy if exists "Usuário insere seu próprio perfil público" on public.public_profiles;
create policy "Usuário insere seu próprio perfil público"
  on public.public_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza seu próprio perfil público" on public.public_profiles;
create policy "Usuário atualiza seu próprio perfil público"
  on public.public_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Usuário remove seu próprio perfil público" on public.public_profiles;
create policy "Usuário remove seu próprio perfil público"
  on public.public_profiles for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Reações rápidas (🔥) na fogueira de outros usuários (1 por amigo/dia)
-- ---------------------------------------------------------------------------
create table if not exists public.campfire_reactions (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  date_key text not null, -- YYYY-MM-DD
  emoji text not null default '🔥',
  created_at timestamptz not null default now(),
  constraint no_self_reaction check (from_user_id <> to_user_id),
  constraint one_reaction_per_day unique (from_user_id, to_user_id, date_key)
);

alter table public.campfire_reactions enable row level security;

drop policy if exists "Usuários autenticados leem reações do dia" on public.campfire_reactions;
create policy "Usuários autenticados leem reações do dia"
  on public.campfire_reactions for select
  to authenticated
  using (true);

drop policy if exists "Usuário envia própria reação" on public.campfire_reactions;
create policy "Usuário envia própria reação"
  on public.campfire_reactions for insert
  to authenticated
  with check (auth.uid() = from_user_id);

drop policy if exists "Usuário remove própria reação" on public.campfire_reactions;
create policy "Usuário remove própria reação"
  on public.campfire_reactions for delete
  to authenticated
  using (auth.uid() = from_user_id);

create index if not exists idx_public_profiles_last_study
  on public.public_profiles (last_study_date, updated_at desc);

create index if not exists idx_campfire_reactions_target_date
  on public.campfire_reactions (to_user_id, date_key);

-- ---------------------------------------------------------------------------
-- Widget para iPhone (Scriptable) / Android (KWGT) — snapshot por token secreto
-- ---------------------------------------------------------------------------
create table if not exists public.widget_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text unique not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.widget_snapshots enable row level security;

drop policy if exists "Usuário lê seu próprio widget" on public.widget_snapshots;
create policy "Usuário lê seu próprio widget"
  on public.widget_snapshots for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuário cria seu próprio widget" on public.widget_snapshots;
create policy "Usuário cria seu próprio widget"
  on public.widget_snapshots for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza seu próprio widget" on public.widget_snapshots;
create policy "Usuário atualiza seu próprio widget"
  on public.widget_snapshots for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Leitura segura somente pelo token exato (sem expor lista de usuários nem dados privados)
create or replace function public.get_widget_snapshot(p_token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select payload
  from public.widget_snapshots
  where token = p_token
  limit 1;
$$;

grant execute on function public.get_widget_snapshot(text) to anon, authenticated;
