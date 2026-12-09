-- J7: terminet (rezervimet) e klienteve.
-- Ekzekutohet një herë në Supabase → SQL Editor, pas j7-sherbimet.sql.
--
-- Leje dhe policy për tabelën appointments NUK ka këtu: i shkruan ekipi vetë
-- (shih supabase/j7-terminet-rls.sql). Deri atëherë askush s'e lexon as s'e shkruan.

begin;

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

commit;
