-- J7: një orar për çdo kategori (Flokë, Grim, Thonj, Vetulla & qerpikë).
-- Thonj në 11:00 dhe flokë në 11:00 lejohen njëkohësisht;
-- dy shërbime të së njëjtës kategori në të njëjtën kohë jo.
-- Ekzekutohet një herë në Supabase → SQL Editor, pas j7-terminet.sql dhe j7-terminet-rls.sql.
-- Policy-të nuk ndryshojnë.

begin;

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

commit;
