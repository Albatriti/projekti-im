-- Vetëm në Postgres të izoluar, pas migrimit 20261230001300 dhe te-dhenat-e-sallonit.sql. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001') on conflict do nothing;
update salon_private.booking_settings set max_pending = 20;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare d date := date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7; -- e hëna e ardhshme
  h timestamptz := d::timestamp at time zone 'Europe/Belgrade';
  grim bigint; vet bigint; flok bigint; a bigint; n int;
begin
  select id into grim from public.services where name = 'Grim dite';
  select id into vet from public.services where name = 'Rregullim vetullash';
  select id into flok from public.services where name = 'Prerje flokësh';
  -- Pushimi dhe mbyllja: asnjë orë nuk e prek pushimin, e shtuna mbaron në 17:00, e diela është bosh.
  if exists (select from public.oraret_e_rezervimit(flok, d, 1) o
    where o.starts_at < h + interval '13h30min' and o.starts_at + interval '30min' > h + interval '13h') then raise exception 'Pushimi u ofrua'; end if;
  if (select max(starts_at) from public.oraret_e_rezervimit(flok, d, 1)) <> h + interval '17h30min' then raise exception 'Mbyllja e hënë'; end if;
  if (select max(starts_at) from public.oraret_e_rezervimit(flok, d + 5, 1)) <> h + interval '5 days 16h30min' then raise exception 'Mbyllja e shtunë'; end if;
  if exists (select from public.oraret_e_rezervimit(flok, d + 6, 1)) then raise exception 'E diela u ofrua'; end if;
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (flok, h + interval '13h', h + interval '13h30min');
    raise exception 'U pranua në pushim';
  exception when sqlstate 'PT422' then null; end;

  -- Grimi 10:00–10:45 e zë edhe punonjësen e vetullave, me 10 minuta përgatitje. Flokët mbeten të lira.
  insert into public.appointments(service_id, starts_at, ends_at) values (grim, h + interval '10h', h + interval '10h45min') returning id into a;
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (vet, h + interval '10h15min', h + interval '10h30min');
    raise exception 'Punonjësja u rezervua dy herë';
  exception when exclusion_violation then null; end;
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (vet, h + interval '10h50min', h + interval '11h5min');
    raise exception 'Përgatitja u shkel';
  exception when exclusion_violation then null; end;
  if not exists (select from public.oraret_e_rezervimit(vet, d, 1) where starts_at = h + interval '10h55min')
    or exists (select from public.oraret_e_rezervimit(vet, d, 1) where starts_at > h + interval '9h35min' and starts_at < h + interval '10h55min')
  then raise exception 'Oraret e vetullave nuk përputhen'; end if;
  insert into public.appointments(service_id, starts_at, ends_at) values (vet, h + interval '10h55min', h + interval '11h10min');
  insert into public.appointments(service_id, starts_at, ends_at) values (flok, h + interval '10h', h + interval '10h30min');
  perform set_config('t.a', a::text, true);
  begin perform public.ruaj_kohet_e_rezervimit(null, null, 0, 0, 0); raise exception 'Klientja ndryshoi rregullat';
  exception when insufficient_privilege then null; end;
end $$;

-- Afatet: i zgjasim, që të mos varen nga ora kur niset testi.
reset role;
update salon_private.booking_settings set min_notice_hours = 72, cancel_hours = 72;
set local role authenticated;
do $$
declare flok bigint; d date := (now() at time zone 'Europe/Belgrade')::date; t timestamptz;
begin
  select id into flok from public.services where name = 'Fenirim';
  if exists (select from public.oraret_e_rezervimit(flok, d, 5) where starts_at < now() + interval '72 hours') then raise exception 'U ofrua tepër afër'; end if;
  -- Një orë brenda 72 orëve: e gjejmë si pronar, pastaj e provojmë si klientë.
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
  select min(starts_at) into t from public.oraret_e_rezervimit(flok, d, 3) where starts_at > now() + interval '5 min';
  if t is null then raise exception 'Pronari nuk e sheh orën e afërt'; end if;
  perform set_config('t.afer', t::text, true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (flok, t, t + interval '30min');
    raise exception 'U pranua tepër afër';
  exception when sqlstate 'PT429' then null; end;
end $$;

reset role;
update salon_private.booking_settings set min_notice_hours = 0;
set local role authenticated;
do $$
declare flok bigint; t timestamptz := current_setting('t.afer')::timestamptz; a bigint; b bigint;
begin
  select id into flok from public.services where name = 'Fenirim';
  insert into public.appointments(service_id, starts_at, ends_at) values (flok, t, t + interval '30min') returning id into a;
  update public.appointments set status = 'anuluar' where id = a; -- kërkesa në pritje tërhiqet kurdo
  insert into public.appointments(service_id, starts_at, ends_at) values (flok, t, t + interval '30min') returning id into b;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
  perform public.vendos_per_terminin(b, 'konfirmuar');
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
  begin
    update public.appointments set status = 'anuluar' where id = b;
    raise exception 'U anulua pas afatit';
  exception when sqlstate 'PT429' then null; end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
  perform public.anulo_nga_salloni(b, 'Provë'); -- salloni mundet gjithmonë
  -- Paneli: vlerat ruhen; pushimi mbi një termin nuk pranohet.
  perform public.ruaj_kohet_e_rezervimit('12:00', '12:30', 15, 4, 12);
  if public.rregullat_e_rezervimit() ->> 'break_opens' <> '12:00' or (public.rregullat_e_rezervimit() ->> 'buffer_min')::int <> 15
  then raise exception 'Rregullat nuk u ruajtën'; end if;
  begin perform public.ruaj_kohet_e_rezervimit('10:00', '10:30', 15, 4, 12); raise exception 'Pushimi mbuloi një termin';
  exception when sqlstate 'PT409' then null; end;
  perform public.ruaj_kohet_e_rezervimit(null, null, 0, 0, 0);
end $$;
rollback;
