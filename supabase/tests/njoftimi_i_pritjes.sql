-- Vetëm në Postgres të izoluar, pas migrimit 20270102001700 dhe te-dhenat-e-sallonit.sql. Kthehet mbrapsht në fund.
-- "set constraints all immediate" kryen kontrollin si në fund të transaksionit.
\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001') on conflict do nothing;
delete from public.appointments;
delete from salon_private.waitlist;
set constraints all immediate; set constraints all deferred;
delete from public.salon_notifications;
select set_config('t.d', (date_trunc('week', now() at time zone 'Europe/Belgrade')::date + 8)::text, true);
select set_config('t.s', (select id::text from public.services where name = 'Prerje flokësh'), true);

-- Dita ka vetëm një orë, dhe atë e zë klientja 2.
insert into salon_private.schedule_rules(kind, day, opens, closes) values ('exception', current_setting('t.d')::date, '10:00', '10:30');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ declare d date := current_setting('t.d'); s bigint := current_setting('t.s'); begin
  perform public.rezervo_viziten(array[s], (d + time '10:00') at time zone 'Europe/Belgrade');
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin perform public.ruaj_pritjen(current_setting('t.s')::bigint, current_setting('t.d')::date); end $$;
set constraints all immediate; set constraints all deferred;
do $$ begin
  if exists (select from public.salon_notifications where kind = 'slot_free') then raise exception 'Njoftim kur dita është plot'; end if;
  if (select service_id from public.lista_e_pritjes()) <> current_setting('t.s')::bigint then raise exception 'service_id'; end if;
  begin perform * from salon_private.waitlist; raise exception 'Tabela e hapur'; exception when insufficient_privilege then null; end;
  begin perform * from salon_private.waitlist_slots(1, current_date); raise exception 'Funksioni i hapur'; exception when insufficient_privilege then null; end;
end $$;

-- Klientja 2 anulon: 3 njoftohet një herë, 2 jo.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update public.appointments set status = 'anuluar' where klienti_id = '00000000-0000-0000-0000-000000000002';
do $$ begin if exists (select from public.salon_notifications where kind = 'slot_free') then raise exception 'Para fundit të transaksionit'; end if; end $$;
set constraints all immediate; set constraints all deferred;
do $$ begin if exists (select from public.salon_notifications where kind = 'slot_free') then raise exception 'Njoftimi te klientja tjetër'; end if; end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin
  if (select count(*) from public.salon_notifications where kind = 'slot_free' and audience = 'customer' and appointment_id is null
    and note = 'Prerje flokësh · ' || to_char(current_setting('t.d')::date, 'DD.MM') || ', nga ora 10:00') <> 1 then raise exception 'Njoftimi i orës së lirë'; end if;
end $$;

-- Orari hapet më shumë, por dita ishte tashmë e lirë: pa njoftim të dytë.
reset role;
update salon_private.schedule_rules set closes = '11:00' where day = current_setting('t.d')::date;
set constraints all immediate; set constraints all deferred;
do $$ begin if (select count(*) from public.salon_notifications where kind = 'slot_free') <> 1 then raise exception 'Njoftim i dyfishtë'; end if; end $$;

-- Mbyllet, pastaj hapet përsëri: njoftim i ri. Ndryshimi me fshirje dhe shtim brenda një transaksioni nuk njofton dy herë.
update salon_private.schedule_rules set closes = '10:15' where day = current_setting('t.d')::date;
set constraints all immediate; set constraints all deferred;
delete from salon_private.schedule_rules where day = current_setting('t.d')::date;
insert into salon_private.schedule_rules(kind, day, opens, closes) values ('exception', current_setting('t.d')::date, '10:00', '10:15');
set constraints all immediate; set constraints all deferred;
do $$ begin if (select count(*) from public.salon_notifications where kind = 'slot_free') <> 1 then raise exception 'Gjendja e ndërmjetme njoftoi'; end if; end $$;
update salon_private.schedule_rules set closes = '11:00' where day = current_setting('t.d')::date;
set constraints all immediate; set constraints all deferred;
do $$ begin if (select count(*) from public.salon_notifications where kind = 'slot_free') <> 2 then raise exception 'Hapja e dytë'; end if; end $$;

-- Klientja 3 rezervon: pritja mbyllet dhe ndryshimet e tjera nuk e njoftojnë më.
set local role authenticated;
do $$ declare d date := current_setting('t.d'); s bigint := current_setting('t.s'); begin
  perform public.rezervo_viziten(array[s], (d + time '10:00') at time zone 'Europe/Belgrade');
end $$;
set constraints all immediate; set constraints all deferred;
do $$ begin if exists (select from public.lista_e_pritjes()) then raise exception 'Pritja nuk u mbyll'; end if; end $$;
update public.appointments set status = 'anuluar' where klienti_id = '00000000-0000-0000-0000-000000000003' and status = 'ne_pritje';
set constraints all immediate; set constraints all deferred;
do $$ begin if (select count(*) from public.salon_notifications where kind = 'slot_free') <> 2 then raise exception 'Njoftim pas mbylljes'; end if; end $$;
reset role;
rollback;
