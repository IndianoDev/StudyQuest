-- ⚔️ StudyQuest — Schema PostgreSQL para Supabase (Free Tier)
-- Rode este script no SQL Editor do seu projeto Supabase para ativar sincronização PC <-> iPhone!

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
