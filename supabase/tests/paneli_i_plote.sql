-- Vetëm në Postgres të izoluar, pas migrimit 20261224001100. Kthehet mbrapsht në fund.
\set ON_ERROR_STOP on
begin;
set constraints all immediate; -- kontrolli i listës së pritjes kryhet menjëherë, që prova të mund të ndryshojë tabelat
insert into auth.users(id, email) values ('00000000-0000-0000-0000-000000000004', 'pronari-2@example.test');
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000004');
insert into public.profiles(id, emri, telefoni) values ('00000000-0000-0000-0000-000000000002', 'Klientja A', '+383 44 000 000')
  on conflict (id) do update set emri = excluded.emri, telefoni = excluded.telefoni;
-- Një kërkesë e vjetër, pa përgjigje.
alter table public.appointments disable trigger appointments_validate_schedule;
insert into public.appointments(service_id, klienti_id, starts_at, ends_at)
select id, '00000000-0000-0000-0000-000000000002', now() - interval '2 days', now() - interval '2 days' + make_interval(mins => duration_min)
from public.services where name = 'Prerje flokësh' returning id \gset
alter table public.appointments enable trigger appointments_validate_schedule;
select set_config('t.vjeter', :'id', true);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$
declare s bigint; d date := date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 7;
  t timestamptz := (d + time '10:00') at time zone 'Europe/Belgrade'; a bigint; f text;
begin
  select id into s from public.services where name = 'Prerje flokësh';
  insert into public.appointments(service_id, starts_at, ends_at) values (s, t, t + interval '45min') returning id into a;
  perform set_config('t.a', a::text, true); perform set_config('t.t', t::text, true); perform set_config('t.s', s::text, true);
  -- Klientja nuk mund të thërrasë asnjë funksion të pronarit.
  foreach f in array array['anulo_nga_salloni(' || a || ',''x'')', 'mbyll_kerkesat_e_skaduara()', 'rregullat_e_rezervimit()',
    'ruaj_rregullat_e_rezervimit(20,60)', 'historia_e_terminit(' || a || ')', 'rendit_sherbimin(' || s || ',''lart'')',
    'konfliktet_e_orarit(''holiday'',null,null,''' || d || ''',''00:00'',''24:00'')', 'kerko_terminet_e_sallonit()',
    'shto_termin_manual(' || s || ',now(),''Emri'')'] loop
    begin
      execute 'select public.' || f;
      raise exception 'Klientja thirri %', f;
    exception when insufficient_privilege then null; end;
  end loop;
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (s, t + interval '70 days', t + interval '70 days 45min');
    raise exception 'Rezervim tepër larg u pranua';
  exception when sqlstate 'PT429' then if sqlerrm not like '%ditë përpara%' then raise; end if; end;
end $$;

set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare a bigint := current_setting('t.a')::bigint; s bigint := current_setting('t.s')::bigint; v bigint := current_setting('t.vjeter')::bigint;
  t timestamptz := current_setting('t.t')::timestamptz; d date := (t at time zone 'Europe/Belgrade')::date; h jsonb; m bigint; n0 int; x bigint[];
begin
  -- Skadimi: nuk numërohet, nuk pranohet dhe mbyllet vetëm një herë.
  if public.numri_i_termineve_ne_pritje() <> 1 then raise exception 'Kërkesa e skaduar u numërua'; end if;
  begin perform public.vendos_per_terminin(v, 'konfirmuar'); raise exception 'U pranua kërkesë e skaduar';
  exception when sqlstate 'PT409' then null; end;
  if public.mbyll_kerkesat_e_skaduara() <> 1 or public.mbyll_kerkesat_e_skaduara() <> 0 then raise exception 'Skadimi nuk mbylli saktë'; end if;
  if public.historia_e_terminit(v) -> -1 ->> 'actor' <> 'skadoi' then raise exception 'Skadimi mungon te historia'; end if;

  -- Pranimi: pa njoftim për pronarin që e kreu; po për klienten.
  perform public.vendos_per_terminin(a, 'konfirmuar');
  if exists (select from public.salon_notifications where appointment_id = a and kind = 'confirmed') then raise exception 'Pronari u njoftua për veten'; end if;
  if public.detajet_shtese_te_terminit(a) ->> 'phone' <> '+383 44 000 000' then raise exception 'Telefoni mungon'; end if;

  -- Konfliktet: tregohen dhe orari mbetet i pandryshuar.
  select jsonb_array_length(public.orari_i_sallonit()) into n0;
  h := public.konfliktet_e_orarit('holiday', null, null, d, '00:00', '24:00');
  if jsonb_array_length(h) <> 1 or (h -> 0 ->> 'id')::bigint <> a then raise exception 'Konflikti nuk u gjet: %', h; end if;
  if jsonb_array_length(public.orari_i_sallonit()) <> n0 then raise exception 'Prova e konfliktit ndryshoi orarin'; end if;
  begin perform public.ruaj_rregullin_e_orarit('holiday', null, null, d, '00:00', '24:00'); raise exception 'Orari shkeli një termin';
  exception when sqlstate 'PT409' then null; end;

  -- Anulimi: me arsye, një herë, liron orën; pastaj dita mbyllet.
  begin perform public.anulo_nga_salloni(a, '  '); raise exception 'Anulim pa arsye'; exception when sqlstate '22023' then null; end;
  perform public.anulo_nga_salloni(a, 'Punonjësja është e sëmurë.');
  begin perform public.anulo_nga_salloni(a, 'përsëri'); raise exception 'Anulim i dyfishtë'; exception when sqlstate 'PT409' then null; end;
  if not exists (select from public.oraret_e_rezervimit(s, d, 1) where starts_at = t) then raise exception 'Ora nuk u lirua'; end if;
  h := public.historia_e_terminit(a);
  if jsonb_array_length(h) <> 3 or h -> 2 ->> 'reason' <> 'Punonjësja është e sëmurë.' or h -> 2 ->> 'actor' <> 'salloni'
  then raise exception 'Historia e gabuar: %', h; end if;
  perform public.ruaj_rregullin_e_orarit('holiday', null, null, d, '00:00', '24:00');

  -- Termini manual me telefon dhe burim.
  m := public.shto_termin_manual(s, t + interval '1 day', 'Emri Provë', null, '044 111 222', 'instagram');
  if public.detajet_shtese_te_terminit(m) ->> 'source' <> 'instagram' or public.detajet_shtese_te_terminit(m) ->> 'phone' <> '044 111 222'
  then raise exception 'Burimi ose telefoni mungon'; end if;
  begin perform public.shto_termin_manual(s, t + interval '2 days', 'Emri Provë', null, 'jo-numer', null); raise exception 'Telefon i pavlefshëm';
  exception when check_violation then null; end;

  -- Filtrat dhe çmimi.
  if (select count(*) from public.kerko_terminet_e_sallonit(gjendja => 'anuluar')) <> 2
    or exists (select from public.kerko_terminet_e_sallonit(gjendja => 'kryer'))
    or (select booked_price from public.kerko_terminet_e_sallonit(m)) is null then raise exception 'Filtrat ose çmimi'; end if;

  -- Renditja.
  select array_agg((z ->> 'id')::bigint) into x from jsonb_array_elements(public.katalogu_aktiv()) z
    where (z ->> 'category_id') = (select category_id::text from public.services where id = s);
  perform public.rendit_sherbimin(x[2], 'lart');
  if (select array_agg((z ->> 'id')::bigint) from jsonb_array_elements(public.katalogu_aktiv()) z
    where (z ->> 'category_id') = (select category_id::text from public.services where id = s)) <> array[x[2], x[1]] || x[3:]
  then raise exception 'Renditja nuk ndryshoi'; end if;

  if public.permbledhja_e_sallonit() -> 'free_hours' is null
    or jsonb_array_length(public.statistikat_e_sallonit(d, d + 7, 'day') -> 'weekdays') <> 1 then raise exception 'Statistikat'; end if;
  perform public.ruaj_rregullat_e_rezervimit(1, 14);
  if not exists (select from public.oraret_e_rezervimit(s, d + 21, 7)) then raise exception 'Pronari nuk sheh orët pas kufirit'; end if;
end $$;

-- Kufiri: me 1 kërkesë në pritje, e dyta refuzohet me mesazh në shqip.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$
declare s bigint := current_setting('t.s')::bigint; t timestamptz := current_setting('t.t')::timestamptz + interval '3 days';
begin
  insert into public.appointments(service_id, starts_at, ends_at) values (s, t, t + interval '45min');
  begin
    insert into public.appointments(service_id, starts_at, ends_at) values (s, t + interval '1 hour', t + interval '105min');
    raise exception 'Kufiri u kapërcye';
  exception when sqlstate 'PT429' then if sqlerrm not like '%kërkesave në pritje%' then raise; end if; end;
end $$;
-- Fshirja e llogarisë njofton sallonin, pa emrin e klientes.
select public.fshij_llogarine();
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin
  if (select count(*) from public.salon_notifications where kind = 'removed' and note like 'Prerje flokësh · %') <> 1
  then raise exception 'Salloni nuk u njoftua për terminin e zhdukur'; end if;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin
  if (select count(*) from public.salon_notifications where appointment_id = current_setting('t.a')::bigint and kind in ('confirmed', 'cancelled')) <> 2
  then raise exception 'Klientja nuk u njoftua'; end if;
end $$;
-- Pronari tjetër njoftohet për pranimin, anulimin dhe orarin.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000004';
do $$ begin
  if (select count(distinct kind) from public.salon_notifications where kind in ('confirmed', 'cancelled', 'schedule')) <> 3
  then raise exception 'Pronari tjetër nuk u njoftua'; end if;
end $$;
rollback;
\echo Paneli i plote: te gjitha provat kaluan.
