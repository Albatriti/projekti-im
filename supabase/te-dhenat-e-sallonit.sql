-- Të dhënat e vërteta të Sibel Glam Studio, sipas përgjigjeve të pronares (dhjetor 2026).
-- Përshkrimet e shërbimeve u propozuan me ndihmën e AI dhe i miratoi pronarja (janar 2027).
-- Ekzekutohet pas migrimit 20261230001300. Mund të ekzekutohet përsëri pa krijuar dyfishime.
-- Terminet ekzistuese nuk ndryshojnë: ruajnë kohën dhe çmimin që kishin.
begin;

create temp table te_rejat on commit drop as
select c.id as category_id, v.* from (values
  ('Flokë', 'Prerje flokësh',      8, 30, 1, 'Prerje sipas formës dhe gjatësisë që dëshiron.'),
  ('Flokë', 'Fenirim',             5, 30, 2, 'Tharje dhe formësim i flokëve me fen, për pamje të rregullt dhe me volum.'),
  ('Flokë', 'Ngjyrosje flokësh',  20, 120, 3, 'Ngjyrosje në nuancën që zgjedh bashkë me stilisten. Çmimi ndryshon sipas gjatësisë dhe dendësisë së flokëve. Çmimin e saktë ta thotë salloni.'),
  ('Flokë', 'Balayage',           90, 180, 4, 'Zbardhje graduale e flokëve, me kalim të butë nga rrënjët te majat. Çmimi ndryshon sipas gjatësisë dhe dendësisë së flokëve. Çmimin e saktë ta thotë salloni.'),
  ('Flokë', 'Shatir',             35, 150, 5, 'Fije më të çelëta nëpër flokë, për më shumë dritë dhe thellësi. Çmimi ndryshon sipas gjatësisë dhe dendësisë së flokëve. Çmimin e saktë ta thotë salloni.'),
  ('Flokë', 'Ondulim flokësh',    15, 45, 6, 'Valë ose kaçurrela, të buta ose më të theksuara, sipas dëshirës.'),
  ('Flokë', 'Frizurë solemne',    20, 60, 7, 'Frizurë për dasmë, fejesë ose festë, e përshtatur me veshjen dhe rastin.'),
  ('Grim', 'Grim dite',           20, 45, 1, 'Grim i lehtë dhe natyral, për punë, takime ose gjatë ditës.'),
  ('Grim', 'Grim mbrëmjeje',      30, 60, 2, 'Grim më i theksuar, për festa dhe dalje në mbrëmje.'),
  ('Grim', 'Grim nusërie',       200, 90, 3, 'Grim për ditën e dasmës, i përshtatur me fustanin dhe stilin tënd.'),
  ('Thonj', 'Manikyr klasik',     10, 30, 1, 'Rregullim i thonjve dhe i kutikulave në duar.'),
  ('Thonj', 'Manikyr me xhel',    15, 90, 2, 'Manikyr me xhel, në ngjyrën që zgjedh vetë.'),
  ('Thonj', 'Pedikyr',            20, 45, 3, 'Rregullim i thonjve dhe kujdes për këmbët.'),
  ('Thonj', 'Zgjatje thonjsh',    25, 120, 4, 'Thonj më të gjatë, në formën dhe gjatësinë që dëshiron.'),
  ('Thonj', 'Rimbushje thonjsh',  18, 90, 5, 'Mbushje e pjesës së rritur te thonjtë e zgjatur.'),
  ('Thonj', 'Heqje manikyri',      5, 15, 6, 'Heqje e kujdesshme e materialit të vjetër nga thonjtë.'),
  ('Vetulla & qerpikë', 'Rregullim vetullash',  5, 15, 1, 'Formësim i vetullave sipas tipareve të fytyrës.'),
  ('Vetulla & qerpikë', 'Laminim vetullash',   10, 45, 2, 'Qimet e vetullave drejtohen dhe fiksohen, që vetullat të duken më të plota.'),
  ('Vetulla & qerpikë', 'Ngjyrosje vetullash',  5, 15, 3, 'Ngjyrë që i bën vetullat më të dukshme, në nuancën që të shkon.'),
  ('Vetulla & qerpikë', 'Zgjatje qerpikësh',   35, 120, 4, 'Qerpikë të vendosur mbi të tutë, për pamje më të gjatë dhe më të plotë.'),
  ('Vetulla & qerpikë', 'Laminim qerpikësh',   20, 45, 5, 'Ngre dhe lakon qerpikët e tu natyralë, pa zgjatje.'),
  ('Vetulla & qerpikë', 'Depilim fytyre',       8, 20, 6, 'Heqje e qimeve të padëshiruara nga fytyra.')
) v(kategoria, emri, cmimi, minuta, renditja, pershkrimi)
left join public.categories c on c.name = v.kategoria;

do $$ begin
  if exists (select from te_rejat where category_id is null) then raise exception 'Një kategori nuk u gjet. Asgjë nuk u ndryshua.'; end if;
end $$;

update public.services s set price = t.cmimi, duration_min = t.minuta, sort_order = t.renditja, description = t.pershkrimi
from te_rejat t where s.category_id = t.category_id and s.name = t.emri;
insert into public.services(category_id, name, price, duration_min, sort_order, description)
select t.category_id, t.emri, t.cmimi, t.minuta, t.renditja, t.pershkrimi from te_rejat t
where not exists (select from public.services s where s.category_id = t.category_id and s.name = t.emri);

-- Orari: e hënë–e premte 09:00–18:00, e shtunë 09:00–17:00, e diel pushim.
update salon_private.schedule_rules set opens = '09:00', closes = case when weekday = 6 then time '17:00' else time '18:00' end
where kind = 'weekly' and category_id is null and weekday between 1 and 6;

update salon_private.booking_settings set break_opens = '13:00', break_closes = '13:30', buffer_min = 10,
  min_notice_hours = 2, cancel_hours = 6, advance_days = 14 where id;

-- Tri punonjëse: 1 = flokë, 2 = grim + vetulla e qerpikë, 3 = thonj.
insert into salon_private.category_staff(category_id, staff)
select id, case name when 'Flokë' then 1 when 'Thonj' then 3 else 2 end from public.categories
where name in ('Flokë', 'Grim', 'Thonj', 'Vetulla & qerpikë')
on conflict (category_id) do update set staff = excluded.staff;

insert into public.salon_information(id, name, description, address)
values (true, 'Sibel Glam Studio', 'Sibel Glam Studio është një sallon modern bukurie në Istog, ku ofrojmë shërbime profesionale për flokë, grim, thonj, vetulla dhe qerpikë. Synojmë që çdo kliente të ndihet e veçantë dhe të largohet nga salloni e kënaqur me pamjen e saj.', 'Rr. Lidhja e Prizrenit')
on conflict (id) do update set name = excluded.name, description = excluded.description, address = excluded.address;

-- Nëse një termin i ardhshëm do të mbetej jashtë orarit të ri, asgjë nuk ruhet.
do $$ begin
  if exists (select from salon_private.schedule_conflicts) then
    raise exception 'Ka termine të ardhshme jashtë orarit të ri. Asgjë nuk u ndryshua.'; end if;
end $$;

commit;
