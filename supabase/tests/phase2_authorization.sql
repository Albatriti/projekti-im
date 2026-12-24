-- Execute after phase2_fixture.sql on standalone PostgreSQL. All test data is rolled back.
\set ON_ERROR_STOP on
begin;

insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');

insert into public.appointments (id, service_id, klienti_id, starts_at, ends_at, status)
overriding system value
select a.id, s.id, a.uid::uuid, now() + a.shift, now() + a.shift + interval '45 min', a.status
from public.services s
cross join (values
  (1001, '00000000-0000-0000-0000-000000000002', interval '1 day', 'ne_pritje'),
  (1002, '00000000-0000-0000-0000-000000000003', interval '2 days', 'ne_pritje'),
  (1003, '00000000-0000-0000-0000-000000000002', interval '3 days', 'konfirmuar'),
  (1004, '00000000-0000-0000-0000-000000000002', interval '-1 day', 'konfirmuar')
) a(id, uid, shift, status)
where s.name = 'Prerje flokësh';

set local role anon;
do $$
begin
  perform public.identiteti_i_pronarit();
  raise exception 'Anonymous owner RPC was allowed';
exception when insufficient_privilege then null;
end;
$$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare
  n integer;
begin
  if public.identiteti_i_pronarit() is not null or (select count(*) from public.appointments) <> 3 then
    raise exception 'Customer identity or appointment isolation failed';
  end if;
  begin
    insert into salon_private.owners values (auth.uid());
    raise exception 'Customer self-provisioning was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.terminet_e_sallonit();
    raise exception 'Customer owner read was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.vendos_per_terminin(1001, 'konfirmuar');
    raise exception 'Customer owner transition was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.appointments set ends_at = ends_at + interval '1 min', status = 'anuluar' where id = 1001;
    raise exception 'Customer field mutation was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.appointments set status = 'konfirmuar' where id = 1001;
    raise exception 'Direct customer confirmation was allowed';
  exception when insufficient_privilege then null;
  end;

  update public.appointments set status = 'anuluar' where id in (1002, 1004);
  if found then raise exception 'Cross-account or past cancellation was allowed'; end if;
  update public.appointments set status = 'anuluar' where id = 1003;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Existing customer cancellation failed'; end if;
  update public.appointments set status = 'anuluar' where id = 1003;
  if found then raise exception 'A cancelled row was eligible again'; end if;
end;
$$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare
  n integer;
  a record;
begin
  if public.identiteti_i_pronarit() is distinct from auth.uid()
    or (select count(*) from public.appointments) <> 0
    or (select count(*) from public.terminet_e_sallonit()) <> 4
    or (select count(*) from public.terminet_e_sallonit(1001)) <> 1
  then raise exception 'Owner role/read projection failed'; end if;
  begin
    perform public.vendos_per_terminin(1002, 'anuluar');
    raise exception 'Unsupported owner transition was allowed';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.vendos_per_terminin(1002, 'konfirmuar', 'not allowed');
    raise exception 'Reason for confirmation was allowed';
  exception when invalid_parameter_value then null;
  end;
  if public.vendos_per_terminin(1001, 'konfirmuar') <> 'konfirmuar'
    or public.vendos_per_terminin(1002, 'refuzuar', ' Orari nuk është i përshtatshëm. ') <> 'refuzuar'
  then raise exception 'Allowed owner transitions failed'; end if;
  begin
    perform public.vendos_per_terminin(1002, 'konfirmuar');
    raise exception 'Terminal transition was allowed';
  exception when sqlstate 'PT409' then null;
  end;
  select * into a from public.terminet_e_sallonit(1002);
  if a.status <> 'refuzuar' then raise exception 'Rejected appointment was lost'; end if;
  select count(*) into n from public.oraret_e_zena(a.category_id, a.starts_at, a.ends_at);
  if n <> 0 then raise exception 'Rejected appointment still blocks availability'; end if;
  select * into a from public.terminet_e_sallonit(1001);
  select count(*) into n from public.oraret_e_zena(a.category_id, a.starts_at, a.ends_at);
  if n <> 1 then raise exception 'Confirmed appointment did not block availability'; end if;
end;
$$;
reset role;

do $$
begin
  if not exists (
    select 1 from salon_private.appointment_decisions
    where appointment_id = 1002 and reason = 'Orari nuk është i përshtatshëm.'
  ) then raise exception 'Private owner reason missing'; end if;
end;
$$;

delete from salon_private.owners;
set local role authenticated;
do $$
begin
  if public.identiteti_i_pronarit() is not null then raise exception 'Revoked owner still authorized'; end if;
  begin
    perform public.vendos_per_terminin(1003, 'refuzuar');
    raise exception 'Revoked owner transition was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

-- Use the existing booking payload and check the exclusion constraint under RLS.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$
declare
  sherbimi bigint := (select id from public.services where name = 'Prerje flokësh');
begin
  insert into public.appointments (service_id, starts_at, ends_at)
  values (sherbimi, now() + interval '2 days', now() + interval '2 days 45 min');
  begin
    insert into public.appointments (service_id, starts_at, ends_at)
    values (sherbimi, now() + interval '1 day', now() + interval '1 day 45 min');
    raise exception 'Exclusion constraint did not reject a conflicting booking';
  exception when exclusion_violation then null;
  end;
end;
$$;

rollback;
\echo Phase 2 PostgreSQL authorization assertions passed.
