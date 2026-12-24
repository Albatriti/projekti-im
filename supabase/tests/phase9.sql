\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$
declare s bigint; d date:=date_trunc('week',now() at time zone 'Europe/Belgrade')::date+7;
 t timestamptz:=(d+time '10:00') at time zone 'Europe/Belgrade'; a bigint;
begin
 select id into s from public.services where name='Prerje flokësh';
 insert into public.appointments(service_id,starts_at,ends_at) values(s,t,t+interval '45min') returning id into a;
 perform set_config('fixit.a',a::text,true);
 perform set_config('fixit.t',t::text,true);
 perform public.ruaj_pritjen(s,d+6);
 if (select count(*) from public.lista_e_pritjes())<>1 then raise exception 'Waitlist missing'; end if;
 begin
  perform public.zhvendos_terminin(a,t,t+interval '2 hours');
  raise exception 'Customer could move appointment';
 exception when insufficient_privilege then null; end;
 if exists(select from public.alternativa_termini(s,t) where starts_at=t)
 then raise exception 'Occupied slot was suggested'; end if;
end $$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
do $$ begin
 if exists(select from public.lista_e_pritjes()) then raise exception 'Waitlist leaked'; end if;
end $$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$
declare a bigint:=current_setting('fixit.a')::bigint;
 t timestamptz:=current_setting('fixit.t')::timestamptz; d date:=(t at time zone 'Europe/Belgrade')::date;
begin
 if (select first_slot from public.lista_e_pritjes(true)) is not null then raise exception 'Closed day visible'; end if;
 perform public.ruaj_rregullin_e_orarit('exception',null,null,d+6,'10:00','13:00');
 if (select first_slot from public.lista_e_pritjes(true)) is null then raise exception 'New opening not matched'; end if;
 perform public.ruaj_rregullin_e_orarit('block',null,null,d,'11:00','12:00');
 begin
  perform public.zhvendos_terminin(a,t,t+interval '1 hour');
  raise exception 'Blocked move succeeded';
 exception when sqlstate 'PT422' then null; end;
 perform public.zhvendos_terminin(a,t,t+interval '2 hours');
 begin
  perform public.zhvendos_terminin(a,t,t+interval '3 hours');
  raise exception 'Stale move succeeded';
 exception when sqlstate 'PT409' then null; end;
 perform public.pasqyra_e_orarit(d-30,d-14);
end $$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$ declare a bigint:=current_setting('fixit.a')::bigint; t timestamptz:=current_setting('fixit.t')::timestamptz;
begin
 if not exists(select from public.appointments where id=a and starts_at=t+interval '2 hours' and ends_at-starts_at=interval '45min' and booked_price is not null)
 or not exists(select from public.salon_notifications where appointment_id=a and kind='rescheduled')
 then raise exception 'Customer move/history signal missing'; end if;
 perform public.mbyll_pritjen((select id from public.lista_e_pritjes()));
 if exists(select from public.lista_e_pritjes()) then raise exception 'Waitlist close failed'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from salon_private.reschedule_history)<>1 then raise exception 'Move history missing'; end if;
end $$;
rollback;
\echo Phase 9 SQL assertions passed.
