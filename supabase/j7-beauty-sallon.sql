-- FixIt ngushtohet te beauty sallonet (shih HARTA.md).
-- Ekzekutohet një herë në Supabase → SQL Editor.
-- Policy-të dhe lejet NUK ndryshojnë: këtu ndërrohen vetëm të dhënat.
--
-- KUJDES: fshin ofruesit e provës (berberë, elektricistë, mekanikë...)
-- dhe kategoritë e vjetra. Janë vetëm të dhëna prove nga java 5.

begin;

-- 1) Hiqen ofruesit dhe kategoritë e vjetra
delete from public.providers;
delete from public.categories;

-- 2) Katër kategoritë e sallonit
insert into public.categories (name, sort_order) values
  ('Flokë', 1),
  ('Grim', 2),
  ('Thonj', 3),
  ('Vetulla & qerpikë', 4);

-- 3) Disa sallone prove. Pronari është llogaria e provës e javës 6
--    (ndërroje email-in nëse përdor llogari tjetër).
insert into public.providers (business_name, category_id, city, starting_price, rating, pronari_id)
select v.emri, c.id, v.qyteti, v.cmimi, v.vleresimi,
       (select id from auth.users where email = 'albatrit@fixit.test')
from (values
  ('Beauty Studio Elira', 'Flokë',             'Prishtinë', 10.00, 4.8),
  ('Nail Bar Rina',       'Thonj',             'Prishtinë', 12.00, 4.7),
  ('Glam by Arta',        'Grim',              'Prizren',   25.00, 4.9),
  ('Sallon Bukuria',      'Flokë',             'Pejë',       8.00, 4.5),
  ('Lash & Brow Studio',  'Vetulla & qerpikë', 'Gjilan',     7.00, 4.6),
  ('Nails by Dona',       'Thonj',             'Ferizaj',   10.00, 4.4)
) as v(emri, kategoria, qyteti, cmimi, vleresimi)
join public.categories c on c.name = v.kategoria;

commit;
