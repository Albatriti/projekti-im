-- Vetëm në Postgres të izoluar, pas migrimit 20261231001500 dhe te-dhenat-e-sallonit.sql. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001') on conflict do nothing;
delete from public.appointments;
insert into public.profiles(id, emri) values ('00000000-0000-0000-0000-000000000002', 'Klientja Mbiemri')
  on conflict (id) do update set emri = excluded.emri;
alter table public.appointments disable trigger user;
insert into public.appointments(service_id, category_id, klienti_id, starts_at, ends_at, status, completed_at)
select s.id, s.category_id, k.id::uuid, now() - k.para, now() - k.para + interval '30 min', k.st, case when k.kryer then now() end
from (select id, category_id from public.services where name = 'Prerje flokësh') s cross join (values
  ('00000000-0000-0000-0000-000000000002', interval '5 days', 'konfirmuar', true),
  ('00000000-0000-0000-0000-000000000002', interval '4 days', 'konfirmuar', false),
  ('00000000-0000-0000-0000-000000000003', interval '3 days', 'konfirmuar', true),
  ('00000000-0000-0000-0000-000000000001', interval '2 days', 'konfirmuar', true)) k(id, para, st, kryer);
alter table public.appointments enable trigger user;
select set_config('t.a', min(id)::text, true), set_config('t.b', (min(id) + 1)::text, true),
  set_config('t.c', (min(id) + 2)::text, true), set_config('t.d', (min(id) + 3)::text, true) from public.appointments;
create temporary table v(id bigint) on commit drop;
grant all on v to authenticated;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare a bigint := current_setting('t.a'); j jsonb;
begin
  begin perform public.vlereso_terminin(current_setting('t.b')::bigint, 5); raise exception 'U vlerësua para kryerjes'; exception when sqlstate 'PT409' then null; end;
  begin perform public.vlereso_terminin(current_setting('t.c')::bigint, 1); raise exception 'U vlerësua termini i tjetrës'; exception when sqlstate 'PT409' then null; end;
  begin perform public.vlereso_terminin(a, 0); raise exception 'Zero yje'; exception when sqlstate '22023' then null; end;
  begin perform public.vlereso_terminin(a, null); raise exception 'Pa yje'; exception when sqlstate '22023' then null; end;
  begin perform public.vlereso_terminin(a, 5, repeat('x', 501)); raise exception 'Tekst i gjatë'; exception when sqlstate '22023' then null; end;
  perform public.vlereso_terminin(a, 3, '  mirë  ');
  perform public.vlereso_terminin(a, 4, 'Shumë mirë');
  if (select array_agg((appointment_id, stars, comment)::text) from public.vleresimet_e_mia()) <> array[(a, 4, 'Shumë mirë')::text]
  then raise exception 'Ndryshimi krijoi të dytin'; end if;
  begin perform * from salon_private.reviews; raise exception 'Tabela e hapur'; exception when insufficient_privilege then null; end;
  begin perform public.vleresimet_e_sallonit(); raise exception 'Klientja në panel'; exception when insufficient_privilege then null; end;
  begin perform public.fshih_komentin(1, true); raise exception 'Klientja fshehu'; exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin
  perform public.hiq_vleresimin(current_setting('t.a')::bigint); -- i tjetrës: nuk hiqet
  if exists (select from public.vleresimet_e_mia()) then raise exception 'Sheh të tjetrës'; end if;
  perform public.vlereso_terminin(current_setting('t.c')::bigint, 1, 'Fjalë e keqe');
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare j jsonb;
begin
  begin perform public.vlereso_terminin(current_setting('t.d')::bigint, 5); raise exception 'Pronarja vlerësoi veten'; exception when sqlstate 'PT409' then null; end;
  j := public.vleresimet_e_sallonit();
  if jsonb_array_length(j) <> 2 or j->1->>'customer_name' <> 'Klientja Mbiemri' then raise exception 'Paneli: %', j; end if;
  perform public.fshih_komentin((j->0->>'id')::bigint, true);
  begin perform public.fshih_komentin(-1, true); raise exception 'I panjohur'; exception when sqlstate 'PT409' then null; end;
end $$;
set local request.jwt.claim.sub = '';
set local role anon;
do $$
declare j jsonb := public.vleresimet_publike();
begin
  if (j->>'count')::int <> 2 or (j->>'average')::numeric <> 2.5 or j->'list'->0->>'comment' is not null
    or j->'list'->1->>'customer_name' <> 'Klientja' or j->'list'->1->>'comment' <> 'Shumë mirë'
    or j::text like '%Mbiemri%' or j::text like '%appointment%' or j::text like '%Fjalë e keqe%'
  then raise exception 'Publike: %', j; end if;
  if (public.vleresimet_publike(-1)->>'count')::int <> 0 or public.vleresimet_publike(-1)->'average' <> 'null'
    or jsonb_array_length(public.vleresimet_publike(null, null, 1)->'list') <> 1
    or jsonb_array_length(public.vleresimet_publike(null, (j->'list'->0->>'id')::bigint)->'list') <> 1
  then raise exception 'Filtri ose faqja'; end if;
  begin perform public.vlereso_terminin(1, 5); raise exception 'Pa llogari'; exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin perform public.hiq_vleresimin(current_setting('t.a')::bigint);
  if exists (select from public.vleresimet_e_mia()) then raise exception 'Nuk u hoq'; end if; end $$;
rollback;
