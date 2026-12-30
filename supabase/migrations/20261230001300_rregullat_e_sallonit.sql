-- Rregullat që i kërkoi salloni (30 dhjetor 2026):
--   1) pushimi i ditës, p.sh. 13:00–13:30
--   2) minuta përgatitjeje mes dy klienteve të së njëjtës punonjëse
--   3) sa orë para mund të rezervojë klientja, dhe deri kur mund ta anulojë terminin e konfirmuar
--   4) kategoritë që i bën e njëjta punonjëse (grimi dhe vetullat) nuk mbivendosen
-- Vetë migrimi nuk ndryshon asgjë: vlerat fillestare janë 0 ose bosh. Vlerat e sallonit janë te
-- supabase/te-dhenat-e-sallonit.sql, ose te paneli → Rregullat e rezervimit.
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet një herë, pas 20261224001200.
begin;

alter table salon_private.booking_settings
  add column break_opens time,
  add column break_closes time,
  add column buffer_min int not null default 0 check (buffer_min between 0 and 60),
  add column min_notice_hours int not null default 0 check (min_notice_hours between 0 and 72),
  add column cancel_hours int not null default 0 check (cancel_hours between 0 and 72),
  add constraint booking_settings_break_check
    check ((break_opens is null) = (break_closes is null) and (break_opens is null or break_opens < break_closes));

-- Kategoritë me të njëjtin numër i bën e njëjta punonjëse. Kategoria pa rresht këtu është e pavarur.
create table salon_private.category_staff (
  category_id bigint primary key references public.categories(id) on delete cascade,
  staff int not null
);
alter table salon_private.category_staff enable row level security;
revoke all on salon_private.category_staff from public, anon, authenticated;

create function salon_private.same_staff(a bigint, b bigint)
returns boolean language sql stable set search_path = '' as $$
  select a = b or exists (select from salon_private.category_staff x
    join salon_private.category_staff y using (staff) where x.category_id = a and y.category_id = b);
$$;

-- 1) PUSHIMI: hiqet nga orari i çdo dite.
create or replace function salon_private.open_windows(c bigint, d date, vetem_javor boolean)
returns tstzmultirange language sql stable set search_path = '' as $$
  select coalesce((
    select tstzmultirange(tstzrange((d + r.opens) at time zone 'Europe/Belgrade',
      (d + r.closes) at time zone 'Europe/Belgrade', '[)'))
    from salon_private.schedule_rules r
    where (r.category_id is null or r.category_id = c)
      and ((d + r.opens) at time zone 'Europe/Belgrade') < ((d + r.closes) at time zone 'Europe/Belgrade')
      and ((not vetem_javor and r.kind = 'exception' and r.day = d) or (r.kind = 'weekly' and r.weekday = extract(isodow from d)))
    order by (r.kind = 'exception') desc, (r.category_id is not null) desc
    limit 1
  ), '{}'::tstzmultirange) - coalesce((
    select range_agg(tstzrange((d + r.opens) at time zone 'Europe/Belgrade',
      (d + r.closes) at time zone 'Europe/Belgrade', '[)'))
    from salon_private.schedule_rules r
    where not vetem_javor and (r.category_id is null or r.category_id = c) and r.day = d and r.kind in ('block','break','holiday')
  ), '{}'::tstzmultirange) - coalesce((
    select tstzmultirange(tstzrange((d + b.break_opens) at time zone 'Europe/Belgrade',
      (d + b.break_closes) at time zone 'Europe/Belgrade', '[)'))
    from salon_private.booking_settings b where b.break_opens is not null
  ), '{}'::tstzmultirange);
$$;

-- 2) PËRGATITJA dhe 4) PUNONJËSJA E PËRBASHKËT.
-- Statistika "sa e zënë ishte java" numëron vetëm terminet e kategorisë, pa minutat e përgatitjes.
create function salon_private.unbooked_windows(c bigint, d date)
returns tstzmultirange language sql stable set search_path = '' as $$
  select salon_private.open_windows(c, d) - coalesce((
    select range_agg(tstzrange(a.starts_at, a.ends_at, '[)')) from public.appointments a
    where a.category_id = c and a.status in ('ne_pritje', 'konfirmuar')
      and a.ends_at > (d::timestamp at time zone 'Europe/Belgrade')
      and a.starts_at < ((d + 1)::timestamp at time zone 'Europe/Belgrade')
  ), '{}'::tstzmultirange);
$$;

create or replace function salon_private.free_windows(c bigint, d date)
returns tstzmultirange language sql stable set search_path = '' as $$
  select salon_private.open_windows(c, d) - coalesce((
    select range_agg(tstzrange(a.starts_at - make_interval(mins => b.buffer_min),
      a.ends_at + make_interval(mins => b.buffer_min), '[)'))
    from public.appointments a cross join salon_private.booking_settings b
    where salon_private.same_staff(a.category_id, c) and a.status in ('ne_pritje', 'konfirmuar')
      and a.ends_at > (d::timestamp at time zone 'Europe/Belgrade')
      and a.starts_at < ((d + 1)::timestamp at time zone 'Europe/Belgrade')
  ), '{}'::tstzmultirange);
$$;

create function salon_private.staff_is_busy(c bigint, nga timestamptz, deri timestamptz, pervec bigint)
returns boolean language sql stable set search_path = '' as $$
  select exists (select from public.appointments a cross join salon_private.booking_settings b
    where a.id is distinct from pervec and a.status in ('ne_pritje', 'konfirmuar')
      and salon_private.same_staff(a.category_id, c)
      and a.starts_at < deri + make_interval(mins => b.buffer_min)
      and a.ends_at > nga - make_interval(mins => b.buffer_min));
$$;

-- Dy kërkesa njëkohësisht nuk kalojnë bashkë: appointments_schedule_lock i vë në radhë.
create or replace function salon_private.validate_booking()
returns trigger language plpgsql security definer set search_path = '' as $$
declare c bigint; z interval;
begin
  if tg_op = 'UPDATE' then
    if new.service_id is distinct from old.service_id then raise exception 'Service is immutable' using errcode = 'PT422'; end if;
    c := old.category_id; z := old.ends_at - old.starts_at;
  else
    select s.category_id, make_interval(mins => s.duration_min) into strict c, z from public.services s where s.id = new.service_id;
  end if;
  if new.starts_at <= clock_timestamp() or new.ends_at is distinct from new.starts_at + z
    or not (salon_private.open_windows(c, (new.starts_at at time zone 'Europe/Belgrade')::date)
      @> tstzrange(new.starts_at, new.ends_at, '[)'))
  then raise exception 'Time unavailable in salon schedule' using errcode = 'PT422'; end if;
  if salon_private.staff_is_busy(c, new.starts_at, new.ends_at, new.id)
  then raise exception 'Staff is busy at this time' using errcode = '23P01'; end if;
  return new;
end;
$$;

create or replace function public.alternativa_termini(sherbimi bigint, preferuar timestamptz, termini bigint default null)
returns table(starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare d date; c bigint; z interval; a public.appointments%rowtype;
begin
  if preferuar is null or not isfinite(preferuar) then raise exception 'Invalid time' using errcode = '22023'; end if;
  d := (preferuar at time zone 'Europe/Belgrade')::date;
  if d < (now() at time zone 'Europe/Belgrade')::date or d > (now() at time zone 'Europe/Belgrade')::date + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  if termini is null then
    return query select x.starts_at from public.oraret_e_rezervimit(sherbimi, d, 7) x
      order by abs(extract(epoch from (x.starts_at - preferuar))), x.starts_at limit 8;
  else
    perform salon_private.require_owner();
    select * into a from public.appointments where id = termini;
    if not found or a.status not in ('ne_pritje', 'konfirmuar') or a.starts_at <= now() then return; end if;
    c := a.category_id; z := a.ends_at - a.starts_at;
    return query select t.at_time from generate_series(0, 6) g(n)
      cross join lateral unnest(salon_private.open_windows(c, d + g.n)) w(span)
      cross join lateral generate_series(lower(w.span), upper(w.span) - z, interval '30 minutes') t(at_time)
      where t.at_time > now() and t.at_time <> a.starts_at
        and not salon_private.staff_is_busy(c, t.at_time, t.at_time + z, a.id)
      order by abs(extract(epoch from (t.at_time - preferuar))), t.at_time limit 8;
  end if;
end;
$$;

create or replace function public.pasqyra_e_orarit(nga date, deri date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  perform salon_private.require_owner();
  if nga is null or deri is null or deri <= nga or deri - nga > 90 or deri > sot
  then raise exception 'Invalid retrospective window' using errcode = '22023'; end if;
  return jsonb_build_object(
    'cancellations', (select coalesce(jsonb_agg(x order by count desc, hour), '[]') from (
      select extract(hour from starts_at at time zone 'Europe/Belgrade') as hour, count(*) as count
      from public.appointments where status = 'anuluar'
        and starts_at >= nga::timestamp at time zone 'Europe/Belgrade' and starts_at < deri::timestamp at time zone 'Europe/Belgrade'
      group by 1 order by count desc, hour limit 4) x),
    'capacity', (select coalesce(jsonb_agg(x order by name), '[]') from (
      select c.name,
        round(sum(extract(epoch from upper(w.span) - lower(w.span))) / 3600, 1) as open_hours,
        round(sum(extract(epoch from upper(w.span) - lower(w.span))) / 3600 -
          coalesce((select sum(extract(epoch from upper(f.span) - lower(f.span))) / 3600
            from generate_series(0, deri - nga - 1) g(n)
            cross join lateral unnest(salon_private.unbooked_windows(c.id, nga + g.n)) f(span)), 0), 1) as reserved_hours
      from public.categories c cross join generate_series(0, deri - nga - 1) d(n)
        cross join lateral unnest(salon_private.open_windows(c.id, nga + d.n)) w(span)
      group by c.id, c.name) x)
  );
end;
$$;

-- 3) SA ORË PARA: rezervimi dhe anulimi. Vlejnë vetëm për klienten; salloni i kapërcen kur duhet.
create or replace function salon_private.limit_customer_bookings()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r salon_private.booking_settings%rowtype;
begin
  if new.klienti_id is null then return new; end if;
  select * into strict r from salon_private.booking_settings;
  if r.min_notice_hours > 0 and new.starts_at < now() + make_interval(hours => r.min_notice_hours) then
    raise exception 'Rezervimi bëhet së paku % orë para terminit. Për më shpejt, telefono sallonin.', r.min_notice_hours using errcode = 'PT429';
  end if;
  if (new.starts_at at time zone 'Europe/Belgrade')::date > (now() at time zone 'Europe/Belgrade')::date + r.advance_days then
    raise exception 'Salloni pranon rezervime deri në % ditë përpara.', r.advance_days using errcode = 'PT429';
  end if;
  if (select count(*) from public.appointments a
      where a.klienti_id = new.klienti_id and a.status = 'ne_pritje' and a.starts_at > now()) >= r.max_pending then
    raise exception 'Ke arritur kufirin e kërkesave në pritje (%). Prit përgjigjen e sallonit.', r.max_pending using errcode = 'PT429';
  end if;
  return new;
end;
$$;

-- Një kërkesë që salloni ende s'e ka pranuar tërhiqet kurdo. Kufiri vlen për terminin e konfirmuar.
create function salon_private.limit_customer_cancellation()
returns trigger language plpgsql security definer set search_path = '' as $$
declare ore int;
begin
  if new.status = 'anuluar' and old.status = 'konfirmuar' and old.klienti_id = auth.uid()
    and not exists (select from salon_private.owners o where o.user_id = auth.uid()) then
    select b.cancel_hours into strict ore from salon_private.booking_settings b;
    if old.starts_at < now() + make_interval(hours => ore) then
      raise exception 'Termini i konfirmuar anulohet deri në % orë para. Të lutem telefono sallonin.', ore using errcode = 'PT429';
    end if;
  end if;
  return new;
end;
$$;
create trigger appointments_limit_cancellation before update of status on public.appointments
  for each row execute function salon_private.limit_customer_cancellation();

create or replace function public.oraret_e_rezervimit(sherbimi bigint, nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare sot date := (now() at time zone 'Europe/Belgrade')::date;
  pronari boolean := exists (select from salon_private.owners o where o.user_id = auth.uid());
  r salon_private.booking_settings%rowtype;
begin
  if dite is null or dite not between 1 and 14 or nga is null or nga < sot or nga > sot + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  select * into strict r from salon_private.booking_settings;
  return query
    select nga + d.n, t.start_at
    from public.services s
    cross join generate_series(0, dite - 1) d(n)
    cross join lateral unnest(salon_private.free_windows(s.category_id, nga + d.n)) f(span)
    cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min),
      interval '30 minutes') t(start_at)
    where s.id = sherbimi and s.archived_at is null and t.start_at > now()
      and (pronari or (t.start_at >= now() + make_interval(hours => r.min_notice_hours) and nga + d.n <= sot + r.advance_days))
    order by 1, 2;
end;
$$;

-- PANELI -------------------------------------------------------------------------------------
create or replace function public.rregullat_e_rezervimit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select jsonb_build_object('max_pending', b.max_pending, 'advance_days', b.advance_days,
    'break_opens', to_char(b.break_opens, 'HH24:MI'), 'break_closes', to_char(b.break_closes, 'HH24:MI'),
    'buffer_min', b.buffer_min, 'min_notice_hours', b.min_notice_hours, 'cancel_hours', b.cancel_hours)
    from salon_private.booking_settings b);
end;
$$;

-- ruaj_rregullat_e_rezervimit(int,int) mbetet, sepse e thërret APK-ja e parë.
create function public.ruaj_kohet_e_rezervimit(pushimi_nga time, pushimi_deri time, pergatitja_min int, rezervimi_ore int, anulimi_ore int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  perform salon_private.lock_schedule();
  if (pushimi_nga is null) <> (pushimi_deri is null) or pushimi_nga >= pushimi_deri
    or pergatitja_min is null or pergatitja_min not between 0 and 60
    or rezervimi_ore is null or rezervimi_ore not between 0 and 72
    or anulimi_ore is null or anulimi_ore not between 0 and 72
  then raise exception 'Invalid booking rules' using errcode = '22023'; end if;
  update salon_private.booking_settings set break_opens = pushimi_nga, break_closes = pushimi_deri,
    buffer_min = pergatitja_min, min_notice_hours = rezervimi_ore, cancel_hours = anulimi_ore where id;
  if exists (select from salon_private.schedule_conflicts)
  then raise exception 'Schedule conflicts with an active appointment' using errcode = 'PT409'; end if;
end;
$$;

revoke all on function salon_private.same_staff(bigint,bigint), salon_private.unbooked_windows(bigint,date),
  salon_private.staff_is_busy(bigint,timestamptz,timestamptz,bigint), salon_private.limit_customer_cancellation()
  from public, anon, authenticated;
revoke all on function public.ruaj_kohet_e_rezervimit(time,time,int,int,int) from public, anon, authenticated;
grant execute on function public.ruaj_kohet_e_rezervimit(time,time,int,int,int) to authenticated;

commit;
notify pgrst, 'reload schema';
