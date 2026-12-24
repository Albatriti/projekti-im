-- Vetëm në Postgres të izoluar, pas migrimit 20261224001200. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id, email) values ('00000000-0000-0000-0000-000000000005', 'klientja-tjeter@example.test');
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare s bigint; m int; t timestamptz := ((date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7) + time '10:00') at time zone 'Europe/Belgrade'; a bigint; i int;
begin
  select id, duration_min into s, m from public.services where name = 'Prerje flokësh';
  for i in 1..4 loop
    insert into public.appointments(service_id, starts_at, ends_at)
    values (s, t + i * interval '1 hour', t + i * interval '1 hour' + make_interval(mins => m)) returning id into a;
    perform set_config('t.a' || i, a::text, true);
  end loop;
  update public.appointments set status = 'anuluar' where id = current_setting('t.a3')::bigint;
end $$;

set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select public.vendos_per_terminin(current_setting('t.a1')::bigint, 'refuzuar', 'Salloni është i mbyllur.');
select public.vendos_per_terminin(current_setting('t.a2')::bigint, 'konfirmuar', null);
select public.anulo_nga_salloni(current_setting('t.a2')::bigint, 'Punonjësja mungon.');
select public.vendos_per_terminin(current_setting('t.a4')::bigint, 'refuzuar', 'Shënim i vjetër privat');
reset role;
-- Arsye e shkruar para këtij ndryshimi.
update salon_private.appointment_decisions set shown_to_customer = false where appointment_id = current_setting('t.a4')::bigint;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin
  if (select count(*) from public.arsyet_e_mia()) <> 4 then raise exception 'Numri i gabuar'; end if;
  if not exists (select from public.arsyet_e_mia() where appointment_id = current_setting('t.a1')::bigint and actor = 'salloni' and reason = 'Salloni është i mbyllur.') then raise exception 'Refuzimi pa arsye'; end if;
  if not exists (select from public.arsyet_e_mia() where appointment_id = current_setting('t.a2')::bigint and actor = 'salloni' and reason = 'Punonjësja mungon.') then raise exception 'Anulimi pa arsye'; end if;
  if not exists (select from public.arsyet_e_mia() where appointment_id = current_setting('t.a3')::bigint and actor = 'klientja' and reason is null) then raise exception 'Anulimi i vetë klientes'; end if;
  if not exists (select from public.arsyet_e_mia() where appointment_id = current_setting('t.a4')::bigint and reason is null) then raise exception 'Arsyeja e vjetër doli'; end if;
  begin perform 1 from salon_private.cancellations; raise exception 'Tabela private u lexua'; exception when insufficient_privilege then null; end;
end $$;
-- Klientja tjetër dhe pronari nuk marrin asgjë nga këto.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000005';
do $$ begin if exists (select from public.arsyet_e_mia()) then raise exception 'Klientja tjetër i pa arsyet'; end if; end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin if exists (select from public.arsyet_e_mia()) then raise exception 'Pronari mori arsye të huaja'; end if; end $$;
set local role anon;
do $$ begin
  begin perform public.arsyet_e_mia(); raise exception 'Anon e thirri'; exception when insufficient_privilege then null; end;
end $$;
rollback;
