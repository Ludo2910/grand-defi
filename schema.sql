-- Le Grand Défi : tables dans le projet Supabase existant (préfixe defi_)
create table if not exists public.defi_store (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.defi_games (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null,
  played_at timestamptz not null default now()
);
create index if not exists defi_games_user_idx on public.defi_games(user_id, played_at desc);
create table if not exists public.defi_current (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb,
  updated_at timestamptz not null default now()
);
alter table public.defi_store enable row level security;
alter table public.defi_games enable row level security;
alter table public.defi_current enable row level security;
-- Chaque compte ne voit et ne modifie que ses propres données
drop policy if exists "defi_store_own" on public.defi_store;
create policy "defi_store_own" on public.defi_store for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "defi_games_own" on public.defi_games;
create policy "defi_games_own" on public.defi_games for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "defi_current_own" on public.defi_current;
create policy "defi_current_own" on public.defi_current for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Droits d'accès pour les comptes connectés (nécessaire sur les projets récents)
grant select, insert, update, delete on public.defi_store, public.defi_games, public.defi_current to authenticated;

-- Question secrète de récupération du mot de passe (fonction « defi-compte », dossier fonction-defi-compte/)
-- Table fermée : aucune règle pour les clients, seule la fonction (clé de service) y accède.
create table if not exists public.defi_recovery (
  user_id uuid primary key references auth.users(id) on delete cascade,
  login text not null unique,
  qid int not null,
  salt text not null,
  hash text not null,
  tries int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
alter table public.defi_recovery enable row level security;
revoke all on public.defi_recovery from anon, authenticated;
grant select, insert, update, delete on public.defi_recovery to service_role;
create index if not exists defi_recovery_created_idx on public.defi_recovery(created_at desc);

-- Lien Spotify partagé entre les navigateurs du même compte (jeton de renouvellement, jamais le mot de passe Spotify)
create table if not exists public.defi_spotify (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.defi_spotify enable row level security;
drop policy if exists "defi_spotify_own" on public.defi_spotify;
create policy "defi_spotify_own" on public.defi_spotify for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.defi_spotify from anon;
grant select, insert, update, delete on public.defi_spotify to authenticated;

-- Salle de jeux : profils, mémoire « déjà vu » de chaque joueur et historique, partagés entre les appareils (une ligne par clé)
create table if not exists public.defi_salle (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  k text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);
alter table public.defi_salle enable row level security;
drop policy if exists "defi_salle_own" on public.defi_salle;
create policy "defi_salle_own" on public.defi_salle for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.defi_salle to authenticated;
revoke all on public.defi_salle from anon;
