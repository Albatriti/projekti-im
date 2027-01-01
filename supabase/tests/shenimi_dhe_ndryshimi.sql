-- Vetëm në Postgres të izoluar, pas migrimit 20270101001600 dhe te-dhenat-e-sallonit.sql. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
set constraints all immediate; -- kontrolli i listës së pritjes kryhet menjëherë, që prova të mund të ndryshojë tabelat
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001') on conflict do nothing;
delete from public.appointments;
delete from public.salon_notifications;
select set_config('t.h', ((date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7)::timestamp at time zone 'Europe/Belgrade')::text, true);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare h timestamptz := current_setting('t.h'); flok bigint; grim bigint; v uuid; a bigint; d date := (h at time zone 'Europe/Belgrade')::date;
begin
  select id into flok from public.services where name = 'Prerje flokësh'; -- 30 min
  select id into grim from public.services where name = 'Grim dite';
  begin perform public.rezervo_viziten(array[flok], h + interval '10h', repeat('x', 301)); raise exception 'Shënim i gjatë'; exception when sqlstate '22023' then null; end;
  v := public.rezervo_viziten(array[flok,grim], h + interval '10h', '  Kam flokë të gjatë  ');
  if (select count(*) from public.shenimet_e_mia() where note = 'Kam flokë të gjatë') <> 2 then raise exception 'Shënimi i vizitës'; end if;
  perform public.rezervo_viziten(array[flok], h + interval '15h', '   ');
  if (select count(*) from public.shenimet_e_mia()) <> 2 then raise exception 'Shënim bosh u ruajt'; end if;
  select id into a from public.appointments where visit_id = v and service_id = flok;
  perform set_config('t.a', a::text, true);
  begin perform * from salon_private.booking_notes; raise exception 'Tabela e hapur'; exception when insufficient_privilege then null; end;
  begin perform public.shenimi_i_klientes(a); raise exception 'Klientja në panel'; exception when insufficient_privilege then null; end;

  -- Oraret: vetja nuk e pengon (10:30 mbivendos 10:00–10:30 + përgatitjen), por termini tjetër i 15:00 po; ora e tanishme nuk del.
  if not exists (select from public.oraret_per_ndryshim(a, d, 1) where starts_at = h + interval '10h30min')
    or exists (select from public.oraret_per_ndryshim(a, d, 1) where starts_at in (h + interval '10h', h + interval '13h', h + interval '14h30min', h + interval '15h', h + interval '18h'))
    or exists (select from public.oraret_per_ndryshim(a, d, 14) x where (x.starts_at at time zone 'Europe/Belgrade')::date > (now() at time zone 'Europe/Belgrade')::date + 14)
  then raise exception 'Oraret për ndryshim'; end if;
end $$;

-- Tjetra nuk e prek dot
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ declare h timestamptz := current_setting('t.h'); a bigint := current_setting('t.a'); begin
  if exists (select from public.shenimet_e_mia()) then raise exception 'Sheh shënimin e tjetrës'; end if;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '11h'); raise exception 'Ndryshoi të tjetrës'; exception when sqlstate 'PT409' then null; end;
  begin perform public.oraret_per_ndryshim(a, (h at time zone 'Europe/Belgrade')::date, 1); raise exception 'Oraret e tjetrës'; exception when sqlstate 'PT409' then null; end;
end $$;

-- Salloni e pranon; pastaj klientja e ndryshon dhe duhet pranuar përsëri
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ declare a bigint := current_setting('t.a'); begin
  if public.shenimi_i_klientes(a) <> 'Kam flokë të gjatë' then raise exception 'Salloni nuk e sheh'; end if;
  perform public.vendos_per_terminin(a, 'konfirmuar');
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ declare h timestamptz := current_setting('t.h'); a bigint := current_setting('t.a'); begin
  begin perform public.ndrysho_terminin_tim(a, h + interval '9h', h + interval '11h'); raise exception 'Gjendje e vjetër'; exception when sqlstate 'PT409' then null; end;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '10h'); raise exception 'E njëjta orë'; exception when sqlstate '22023' then null; end;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '13h'); raise exception 'Në pushim'; exception when sqlstate 'PT422' then null; end;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '15h'); raise exception 'Mbi tjetrin'; exception when exclusion_violation then null; end;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '21 days 10h'); raise exception 'Shumë larg'; exception when sqlstate 'PT429' then null; end;
  begin perform public.ndrysho_terminin_tim(a, h + interval '10h', now() + interval '1h'); raise exception 'Shumë afër'; exception when sqlstate 'PT429' then null; end;
  if (select (starts_at, status)::text from public.appointments where id = a) <> (h + interval '10h', 'konfirmuar')::text then raise exception 'Dështimi la gjurmë'; end if;
  perform public.ndrysho_terminin_tim(a, h + interval '10h', h + interval '11h30min');
  if (select (starts_at, ends_at, status)::text from public.appointments where id = a) <> (h + interval '11h30min', h + interval '12h', 'ne_pritje')::text
  then raise exception 'Ndryshimi'; end if;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ declare a bigint := current_setting('t.a'); j jsonb; begin
  if (select count(*) from public.salon_notifications where kind = 'rescheduled' and appointment_id = a and note like '%10:00 → %11:30') <> 1 then raise exception 'Njoftimi'; end if;
  perform public.vendos_per_terminin(a, 'konfirmuar');
  j := public.historia_e_terminit(a);
  if (select count(*) from jsonb_array_elements(j) x where x->>'kind' = 'konfirmuar') <> 2
    or (select count(*) from jsonb_array_elements(j) x where x->>'kind' = 'zhvendosur' and x->>'actor' = 'klientja') <> 1 then raise exception 'Historia: %', j; end if;
end $$;

-- Kufiri i ndryshimeve dhe kufiri i orëve
reset role;
insert into salon_private.reschedule_history(appointment_id, old_start, old_end, new_start, new_end, actor)
select current_setting('t.a')::bigint, now(), now(), now(), now(), 'klientja' from generate_series(1, 4);
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ declare h timestamptz := current_setting('t.h'); begin
  perform public.ndrysho_terminin_tim(current_setting('t.a')::bigint, h + interval '11h30min', h + interval '9h'); raise exception 'Pa kufi ndryshimesh';
exception when sqlstate 'PT429' then null; end $$;
reset role;
delete from salon_private.reschedule_history;
update salon_private.booking_settings set cancel_hours = 72;
update public.appointments set status = 'konfirmuar' where status = 'ne_pritje';
alter table public.appointments disable trigger user;
update public.appointments set starts_at = now() + interval '10h', ends_at = now() + interval '10h30min' where id = current_setting('t.a')::bigint;
alter table public.appointments enable trigger user;
set local role authenticated;
do $$ declare h timestamptz := current_setting('t.h'); begin
  perform public.ndrysho_terminin_tim(current_setting('t.a')::bigint, now() + interval '10h', h + interval '9h'); raise exception 'Kufiri i orëve';
exception when sqlstate 'PT429' then null; end $$;
set local request.jwt.claim.sub = '';
set local role anon;
do $$ begin perform public.ndrysho_terminin_tim(1, now(), now()); raise exception 'Pa llogari'; exception when insufficient_privilege then null; end $$;
rollback;
