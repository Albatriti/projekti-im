-- Run after the Phase 2 fixture and the 3.1 migration on disposable PostgreSQL.
\set ON_ERROR_STOP on
begin;

insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');
insert into public.profiles (id, emri, telefoni)
values ('00000000-0000-0000-0000-000000000002', 'Ëra Çela', '+383 44 123 456');

insert into public.appointments (id, service_id, klienti_id, starts_at, ends_at, created_at)
overriding system value
select 3000 + n, s.id,
  case when n = 1 then '00000000-0000-0000-0000-000000000002'::uuid
       else '00000000-0000-0000-0000-000000000003'::uuid end,
  '2030-06-01 08:00+00'::timestamptz + n * interval '1 hour',
  '2030-06-01 08:45+00'::timestamptz + n * interval '1 hour',
  '2029-06-01 08:00+00'::timestamptz + ((n + 1) / 2) * interval '1 hour'
from generate_series(1, 105) as g(n)
cross join public.services s
where s.name = 'Prerje flokësh';

set local role anon;
do $$
begin
  begin
    perform public.kerko_terminet_e_sallonit(3001);
    raise exception 'Guest read was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.numri_i_termineve_ne_pritje();
    raise exception 'Guest count was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$
begin
  begin
    perform public.kerko_terminet_e_sallonit(kerkimi => 'Era');
    raise exception 'Customer search was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.numri_i_termineve_ne_pritje();
    raise exception 'Customer count was allowed';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.appointments) <> 104 or exists (select 1 from public.profiles) then
    raise exception 'Customer RLS changed';
  end if;
end;
$$;

set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare
  faqja bigint[];
  dyta bigint[];
  treta bigint[];
  pika record;
  emri text;
  kategoria bigint;
  rreshti jsonb;
begin
  select to_jsonb(r) into rreshti from public.kerko_terminet_e_sallonit(3001) r;
  if rreshti ->> 'customer_name' is distinct from 'Ëra Çela'
    or rreshti ->> 'created_at' is null
    or rreshti ?| array['klienti_id', 'telefoni', 'email', 'price', 'reason', 'notes']
  then raise exception 'Owner projection is incomplete or exposes extra data'; end if;
  select customer_name into emri from public.kerko_terminet_e_sallonit(3002);
  if not found or emri is not null then raise exception 'Missing profile must preserve the appointment'; end if;

  select array_agg(r.id order by r.sort_at desc, r.id desc) into faqja
  from public.kerko_terminet_e_sallonit(renditja => 'krijimi_desc') r;
  select r.sort_at, r.id into pika from public.kerko_terminet_e_sallonit(faqja[50], renditja => 'krijimi_desc') r;
  if pika.sort_at <> '2029-06-02 12:00Z'::timestamptz then raise exception 'Cursor must use creation time'; end if;
  select array_agg(r.id order by r.sort_at desc, r.id desc) into dyta
  from public.kerko_terminet_e_sallonit(renditja => 'krijimi_desc', pas_koha => pika.sort_at, pas_id => pika.id) r;
  select r.sort_at, r.id into pika from public.kerko_terminet_e_sallonit(dyta[50], renditja => 'krijimi_desc') r;
  select array_agg(r.id order by r.sort_at desc, r.id desc) into treta
  from public.kerko_terminet_e_sallonit(renditja => 'krijimi_desc', pas_koha => pika.sort_at, pas_id => pika.id) r;
  if faqja[1] <> 3105 or dyta[1] <> 3055 or treta[1] <> 3005 or cardinality(treta) <> 5
    or (select count(distinct n) from unnest(faqja || dyta || treta) as u(n)) <> 105
    or public.numri_i_termineve_ne_pritje() <> 105
  then raise exception 'Global count or creation cursor failed'; end if;

  if (select array_agg(r.id) from public.kerko_terminet_e_sallonit(kerkimi => 'era cela') r)
      is distinct from array[3001]::bigint[]
  then raise exception 'Name search did not match an appointment outside the first page'; end if;
  select r.category_id into kategoria from public.kerko_terminet_e_sallonit(3001) r;
  if (select count(*) from public.kerko_terminet_e_sallonit(
    kerkimi => 'flokesh', gjendja => 'ne_pritje', kategoria => kategoria,
    nga => '2030-06-01 09:00Z', deri => '2030-06-01 10:00Z'
  )) <> 1 or public.numri_i_termineve_ne_pritje() <> 105
  then raise exception 'Filter combination or unfiltered count failed'; end if;

  perform public.vendos_per_terminin(3001, 'konfirmuar');
  if public.numri_i_termineve_ne_pritje() <> 104 then raise exception 'Confirmation count failed'; end if;
  perform public.vendos_per_terminin(3105, 'refuzuar', 'Internal reason');
  if public.numri_i_termineve_ne_pritje() <> 103 then raise exception 'Rejection count failed'; end if;
end;
$$;
reset role;

delete from salon_private.owners;
set local role authenticated;
do $$
begin
  begin
    perform public.kerko_terminet_e_sallonit(3001);
    raise exception 'Revoked owner read was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.numri_i_termineve_ne_pritje();
    raise exception 'Revoked owner count was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
\echo Phase 3.1 PostgreSQL appointment search and count assertions passed.
