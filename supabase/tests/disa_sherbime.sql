-- Vetëm në Postgres të izoluar, pas migrimit 20261231001400 dhe te-dhenat-e-sallonit.sql. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001') on conflict do nothing;
update salon_private.booking_settings set max_pending = 2;
delete from public.appointments;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare d date := date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7;
  h timestamptz := d::timestamp at time zone 'Europe/Belgrade';
  grim bigint; vet bigint; flok bigint; v uuid; n int;
begin
  select id into grim from public.services where name = 'Grim dite';          -- 45 min, punonjësja 2
  select id into vet from public.services where name = 'Rregullim vetullash'; -- 15 min, punonjësja 2
  select id into flok from public.services where name = 'Prerje flokësh';     -- 30 min, punonjësja 1

  -- Një shërbim: njësoj si funksioni i vjetër.
  if exists ((select * from public.oraret_e_vizites(array[flok], d, 7) except select * from public.oraret_e_rezervimit(flok, d, 7))
    union all (select * from public.oraret_e_rezervimit(flok, d, 7) except select * from public.oraret_e_vizites(array[flok], d, 7)))
  then raise exception 'Një shërbim jep orare të tjera'; end if;
  -- 30 + 45 + 15 = 90 min: 11:30 përfundon në 13:00, 12:00 do ta prekte pushimin; e fundit 16:30.
  if not exists (select from public.oraret_e_vizites(array[flok,grim,vet], d, 1) where starts_at = h + interval '11h30min')
    or exists (select from public.oraret_e_vizites(array[flok,grim,vet], d, 1) where starts_at = h + interval '12h')
    or (select max(starts_at) from public.oraret_e_vizites(array[flok,grim,vet], d, 1)) <> h + interval '16h30min'
  then raise exception 'Pushimi ose mbyllja nuk u respektua'; end if;

  -- Rezervimi: tri termine njëri pas tjetrit, pa përgatitje mes grimit dhe vetullave të së njëjtës kliente.
  v := public.rezervo_viziten(array[flok,grim,vet], h + interval '10h');
  if (select array_agg((starts_at - h, ends_at - h, status, klienti_id = auth.uid())::text order by starts_at) from public.appointments where visit_id = v)
    <> array[(interval '10h', interval '10h30min', 'ne_pritje', true)::text, (interval '10h30min', interval '11h15min', 'ne_pritje', true)::text,
      (interval '11h15min', interval '11h30min', 'ne_pritje', true)::text]
  then raise exception 'Radha e shërbimeve'; end if;
  perform set_config('t.v', v::text, true);

  -- Të gjitha ose asnjë: flokët janë të lirë në 10:40, por grimi në 11:10 jo.
  select count(*) into n from public.appointments;
  begin perform public.rezervo_viziten(array[flok,grim], h + interval '10h40min'); raise exception 'U pranua mbi termin tjetër';
  exception when exclusion_violation then null; end;
  if (select count(*) from public.appointments) <> n then raise exception 'Mbeti gjysmë rezervimi'; end if;
  -- Përgatitja mes dy klienteve mbetet: vetullat jo në 11:35, po në 11:40.
  begin insert into public.appointments(service_id, starts_at, ends_at) values (vet, h + interval '11h35min', h + interval '11h50min');
    raise exception 'Përgatitja u shkel';
  exception when exclusion_violation then null; end;

  -- Kufiri (2) numëron vizitat: e dyta kalon, e treta jo.
  perform public.rezervo_viziten(array[flok,grim], h + interval '14h');
  begin insert into public.appointments(service_id, starts_at, ends_at) values (flok, h + interval '16h', h + interval '16h30min');
    raise exception 'Kufiri nuk u zbatua';
  exception when sqlstate 'PT429' then null; end;

  -- Hyrje të gabuara
  begin perform public.rezervo_viziten(array[flok,flok], h + interval '16h'); raise exception 'Dy herë i njëjti'; exception when sqlstate '22023' then null; end;
  begin perform public.rezervo_viziten('{}', h + interval '16h'); raise exception 'Bosh'; exception when sqlstate '22023' then null; end;
  begin perform public.rezervo_viziten(null, h + interval '16h'); raise exception 'Null'; exception when sqlstate '22023' then null; end;
  begin perform public.rezervo_viziten(array[1,2,3,4,5,6]::bigint[], h + interval '16h'); raise exception 'Gjashtë'; exception when sqlstate '22023' then null; end;
  begin perform public.rezervo_viziten(array[flok,-1], h + interval '16h'); raise exception 'I panjohur'; exception when sqlstate 'PT422' then null; end;
  begin insert into public.appointments(service_id, starts_at, ends_at, visit_id) values (flok, h + interval '16h', h + interval '16h30min', v);
    raise exception 'Klientja shkroi visit_id'; exception when insufficient_privilege then null; end;
  begin perform public.vizita_e_terminit(1); raise exception 'Klientja lexoi panelin'; exception when insufficient_privilege then null; end;
end $$;

-- Klientja tjetër nuk e sheh vizitën; pa llogari shihen oraret, por nuk rezervohet.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin if exists (select from public.appointments) then raise exception 'Terminet e huaja u panë'; end if; end $$;
set local request.jwt.claim.sub = '';
set local role anon;
do $$
declare d date := date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7; f bigint := (select min(id) from public.services);
begin
  perform * from public.oraret_e_vizites(array[f], d, 1);
  begin perform public.rezervo_viziten(array[f], now() + interval '3 days'); raise exception 'Rezervim pa llogari';
  exception when insufficient_privilege then null; end;
end $$;

-- Pronarja: sheh pjesët e tjera dhe e zhvendos njërën pranë tjetrës pa minutat e përgatitjes.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare d date := date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7;
  h timestamptz := d::timestamp at time zone 'Europe/Belgrade'; a jsonb; t bigint;
begin
  select x.id into t from public.kerko_terminet_e_sallonit() x where x.starts_at = h + interval '11h15min';
  a := public.vizita_e_terminit(t);
  if jsonb_array_length(a) <> 2 or a->0->>'service_name' <> 'Prerje flokësh' then raise exception 'Vizita te paneli: %', a; end if;
  perform public.zhvendos_terminin(t, h + interval '11h15min', h + interval '11h20min');
  perform public.zhvendos_terminin(t, h + interval '11h20min', h + interval '11h15min');
end $$;
rollback;
