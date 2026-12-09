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

-- 3) Një sallon i vetëm prove: lokali i parë. Emri ndërrohet kur ta zgjedhim sallonin e vërtetë.
--    Kategoria këtu është vetëm specializimi kryesor; shërbimet e tjera vijnë më vonë me tabelën services.
--    Pronari është llogaria e provës e javës 6 (ndërroje email-in nëse përdor llogari tjetër).
insert into public.providers (business_name, category_id, city, starting_price, rating, pronari_id)
select 'Beauty Studio Elira', c.id, 'Prishtinë', 10.00, 0,
       (select id from auth.users where email = 'albatrit@fixit.test')
from public.categories c
where c.name = 'Flokë';

commit;
