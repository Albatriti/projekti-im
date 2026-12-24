-- HAPI 2: kopje e të dhënave para migrimeve, brenda së njëjtës databazë.
-- Skema "rezerve_2026_12" nuk shihet nga aplikacioni: askush përveç administratorit s'ka qasje.
-- Nuk kopjon llogaritë (auth.users), sepse migrimet nuk i prekin.
begin;
create schema rezerve_2026_12;
revoke all on schema rezerve_2026_12 from public, anon, authenticated;
create table rezerve_2026_12.appointments as table public.appointments;
create table rezerve_2026_12.services     as table public.services;
create table rezerve_2026_12.categories   as table public.categories;
create table rezerve_2026_12.profiles     as table public.profiles;
create table rezerve_2026_12.favorites    as table public.favorites;
revoke all on all tables in schema rezerve_2026_12 from public, anon, authenticated;
commit;

-- Numrat në dy kolonat duhet të jenë të njëjtë.
select 'appointments' as tabela, (select count(*) from public.appointments) as origjinali, (select count(*) from rezerve_2026_12.appointments) as kopja
union all select 'services', (select count(*) from public.services), (select count(*) from rezerve_2026_12.services)
union all select 'categories', (select count(*) from public.categories), (select count(*) from rezerve_2026_12.categories)
union all select 'profiles', (select count(*) from public.profiles), (select count(*) from rezerve_2026_12.profiles)
union all select 'favorites', (select count(*) from public.favorites), (select count(*) from rezerve_2026_12.favorites);
