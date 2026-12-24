-- Fresh Supabase baseline derived from the checked-in salon schema and J7-J9 SQL.

-- Supabase supplies auth.users, auth.uid(), anon, authenticated, and extensions.

-- Existing deployments must reconcile the baseline before using this migration.

begin;

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  sort_order int not null default 0
);

alter table public.categories enable row level security;

revoke all on public.categories from public, anon, authenticated;

grant select on public.categories to authenticated;

create policy "të kyçurit lexojnë kategoritë" on public.categories for select to authenticated using (true);

insert into public.categories (name, sort_order) values
  ('Flokë', 1),
  ('Grim', 2),
  ('Thonj', 3),
  ('Vetulla & qerpikë', 4);

-- Source: j7-sherbimet.sql

-- FixIt është për NJË beauty sallon (shih HARTA.md).
-- Kjo skriptë krijon tabelën e shërbimeve të sallonit dhe i mbush.
-- Ekzekutohet një herë në Supabase → SQL Editor, PAS j7-beauty-sallon.sql.
--
-- Leje dhe policy për lexim NUK ka këtu: i shkruan ekipi vetë
-- (shih supabase/j7-lexim-publik.sql). Deri atëherë askush s'e lexon tabelën.


-- Shërbimet e sallonit, secili në një kategori (Flokë, Grim, Thonj, Vetulla & qerpikë)
create table if not exists public.services (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id),
  name text not null unique check (char_length(name) between 2 and 80),
  duration_min int not null check (duration_min between 5 and 480),
  price numeric(8, 2) not null check (price >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Dera e mbyllur, si në javën 6: RLS ndezur, pa leje deri sa t'i shtojmë vetë.
alter table public.services enable row level security;
revoke all on public.services from anon, authenticated;

-- Shërbimet e para (çmimet dhe kohëzgjatjet ndryshohen kur ta kemi sallonin e vërtetë)
insert into public.services (category_id, name, duration_min, price, sort_order)
select c.id, v.emri, v.minuta, v.cmimi, v.renditja
from (values
  ('Flokë',             'Prerje flokësh',        45,  10.00, 1),
  ('Flokë',             'Fenirim',               30,   8.00, 2),
  ('Flokë',             'Ngjyrosje flokësh',    120,  30.00, 3),
  ('Flokë',             'Balayage',             180,  60.00, 4),
  ('Grim',              'Grim dite',             45,  20.00, 1),
  ('Grim',              'Grim mbrëmjeje',        60,  30.00, 2),
  ('Grim',              'Grim nusërie',         120,  80.00, 3),
  ('Thonj',             'Manikyr klasik',        45,  10.00, 1),
  ('Thonj',             'Manikyr me xhel',       60,  15.00, 2),
  ('Thonj',             'Pedikyr',               60,  15.00, 3),
  ('Thonj',             'Zgjatje thonjsh',       90,  25.00, 4),
  ('Vetulla & qerpikë', 'Rregullim vetullash',   15,   5.00, 1),
  ('Vetulla & qerpikë', 'Laminim vetullash',     45,  15.00, 2),
  ('Vetulla & qerpikë', 'Zgjatje qerpikësh',     90,  30.00, 3)
) as v(kategoria, emri, minuta, cmimi, renditja)
join public.categories c on c.name = v.kategoria
on conflict (name) do nothing;

-- Source: j7-lexim-publik.sql

-- J7: shërbimet dhe kategoritë shihen edhe pa llogari (vetëm lexim).
-- Shkruar nga ekipi, pa AI. Ekzekutohet në Supabase → SQL Editor, pas j7-sherbimet.sql.

-- Kategoritë për vizitorët (anon)
grant select on public.categories to anon;
create policy "vizitorët lexojnë kategoritë" on public.categories for select to anon using (true);

-- Shërbimet për të gjithë (anon, authenticated)
grant select on public.services to anon, authenticated;
create policy "të gjithë lexojnë shërbime" on public.services for select to anon, authenticated using (true);

-- Source: j7-terminet.sql

-- J7: terminet (rezervimet) e klienteve.
-- Ekzekutohet një herë në Supabase → SQL Editor, pas j7-sherbimet.sql.
--
-- Leje dhe policy për tabelën appointments NUK ka këtu: i shkruan ekipi vetë
-- (shih supabase/j7-terminet-rls.sql). Deri atëherë askush s'e lexon as s'e shkruan.


-- 1) Tabela e termineve
create table if not exists public.appointments (
  id bigint generated always as identity primary key,
  service_id bigint not null references public.services (id),
  -- Klientja që e rezervoi. Plotësohet vetë nga sesioni, si pronari_id te providers.
  klienti_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'ne_pritje'
    check (status in ('ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index if not exists appointments_klienti_idx on public.appointments (klienti_id);
create index if not exists appointments_koha_idx on public.appointments (starts_at);

-- 2) Pa mbivendosje: dy termine aktive nuk mund të zënë të njëjtën kohë.
--    Salloni ka një orar të përbashkët (HARTA.md), prandaj një termin në një kohë.
--    Edhe nëse dy kliente shtypin "Rezervo" në të njëjtën sekondë, databaza e pranon vetëm njërën.
alter table public.appointments drop constraint if exists appointments_pa_mbivendosje;
alter table public.appointments
  add constraint appointments_pa_mbivendosje
  exclude using gist (tstzrange(starts_at, ends_at) with &&)
  where (status in ('ne_pritje', 'konfirmuar'));

-- 3) Dera e mbyllur, si në javën 6.
alter table public.appointments enable row level security;
revoke all on public.appointments from anon, authenticated;

-- 4) Oraret e zëna, pa treguar kush i ka zënë.
--    Klientja sheh vetëm terminet e veta (RLS), por për të gjetur oraret e lira
--    duhet të dijë cilat orë janë të zëna. Ky funksion kthen VETËM fillimin dhe fundin,
--    pa klienti_id, pa shërbim, pa status.
--    `security definer` = funksioni lexon tabelën me të drejtat e pronarit të tij, jo të përdoruesit.
create or replace function public.oraret_e_zena(nga timestamptz, deri timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.starts_at, a.ends_at
  from public.appointments a
  where a.status in ('ne_pritje', 'konfirmuar')
    and a.starts_at < deri
    and a.ends_at > nga
  order by a.starts_at;
$$;

revoke all on function public.oraret_e_zena(timestamptz, timestamptz) from public;
grant execute on function public.oraret_e_zena(timestamptz, timestamptz) to anon, authenticated;

-- Source: j7-terminet-rls.sql

-- J7: kush sheh dhe kush ndryshon terminet (appointments).
-- Shkruar nga ekipi. Kushtet e statusit (rreshtat me `and status = ...`) dhe
-- korrigjimi i emrit i shtoi asistenti AI me lejen e ekipit.
-- Ekzekutohet pas j7-terminet.sql.

-- Lejet për të kyçurit (authenticated): lexim, shtim dhe ndryshim
grant select, insert, update on public.appointments to authenticated;

-- 1) Klientja lexon vetëm terminet e veta
create policy "klientja lexon terminet e veta"
  on public.appointments for select to authenticated
  using (klienti_id = (select auth.uid()));

-- 2) Klientja shton termin vetëm për vete, dhe vetëm me status 'ne_pritje'
create policy "klientja shton terminet e veta"
  on public.appointments for insert to authenticated
  with check (klienti_id = (select auth.uid()) and status = 'ne_pritje');

-- 3) Klientja ndryshon vetëm terminet e veta, dhe vetëm për t'i anuluar (status 'anuluar')
create policy "klientja ndryshon terminet e veta"
  on public.appointments for update to authenticated
  using (klienti_id = (select auth.uid()))
  with check (klienti_id = (select auth.uid()) and status = 'anuluar');

-- Source: j7-orar-per-kategori.sql

-- J7: një orar për çdo kategori (Flokë, Grim, Thonj, Vetulla & qerpikë).
-- Thonj në 11:00 dhe flokë në 11:00 lejohen njëkohësisht;
-- dy shërbime të së njëjtës kategori në të njëjtën kohë jo.
-- Ekzekutohet një herë në Supabase → SQL Editor, pas j7-terminet.sql dhe j7-terminet-rls.sql.
-- Policy-të nuk ndryshojnë.


-- 1) btree_gist lejon që në kufizim të përzihet "e njëjta kategori" (=) me "kohët përplasen" (&&).
create extension if not exists btree_gist with schema extensions;

-- 2) Çdo termin e mban kategorinë e shërbimit të vet.
alter table public.appointments
  add column if not exists category_id bigint references public.categories (id);

update public.appointments a
set category_id = s.category_id
from public.services s
where s.id = a.service_id and a.category_id is null;

alter table public.appointments alter column category_id set not null;

-- 3) Kategoria plotësohet vetë nga shërbimi, që klientja të mos mund të dërgojë kategori të gabuar.
create or replace function public.vendos_kategorine_e_terminit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select s.category_id into new.category_id
  from public.services s
  where s.id = new.service_id;
  return new;
end;
$$;

drop trigger if exists appointments_kategoria on public.appointments;
create trigger appointments_kategoria
  before insert or update of service_id on public.appointments
  for each row execute function public.vendos_kategorine_e_terminit();

-- 4) Kufizimi i ri: pa mbivendosje brenda së njëjtës kategori.
alter table public.appointments drop constraint if exists appointments_pa_mbivendosje;
alter table public.appointments
  add constraint appointments_pa_mbivendosje
  exclude using gist (category_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('ne_pritje', 'konfirmuar'));

-- 5) Oraret e zëna tani lexohen për një kategori. Funksioni i vjetër (pa kategori) hiqet.
drop function if exists public.oraret_e_zena(timestamptz, timestamptz);

create or replace function public.oraret_e_zena(kategoria bigint, nga timestamptz, deri timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.starts_at, a.ends_at
  from public.appointments a
  where a.category_id = kategoria
    and a.status in ('ne_pritje', 'konfirmuar')
    and a.starts_at < deri
    and a.ends_at > nga
  order by a.starts_at;
$$;

revoke all on function public.oraret_e_zena(bigint, timestamptz, timestamptz) from public;
grant execute on function public.oraret_e_zena(bigint, timestamptz, timestamptz) to anon, authenticated;

-- Source: j8-fshij-llogarine.sql

-- Java 8: fshirja e llogarisë nga vetë klientja (e kërkon Google Play).
--
-- Aplikacioni s'mund ta fshijë vetë një përdorues nga auth.users (kjo kërkon
-- çelësin service_role, që s'vendoset KURRË në aplikacion). Prandaj e bën
-- ky funksion në server: "security definer" do të thotë që ekzekutohet me të
-- drejtat e pronarit të funksionit, por fshin VETËM llogarinë e atij që e thërret
-- (auth.uid()), kurrë një llogari tjetër.
--
-- Terminet e klientes fshihen vetë: appointments.klienti_id ka "on delete cascade".
--
-- Thirrja nga aplikacioni: supabase.rpc('fshij_llogarine')

create or replace function public.fshij_llogarine()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Duhet të hysh në llogari për ta fshirë.';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

-- Vetëm përdoruesit e kyçur mund ta thërrasin; vizitorët (anon) jo.
revoke all on function public.fshij_llogarine() from public, anon;
grant execute on function public.fshij_llogarine() to authenticated;

-- Source: j9-profili-preferuarit.sql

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

commit;
