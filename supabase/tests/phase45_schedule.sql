-- Run after the fresh baseline and all owner migrations on a disposable database.
\set ON_ERROR_STOP on
begin;
set constraints all immediate; -- kontrolli i listës së pritjes kryhet menjëherë, që prova të mund të ndryshojë tabelat
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');
-- Simulate an appointment created before the scheduling migration.
do $$
begin
  if current_database() <> 'fixit_phase2_test' then
    raise exception 'Use the disposable fixit_phase2_test database';
  end if;
end;
$$;
alter table public.appointments disable trigger appointments_validate_schedule;
with historical as (
  insert into public.appointments(service_id,klienti_id,starts_at,ends_at,status)
  select id,null,now()-interval '2 days',now()-interval '2 days'+make_interval(mins=>duration_min),'konfirmuar'
  from public.services where name='Prerje flokësh'
  returning id
)
insert into salon_private.manual_customers(appointment_id,customer_name)
select id,'phase5 historical fixture' from historical;
alter table public.appointments enable trigger appointments_validate_schedule;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
begin
  begin
    perform public.permbledhja_e_sallonit();
    raise exception 'Customer saw owner dashboard';
  exception when insufficient_privilege then null; end;
  begin
    perform public.orari_i_sallonit();
    raise exception 'Customer saw private schedule';
  exception when insufficient_privilege then null; end;
  begin
    perform public.shto_termin_manual(1,now(),'Private Name');
    raise exception 'Customer manual insert succeeded';
  exception when insufficient_privilege then null; end;
  begin
    perform public.kryej_terminin(1);
    raise exception 'Customer completion succeeded';
  exception when insufficient_privilege then null; end;
end;
$$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare
  d date := (date_trunc('week', now() at time zone 'Europe/Belgrade') + interval '7 days')::date;
  s public.services%rowtype;
  t timestamptz;
  id_manual bigint;
  kal jsonb;
begin
  select * into strict s from public.services where name = 'Prerje flokësh';
  t := (d + time '10:00') at time zone 'Europe/Belgrade';
  perform public.ruaj_rregullin_e_orarit('break',s.category_id,null,d,'12:00','13:00');
  perform public.ruaj_rregullin_e_orarit('exception',null,null,d+6,'10:00','12:00');
  if not exists(select from public.oraret_e_rezervimit(s.id,d+6,1)) then raise exception 'Exceptional Sunday did not open'; end if;
  perform public.ruaj_rregullin_e_orarit('holiday',null,null,d+6,'00:00','24:00');
  if exists(select from public.oraret_e_rezervimit(s.id,d+6,1)) then raise exception 'Holiday did not close Sunday'; end if;
  if exists(select from public.oraret_e_rezervimit(s.id,d,1) x
    where x.starts_at < (d + time '13:00') at time zone 'Europe/Belgrade'
      and x.starts_at + make_interval(mins=>s.duration_min) > (d + time '12:00') at time zone 'Europe/Belgrade')
  then raise exception 'Break allowed a crossing slot'; end if;
  id_manual := public.shto_termin_manual(s.id,t,'Synthetic Walk-in','Private note');
  if (public.detajet_shtese_te_terminit(id_manual)->>'notes') is distinct from 'Private note'
    or (select customer_name from public.kerko_terminet_e_sallonit(id_manual)) is distinct from 'Synthetic Walk-in'
  then raise exception 'Private manual detail missing'; end if;
  if exists(select from public.oraret_e_rezervimit(s.id,d,1) where starts_at = t)
  then raise exception 'Manual booking left the slot open'; end if;
  begin
    perform public.shto_termin_manual(s.id,t,'Overlap');
    raise exception 'Manual overlap accepted';
  exception when exclusion_violation then null; end;
  begin
    perform public.ruaj_rregullin_e_orarit('block',null,null,d,'10:00','11:00');
    raise exception 'Existing confirmed booking was invalidated';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.kryej_terminin(id_manual);
    raise exception 'Future appointment completed';
  exception when sqlstate 'PT409' then null; end;
  kal := public.kalendari_i_sallonit(d,7,s.category_id,s.id);
  if jsonb_array_length(kal->'appointments') <> 1 or jsonb_array_length(kal->'periods') <> 7
    or public.permbledhja_e_sallonit()->>'pending' <> '0'
  then raise exception 'Dashboard or calendar projection mismatch'; end if;
  perform set_config('fixit.test.service',s.id::text,true);
  perform set_config('fixit.test.date',d::text,true);
end;
$$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare
  s public.services%rowtype;
  d date := current_setting('fixit.test.date')::date;
  t timestamptz := (d + time '11:00') at time zone 'Europe/Belgrade';
begin
  select * into strict s from public.services where id=current_setting('fixit.test.service')::bigint;
  if exists(select from public.appointments) then raise exception 'Manual appointment leaked to customer'; end if;
  insert into public.appointments(service_id,starts_at,ends_at)
    values (s.id,t,t+make_interval(mins=>s.duration_min));
  if (select count(*) from public.appointments) <> 1 then raise exception 'Customer booking regression'; end if;
  begin
    insert into public.appointments(service_id,starts_at,ends_at)
      values (s.id,(d + time '12:00') at time zone 'Europe/Belgrade',(d + time '12:45') at time zone 'Europe/Belgrade');
    raise exception 'Break did not reject direct customer booking';
  exception when sqlstate 'PT422' then null; end;
end;
$$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare a bigint;
begin
  select id into strict a from public.kerko_terminet_e_sallonit(kerkimi=>'phase5 historical fixture');
  perform public.kryej_terminin(a);
  if public.detajet_shtese_te_terminit(a)->>'completed_at' is null then raise exception 'Completion missing'; end if;
  begin
    perform public.kryej_terminin(a);
    raise exception 'Duplicate completion succeeded';
  exception when sqlstate 'PT409' then null; end;
  if public.permbledhja_e_sallonit()->>'pending' <> '1' then raise exception 'Dashboard pending count incorrect'; end if;
end;
$$;
rollback;
\echo Phase 4 and 5 database assertions passed.
