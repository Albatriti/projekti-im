-- FixIt është për NJË beauty sallon (shih HARTA.md).
-- Kjo skriptë krijon tabelën e shërbimeve të sallonit dhe i mbush.
-- Ekzekutohet një herë në Supabase → SQL Editor, PAS j7-beauty-sallon.sql.
--
-- Leje dhe policy për lexim NUK ka këtu: i shkruan ekipi vetë
-- (shih supabase/j7-lexim-publik.sql). Deri atëherë askush s'e lexon tabelën.

begin;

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

commit;
