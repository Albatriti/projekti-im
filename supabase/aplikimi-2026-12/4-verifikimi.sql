-- HAPI 4: vetëm lexon. Të gjitha duhet të kenë "OK".
select kontrolli, case when mire then 'OK' else 'NDAL' end as rezultati
from (values
  ('Asnjë termin nuk humbi', not exists (select from rezerve_2026_12.appointments r
    where not exists (select from public.appointments a where a.id = r.id))),
  ('Asnjë profil nuk humbi', not exists (select from rezerve_2026_12.profiles r
    where not exists (select from public.profiles p where p.id = r.id))),
  ('Orari publik punon', jsonb_array_length(public.orari_publik_i_sallonit() -> 'kategorite') > 0),
  ('Shërbimet lexohen', jsonb_array_length(public.katalogu_aktiv()) > 0),
  ('Policy e re e anulimit ekziston', exists (select from pg_policies where schemaname = 'public'
    and tablename = 'appointments' and policyname = 'klientja anulon terminet aktive te veta')),
  ('Njoftimet janë te Realtime', exists (select from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'salon_notifications')),
  ('RLS është ndezur kudo', not exists (select from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'salon_private') and c.relkind = 'r' and not c.relrowsecurity)),
  ('Vizitorët nuk hyjnë te të dhënat private', not has_schema_privilege('anon', 'salon_private', 'usage')
    and not has_schema_privilege('authenticated', 'salon_private', 'usage'))
) as k(kontrolli, mire);
