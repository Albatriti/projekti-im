-- HAPI 1: vetëm lexon, nuk ndryshon asgjë.
-- Të gjitha rreshtat duhet të kenë "OK". Nëse ndonjë ka "NDAL", mos vazhdo.
select kontrolli, case when mire then 'OK' else 'NDAL' end as rezultati
from (values
  ('Postgres 15 ose më i ri', current_setting('server_version_num')::int >= 150000),
  ('Tabelat ekzistojnë', to_regclass('public.appointments') is not null and to_regclass('public.services') is not null
    and to_regclass('public.categories') is not null and to_regclass('public.profiles') is not null),
  ('Policy e vjetër e anulimit ekziston', exists (select from pg_policies where schemaname = 'public'
    and tablename = 'appointments' and policyname = 'klientja ndryshon terminet e veta')),
  ('Kufizimi pa mbivendosje ekziston', exists (select from pg_constraint where conname = 'appointments_pa_mbivendosje')),
  ('Funksioni oraret_e_zena ekziston', to_regprocedure('public.oraret_e_zena(bigint,timestamptz,timestamptz)') is not null),
  ('Realtime ekziston', exists (select from pg_publication where pubname = 'supabase_realtime')),
  ('Migrimet nuk janë ekzekutuar ende', to_regnamespace('salon_private') is null
    and to_regclass('public.salon_notifications') is null),
  ('Galeria nuk ekziston ende', not exists (select from storage.buckets where id = 'salon-gallery'))
) as k(kontrolli, mire);
