-- J9: profili i klientes (emri, telefoni) dhe shërbimet e preferuara.
--
-- KUJDES: tabelat DHE policies RLS në këtë skedar i ka shkruar asistenti AI (Claude),
-- me lejen e Albatritit (Faza 9). Rregulli i kursit kërkon që policies të shkruhen pa AI,
-- prandaj kjo i tregohet Agonit. Ekipi i lexoi, i kuptoi dhe i ekzekutoi vetë.
--
-- Ekzekutohet pas j8-fshij-llogarine.sql. "if not exists" / "drop policy if exists"
-- lejojnë Run sërish pas një gabimi.
-- Fshirja e llogarisë (fshij_llogarine) i fshin edhe këto rreshta: "on delete cascade".

-- #region profili
-- 1) Profili: një rresht për çdo llogari. id = id-ja e llogarisë (auth.users).
create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  emri text not null check (char_length(btrim(emri)) between 2 and 60),
  -- Opsional. Vetëm shifra, hapësira dhe "+" në fillim, p.sh. +383 44 123 456
  telefoni text check (telefoni is null or telefoni ~ '^\+?[0-9 ]{6,20}$'),
  updated_at timestamptz not null default now()
);

-- Dera e mbyllur, pastaj vetëm lejet që duhen: vizitorët (anon) s'kanë asnjë qasje.
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "klientja lexon profilin e vet" on public.profiles;
create policy "klientja lexon profilin e vet"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "klientja krijon profilin e vet" on public.profiles;
create policy "klientja krijon profilin e vet"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "klientja ndryshon profilin e vet" on public.profiles;
create policy "klientja ndryshon profilin e vet"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Salloni (ana e Leartit) do të ketë nevojë ta lexojë emrin e klientes që ka rezervuar.
-- Ajo policy shtohet kur të jetë gati roli "salloni"; tani s'e lexon askush tjetër.
-- #endregion

-- #region preferuarit
-- 2) Të preferuarit: çifti (klientja, shërbimi). Primary key ndalon dyfishimin.
create table if not exists public.favorites (
  klienti_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  service_id bigint not null references public.services (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (klienti_id, service_id)
);

alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
-- Pa "update": një i preferuar vetëm shtohet ose hiqet.
grant select, insert, delete on public.favorites to authenticated;

drop policy if exists "klientja lexon të preferuarit e vet" on public.favorites;
create policy "klientja lexon të preferuarit e vet"
  on public.favorites for select to authenticated
  using (klienti_id = (select auth.uid()));

drop policy if exists "klientja shton të preferuar për vete" on public.favorites;
create policy "klientja shton të preferuar për vete"
  on public.favorites for insert to authenticated
  with check (klienti_id = (select auth.uid()));

drop policy if exists "klientja heq të preferuarit e vet" on public.favorites;
create policy "klientja heq të preferuarit e vet"
  on public.favorites for delete to authenticated
  using (klienti_id = (select auth.uid()));
-- #endregion
