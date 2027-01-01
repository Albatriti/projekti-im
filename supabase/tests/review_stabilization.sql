-- Run only against disposable PostgreSQL after migration 001000.
\set ON_ERROR_STOP on
begin;
set constraints all immediate; -- kontrolli i listës së pritjes kryhet menjëherë, që prova të mund të ndryshojë tabelat
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');
do $$
declare
 d date := (now() at time zone 'Europe/Belgrade')::date;
 c bigint;
begin
 select category_id into c from public.services where name='Prerje flokësh';
 insert into salon_private.schedule_rules(kind,category_id,day,opens,closes) values
 ('exception',c,d,'09:00','17:00'),('break',c,d,'12:00','13:00');
end $$;
set local role anon;
do $$
declare body jsonb; k jsonb;
begin
 body := public.orari_publik_i_sallonit();
 select x into k from jsonb_array_elements(body->'kategorite') x where x->>'orarIndryshem'='true';
 if k is null or jsonb_array_length(k->'sot')<>2 or jsonb_array_length(k->'java')<>7
 then raise exception 'Public schedule failed to show exception, split interval or regular week'; end if;
 if has_schema_privilege(current_user,'salon_private','usage')
 then raise exception 'Anonymous role can read private schedule rules'; end if;
 begin
  perform public.detajet_shtese_te_terminit(1);
  raise exception 'Guest read owner appointment projection';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
insert into salon_private.schedule_rules(kind,day,opens,closes)
values('holiday',(now() at time zone 'Europe/Belgrade')::date,'00:00','24:00');
set local role anon;
do $$ begin
 if exists (select from jsonb_array_elements(public.orari_publik_i_sallonit()->'kategorite') x
            where jsonb_array_length(x->'sot')>0)
 then raise exception 'Holiday failed to close the schedule'; end if;
end $$;
reset role;
-- Create one synthetic legacy booking after the snapshot migration, within this rollback-only fixture.
alter table public.appointments disable trigger appointments_snapshot_service;
alter table public.appointments disable trigger appointments_limit_customer;
insert into public.appointments(service_id,klienti_id,starts_at,ends_at,status)
select id,'00000000-0000-0000-0000-000000000002',
       (d+time '10:00') at time zone 'Europe/Belgrade',
       (d+time '10:00') at time zone 'Europe/Belgrade' + make_interval(mins=>duration_min),'konfirmuar'
from public.services cross join (select date_trunc('week',now() at time zone 'Europe/Belgrade')::date+35 d) t
where name='Prerje flokësh'
returning id \gset
alter table public.appointments enable trigger appointments_snapshot_service;
alter table public.appointments enable trigger appointments_limit_customer;
select set_config('fixit.review.legacy',:'id',true);
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$
declare a bigint := current_setting('fixit.review.legacy')::bigint; d date; detail jsonb; hist jsonb; totals jsonb;
begin
 detail:=public.detajet_shtese_te_terminit(a);
 hist:=public.historia_e_klientit(a);
 if detail->>'booked_price' is not null or detail->>'current_price' is null or not exists
 (select from jsonb_array_elements(hist) x where (x->>'id')::bigint=a and x->>'current_price'=detail->>'current_price')
 then raise exception 'Legacy price projection is incorrect'; end if;
 d:=date_trunc('week',now() at time zone 'Europe/Belgrade')::date+35;
 totals:=public.statistikat_e_sallonit(d,d+1,'day');
 if (totals->>'missing_prices')::int < 1 or coalesce((totals->>'booked_value')::numeric,0) <> 0
 then raise exception 'Display fallback changed historical value'; end if;
end $$;
rollback;
\echo Review regression SQL assertions passed.
