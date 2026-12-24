-- HAPI 3: migrimet 000100–001000 të Leart Hysenit, nga dega leart/salon-management (commit 45f2692).
-- SQL-ja është e pandryshuar; vetëm begin/commit i çdo skedari u hoqën, që të gjitha
-- të kryhen bashkë: nëse një rresht dështon, nuk ndryshon asgjë.
-- Migrimi 000000 NUK është këtu: ai është vetëm për databazë bosh.
begin;

-- ===== 20261222000100_salon_owner_authorization.sql
-- Apply after the existing appointment and category SQL. Review hosted drift first.

create schema salon_private;
revoke all on schema salon_private from public, anon, authenticated;

create table salon_private.owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table salon_private.owners enable row level security;
revoke all on salon_private.owners from public, anon, authenticated;

create table salon_private.appointment_decisions (
  appointment_id bigint primary key references public.appointments(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete set null,
  status text not null check (status in ('konfirmuar', 'refuzuar')),
  reason text check (reason is null or (status = 'refuzuar' and char_length(reason) between 1 and 300)),
  decided_at timestamptz not null default now()
);
alter table salon_private.appointment_decisions enable row level security;
revoke all on salon_private.appointment_decisions from public, anon, authenticated;

-- The response is bound to the caller's UID. No client can inspect other memberships.
create function public.identiteti_i_pronarit()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select o.user_id
  from salon_private.owners as o
  where o.user_id = (select auth.uid());
$$;

-- A bounded owner projection. Existing customer SELECT policies and grants stay in place.
create function public.terminet_e_sallonit(termini_id bigint default null, para_id bigint default null)
returns table (
  id bigint, service_id bigint, service_name text, category_id bigint,
  starts_at timestamptz, ends_at timestamptz, status text
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;

  return query
  select a.id, a.service_id, s.name, a.category_id, a.starts_at, a.ends_at, a.status
  from public.appointments as a
  join public.services as s on s.id = a.service_id
  where (termini_id is null or a.id = termini_id)
    and (para_id is null or a.id < para_id)
  order by a.id desc
  limit 50;
end;
$$;

create function public.vendos_per_terminin(
  termini_id bigint, vendimi text, arsyeja text default null
)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  pronari_id uuid;
  arsyeja_paster text := nullif(btrim(arsyeja), '');
begin
  -- A concurrent membership deletion waits for any authorized decision already in progress.
  select o.user_id into pronari_id
  from salon_private.owners as o
  where o.user_id = (select auth.uid())
  for key share;
  if pronari_id is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;

  if termini_id is null or termini_id <= 0 or vendimi is null
    or vendimi not in ('konfirmuar', 'refuzuar')
    or char_length(arsyeja_paster) > 300
    or (arsyeja_paster is not null and vendimi <> 'refuzuar')
  then
    raise exception 'Invalid appointment decision' using errcode = '22023';
  end if;

  update public.appointments as a
  set status = vendimi
  where a.id = termini_id and a.status = 'ne_pritje';

  if not found then
    raise exception 'Appointment no longer pending' using errcode = 'PT409';
  end if;

  insert into salon_private.appointment_decisions (appointment_id, owner_id, status, reason)
  values (termini_id, pronari_id, vendimi, arsyeja_paster);
  return vendimi;
end;
$$;

revoke all on function public.identiteti_i_pronarit() from public, anon, authenticated;
revoke all on function public.terminet_e_sallonit(bigint, bigint) from public, anon, authenticated;
revoke all on function public.vendos_per_terminin(bigint, text, text) from public, anon, authenticated;
grant execute on function public.identiteti_i_pronarit() to authenticated;
grant execute on function public.terminet_e_sallonit(bigint, bigint) to authenticated;
grant execute on function public.vendos_per_terminin(bigint, text, text) to authenticated;


-- ===== 20261222000200_customer_cancellation_permissions.sql
-- Existing mobile PATCH remains update({status: 'anuluar'}).eq('id', id).
-- Review hosted policies and deployed clients before applying.

revoke update on public.appointments from public, anon, authenticated;
revoke update (id, service_id, category_id, klienti_id, starts_at, ends_at, status, created_at)
  on public.appointments from public, anon, authenticated;
grant update (status) on public.appointments to authenticated;

drop policy "klientja ndryshon terminet e veta" on public.appointments;
create policy "klientja anulon terminet aktive te veta"
  on public.appointments for update to authenticated
  using (
    klienti_id = (select auth.uid())
    and status in ('ne_pritje', 'konfirmuar')
    and starts_at > statement_timestamp()
  )
  with check (
    klienti_id = (select auth.uid())
    and status = 'anuluar'
    and starts_at > statement_timestamp()
  );


-- ===== 20261222000300_salon_appointment_search.sql
-- Keep the Phase 2 read RPC for existing owner clients.

create function public.kerko_terminet_e_sallonit(
  termini_id bigint default null,
  kerkimi text default null,
  gjendja text default null,
  kategoria bigint default null,
  nga timestamptz default null,
  deri timestamptz default null,
  renditja text default 'fillimi_asc',
  pas_koha timestamptz default null,
  pas_id bigint default null
)
returns table (
  id bigint, service_id bigint, service_name text, category_id bigint,
  starts_at timestamptz, ends_at timestamptz, status text,
  customer_name text, created_at timestamptz, sort_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  termi text := nullif(translate(lower(btrim(kerkimi)), 'ëçËÇ', 'ecec'), '');
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  if renditja is null or renditja not in ('fillimi_asc', 'fillimi_desc', 'krijimi_asc', 'krijimi_desc')
    or (gjendja is not null and gjendja not in ('ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar'))
    or char_length(termi) > 100
    or ((pas_koha is null) <> (pas_id is null))
    or ((nga is null) <> (deri is null))
    or (nga is not null and nga >= deri)
  then
    raise exception 'Invalid appointment filters' using errcode = '22023';
  end if;

  return query
  select a.id, a.service_id, s.name, a.category_id, a.starts_at, a.ends_at, a.status,
    p.emri, a.created_at, koha.vlera
  from public.appointments as a
  join public.services as s on s.id = a.service_id
  left join public.profiles as p on p.id = a.klienti_id
  cross join lateral (
    select case when renditja in ('krijimi_asc', 'krijimi_desc') then a.created_at else a.starts_at end
  ) as koha(vlera)
  where (termini_id is null or a.id = termini_id)
    and (gjendja is null or a.status = gjendja)
    and (kategoria is null or a.category_id = kategoria)
    and (nga is null or (a.starts_at >= nga and a.starts_at < deri))
    and (termi is null
      or strpos(translate(lower(s.name), 'ëçËÇ', 'ecec'), termi) > 0
      or strpos(translate(lower(p.emri), 'ëçËÇ', 'ecec'), termi) > 0)
    and (pas_id is null or case when renditja in ('fillimi_asc', 'krijimi_asc')
      then (koha.vlera, a.id) > (pas_koha, pas_id)
      else (koha.vlera, a.id) < (pas_koha, pas_id)
    end)
  order by
    case when renditja in ('fillimi_asc', 'krijimi_asc') then koha.vlera end asc,
    case when renditja in ('fillimi_asc', 'krijimi_asc') then a.id end asc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then koha.vlera end desc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then a.id end desc
  limit 50;
end;
$$;

create function public.numri_i_termineve_ne_pritje()
returns bigint
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  return (select count(*) from public.appointments as a where a.status = 'ne_pritje');
end;
$$;

revoke all on function public.kerko_terminet_e_sallonit(bigint, text, text, bigint, timestamptz, timestamptz, text, timestamptz, bigint)
  from public, anon, authenticated;
revoke all on function public.numri_i_termineve_ne_pritje() from public, anon, authenticated;
grant execute on function public.kerko_terminet_e_sallonit(bigint, text, text, bigint, timestamptz, timestamptz, text, timestamptz, bigint)
  to authenticated;
grant execute on function public.numri_i_termineve_ne_pritje() to authenticated;


-- ===== 20261222000400_owner_dashboard.sql

alter table public.appointments add column completed_at timestamptz
  check (completed_at is null or (status = 'konfirmuar' and completed_at >= ends_at));

revoke insert on public.appointments from public, anon, authenticated;
grant insert (service_id, starts_at, ends_at) on public.appointments to authenticated;

create view salon_private.owner_appointments as
select a.id, a.service_id, s.name as service_name, a.category_id, a.starts_at, a.ends_at,
  a.status, p.emri as customer_name, a.created_at, a.starts_at as sort_at, a.completed_at
from public.appointments a
join public.services s on s.id = a.service_id
left join public.profiles p on p.id = a.klienti_id;
revoke all on salon_private.owner_appointments from public, anon, authenticated;

create function public.permbledhja_e_sallonit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  sot date := (now() at time zone 'Europe/Belgrade')::date;
  nga timestamptz := sot::timestamp at time zone 'Europe/Belgrade';
  deri timestamptz := (sot + 1)::timestamp at time zone 'Europe/Belgrade';
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'day', sot,
    'counts', (
      select jsonb_build_object(
        'total', count(*), 'confirmed', count(*) filter (where status = 'konfirmuar' and completed_at is null),
        'completed', count(*) filter (where completed_at is not null),
        'cancelled', count(*) filter (where status = 'anuluar'), 'rejected', count(*) filter (where status = 'refuzuar'))
      from public.appointments where starts_at >= nga and starts_at < deri
    ),
    'pending', public.numri_i_termineve_ne_pritje(),
    'next', (select to_jsonb(v) from salon_private.owner_appointments v
      where status = 'konfirmuar' and starts_at >= now() order by starts_at, id limit 1),
    'timeline', (select coalesce(jsonb_agg(v order by starts_at, id), '[]'::jsonb)
      from salon_private.owner_appointments v where starts_at >= nga and starts_at < deri),
    'recent', (select coalesce(jsonb_agg(v order by created_at desc, id desc), '[]'::jsonb)
      from (select * from salon_private.owner_appointments where status = 'ne_pritje'
        order by created_at desc, id desc limit 5) v)
  );
end;
$$;
revoke all on function public.permbledhja_e_sallonit() from public, anon, authenticated;
grant execute on function public.permbledhja_e_sallonit() to authenticated;


-- ===== 20261222000500_salon_schedule.sql

alter table public.appointments alter column klienti_id drop not null;
create table salon_private.manual_customers (
  appointment_id bigint primary key references public.appointments(id) on delete cascade,
  customer_name text not null check (char_length(customer_name) between 2 and 60),
  notes text check (char_length(notes) <= 300)
);
create table salon_private.schedule_rules (
  id bigint generated always as identity primary key,
  category_id bigint references public.categories(id),
  kind text not null,
  weekday int,
  day date,
  opens time not null,
  closes time not null,
  check (opens < closes),
  check ((kind = 'weekly' and weekday is not null and weekday between 1 and 7 and day is null)
    or (kind in ('exception', 'block', 'break', 'holiday') and weekday is null and day is not null))
);
create unique index schedule_one_weekly on salon_private.schedule_rules (category_id, weekday) nulls not distinct where kind = 'weekly';
create unique index schedule_one_exception on salon_private.schedule_rules (category_id, day) nulls not distinct where kind = 'exception';
insert into salon_private.schedule_rules(kind, weekday, opens, closes)
select 'weekly', d, '09:00', '19:00' from generate_series(1,6) d;

create table salon_private.schedule_lock (id boolean primary key check (id), revision bigint not null);
insert into salon_private.schedule_lock values (true, 0);
alter table salon_private.schedule_rules enable row level security;
alter table salon_private.manual_customers enable row level security;
alter table salon_private.schedule_lock enable row level security;
revoke all on salon_private.schedule_rules, salon_private.manual_customers, salon_private.schedule_lock from public, anon, authenticated;

create function salon_private.lock_schedule()
returns void language sql security definer set search_path = '' as $$
  update salon_private.schedule_lock set revision = revision + 1 where id
$$;

create function salon_private.lock_appointment_statement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.lock_schedule();
  return null;
end;
$$;
create trigger appointments_schedule_lock before insert or update or delete
  on public.appointments for each statement execute function salon_private.lock_appointment_statement();

-- Specific exceptions override general exceptions, then specific and general weekly hours.
-- Blocks always subtract time. Day bounds use the salon's local clock, including DST.
create function salon_private.open_windows(c bigint, d date)
returns tstzmultirange language sql stable set search_path = '' as $$
  select coalesce((
    select tstzmultirange(tstzrange((d + r.opens) at time zone 'Europe/Belgrade',
      (d + r.closes) at time zone 'Europe/Belgrade', '[)'))
    from salon_private.schedule_rules r
    where (r.category_id is null or r.category_id = c)
      and ((d + r.opens) at time zone 'Europe/Belgrade') < ((d + r.closes) at time zone 'Europe/Belgrade')
      and ((r.kind = 'exception' and r.day = d) or (r.kind = 'weekly' and r.weekday = extract(isodow from d)))
    order by (r.kind = 'exception') desc, (r.category_id is not null) desc
    limit 1
  ), '{}'::tstzmultirange) - coalesce((
    select range_agg(tstzrange((d + r.opens) at time zone 'Europe/Belgrade',
      (d + r.closes) at time zone 'Europe/Belgrade', '[)'))
    from salon_private.schedule_rules r
    where (r.category_id is null or r.category_id = c) and r.day = d and r.kind in ('block','break','holiday')
  ), '{}'::tstzmultirange);
$$;

create function salon_private.free_windows(c bigint, d date)
returns tstzmultirange language sql stable set search_path = '' as $$
  select salon_private.open_windows(c, d) - coalesce((
    select range_agg(tstzrange(a.starts_at,a.ends_at,'[)')) from public.appointments a
    where a.category_id = c and a.status in ('ne_pritje','konfirmuar')
      and a.ends_at > (d::timestamp at time zone 'Europe/Belgrade')
      and a.starts_at < ((d + 1)::timestamp at time zone 'Europe/Belgrade')
  ), '{}'::tstzmultirange);
$$;

create function salon_private.validate_booking()
returns trigger language plpgsql security definer set search_path = '' as $$
declare s public.services%rowtype;
begin
  select * into strict s from public.services where id = new.service_id;
  if new.starts_at <= clock_timestamp()
    or new.ends_at is distinct from new.starts_at + make_interval(mins => s.duration_min)
    or not (salon_private.open_windows(s.category_id, (new.starts_at at time zone 'Europe/Belgrade')::date)
      @> tstzrange(new.starts_at,new.ends_at,'[)')) then
    raise exception 'Time unavailable in salon schedule' using errcode = 'PT422';
  end if;
  return new;
end;
$$;
create trigger appointments_validate_schedule before insert or update of service_id, starts_at, ends_at
  on public.appointments for each row execute function salon_private.validate_booking();

create function salon_private.require_owner()
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.identiteti_i_pronarit();
begin
  if uid is null then raise exception 'Salon owner access required' using errcode = '42501'; end if;
  return uid;
end;
$$;

create function public.orari_i_sallonit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select coalesce(jsonb_agg(r order by r.kind,r.weekday,r.day,r.opens,r.id),'[]'::jsonb) from salon_private.schedule_rules r);
end;
$$;

create function public.ruaj_rregullin_e_orarit(
  lloji text, kategoria bigint, dita_javes int, data date, hapja time, mbyllja time, rregulli_id bigint default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  perform salon_private.lock_schedule();
  if lloji <> 'remove' and data is not null and
    ((data + hapja) at time zone 'Europe/Belgrade') >= ((data + mbyllja) at time zone 'Europe/Belgrade') then
    raise exception 'Invalid local scheduling interval' using errcode = '22023';
  end if;
  if lloji = 'remove' then
    delete from salon_private.schedule_rules where id = rregulli_id;
    if not found then raise exception 'Rule no longer exists' using errcode = 'PT409'; end if;
  elsif rregulli_id is not null then
    update salon_private.schedule_rules set kind = lloji, category_id = kategoria,
      weekday = dita_javes, day = data, opens = hapja, closes = mbyllja where id = rregulli_id;
    if not found then raise exception 'Rule no longer exists' using errcode = 'PT409'; end if;
  else
    insert into salon_private.schedule_rules(kind,category_id,weekday,day,opens,closes)
    values (lloji,kategoria,dita_javes,data,hapja,mbyllja);
  end if;
  if exists (
    select 1 from public.appointments a where a.ends_at > now() and a.status in ('ne_pritje','konfirmuar')
      and not (salon_private.open_windows(a.category_id,(a.starts_at at time zone 'Europe/Belgrade')::date)
        @> tstzrange(a.starts_at,a.ends_at,'[)'))
  ) then raise exception 'Schedule conflicts with an active appointment' using errcode = 'PT409'; end if;
end;
$$;

-- Check legacy pending requests when they are confirmed as well.
create function salon_private.validate_confirmation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'konfirmuar' and old.status = 'ne_pritje'
    and not (salon_private.open_windows(new.category_id,(new.starts_at at time zone 'Europe/Belgrade')::date)
      @> tstzrange(new.starts_at,new.ends_at,'[)'))
  then raise exception 'Appointment is outside available hours' using errcode = 'PT422'; end if;
  return new;
end;
$$;
create trigger appointments_validate_confirmation before update of status on public.appointments
  for each row execute function salon_private.validate_confirmation();

-- Only start instants and salon day keys are exposed. No appointment rows or customer data.
create function public.oraret_e_rezervimit(sherbimi bigint, nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if dite is null or dite not between 1 and 14 or nga is null
    or nga < (now() at time zone 'Europe/Belgrade')::date
    or nga > (now() at time zone 'Europe/Belgrade')::date + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  return query
    select nga + d.n, t.start_at
    from public.services s
    cross join generate_series(0, dite - 1) d(n)
    cross join lateral unnest(salon_private.free_windows(s.category_id, nga + d.n)) f(span)
    cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min),
      interval '30 minutes') t(start_at)
    where s.id = sherbimi and t.start_at > now()
    order by 1,2;
end;
$$;

create function public.shto_termin_manual(sherbimi bigint, fillimi timestamptz, emri text, shenime text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare termini bigint;
begin
  perform salon_private.require_owner();
  insert into public.appointments(service_id, klienti_id, starts_at, ends_at, status)
  select s.id, null, fillimi, fillimi + make_interval(mins => s.duration_min), 'konfirmuar'
  from public.services s where s.id = sherbimi returning id into termini;
  if termini is null then raise exception 'Unknown service' using errcode = '22023'; end if;
  insert into salon_private.manual_customers values (termini, nullif(btrim(emri), ''), nullif(btrim(shenime), ''));
  return termini;
end;
$$;

create function public.kryej_terminin(termini_id bigint)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare kryer timestamptz;
begin
  perform salon_private.require_owner();
  update public.appointments set completed_at = clock_timestamp()
    where id = termini_id and status = 'konfirmuar' and completed_at is null and ends_at <= clock_timestamp()
    returning completed_at into kryer;
  if not found then raise exception 'Appointment cannot be completed' using errcode = 'PT409'; end if;
  return kryer;
end;
$$;

create or replace view salon_private.owner_appointments as
select a.id,a.service_id,s.name as service_name,a.category_id,a.starts_at,a.ends_at,a.status,
  coalesce(m.customer_name,p.emri) as customer_name,a.created_at,a.starts_at as sort_at,a.completed_at
from public.appointments a join public.services s on s.id = a.service_id
left join public.profiles p on p.id = a.klienti_id
left join salon_private.manual_customers m on m.appointment_id = a.id;

create function public.detajet_shtese_te_terminit(termini_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select jsonb_build_object('completed_at', a.completed_at, 'customer_name',m.customer_name,'notes',m.notes,
    'can_complete', a.status = 'konfirmuar' and a.completed_at is null and a.ends_at <= now())
    from public.appointments a left join salon_private.manual_customers m on m.appointment_id = a.id
    where a.id = termini_id);
end;
$$;

create function public.kalendari_i_sallonit(nga date, dite int, kategoria bigint default null, sherbimi bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  if nga is null or dite is null or dite not between 1 and 7
  then raise exception 'Invalid calendar period' using errcode = '22023'; end if;
  return jsonb_build_object(
    'appointments', (select coalesce(jsonb_agg(v order by starts_at,id),'[]'::jsonb) from salon_private.owner_appointments v
      where v.ends_at > (nga::timestamp at time zone 'Europe/Belgrade')
        and v.starts_at < ((nga + dite)::timestamp at time zone 'Europe/Belgrade')
        and (kategoria is null or v.category_id = kategoria)
        and (sherbimi is null or v.service_id = sherbimi)),
    'periods', (select coalesce(jsonb_agg(jsonb_build_object(
      'day', nga + d.n, 'category_id', c.id, 'category_name', c.name,
      'open', p.opening, 'available', p.free, 'blocked', p.blockers
    ) order by d.n,c.sort_order,c.id),'[]'::jsonb)
    from generate_series(0,dite-1) d(n) cross join public.categories c
    cross join lateral (select
      (select coalesce(jsonb_agg(jsonb_build_array(lower(w),upper(w)) order by lower(w)),'[]'::jsonb)
        from unnest(salon_private.open_windows(c.id,nga+d.n)) w) opening,
      (select coalesce(jsonb_agg(jsonb_build_array(lower(w),upper(w)) order by lower(w)),'[]'::jsonb)
        from unnest(salon_private.free_windows(c.id,nga+d.n)) w) free,
      (select coalesce(jsonb_agg(jsonb_build_object('kind',r.kind,'opens',r.opens,'closes',r.closes)
        order by r.opens,r.id),'[]'::jsonb) from salon_private.schedule_rules r
        where r.day=nga+d.n and r.kind in ('block','break','holiday') and (r.category_id is null or r.category_id=c.id)) blockers
    ) p where (kategoria is null or c.id=kategoria)
      and (sherbimi is null or exists (select 1 from public.services s where s.id=sherbimi and s.category_id=c.id)))
  );
end;
$$;

revoke all on function public.orari_i_sallonit(),
  public.ruaj_rregullin_e_orarit(text,bigint,int,date,time,time,bigint),
  public.shto_termin_manual(bigint,timestamptz,text,text), public.kryej_terminin(bigint),
  public.detajet_shtese_te_terminit(bigint), public.kalendari_i_sallonit(date,int,bigint,bigint),
  public.oraret_e_rezervimit(bigint,date,int) from public, anon, authenticated;
grant execute on function public.orari_i_sallonit(),
  public.ruaj_rregullin_e_orarit(text,bigint,int,date,time,time,bigint),
  public.shto_termin_manual(bigint,timestamptz,text,text), public.kryej_terminin(bigint),
  public.detajet_shtese_te_terminit(bigint), public.kalendari_i_sallonit(date,int,bigint,bigint) to authenticated;
grant execute on function public.oraret_e_rezervimit(bigint,date,int) to anon, authenticated;

create or replace function public.kerko_terminet_e_sallonit(
  termini_id bigint default null,
  kerkimi text default null,
  gjendja text default null,
  kategoria bigint default null,
  nga timestamptz default null,
  deri timestamptz default null,
  renditja text default 'fillimi_asc',
  pas_koha timestamptz default null,
  pas_id bigint default null
)
returns table (
  id bigint, service_id bigint, service_name text, category_id bigint,
  starts_at timestamptz, ends_at timestamptz, status text,
  customer_name text, created_at timestamptz, sort_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  termi text := nullif(translate(lower(btrim(kerkimi)), 'ëçËÇ', 'ecec'), '');
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  if renditja is null or renditja not in ('fillimi_asc', 'fillimi_desc', 'krijimi_asc', 'krijimi_desc')
    or (gjendja is not null and gjendja not in ('ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar'))
    or char_length(termi) > 100
    or ((pas_koha is null) <> (pas_id is null))
    or ((nga is null) <> (deri is null))
    or (nga is not null and nga >= deri)
  then
    raise exception 'Invalid appointment filters' using errcode = '22023';
  end if;

  return query
  select a.id, a.service_id, s.name, a.category_id, a.starts_at, a.ends_at, a.status,
    coalesce(m.customer_name,p.emri), a.created_at, koha.vlera
  from public.appointments as a
  join public.services as s on s.id = a.service_id
  left join public.profiles as p on p.id = a.klienti_id
  left join salon_private.manual_customers as m on m.appointment_id = a.id
  cross join lateral (
    select case when renditja in ('krijimi_asc', 'krijimi_desc') then a.created_at else a.starts_at end
  ) as koha(vlera)
  where (termini_id is null or a.id = termini_id)
    and (gjendja is null or a.status = gjendja)
    and (kategoria is null or a.category_id = kategoria)
    and (nga is null or (a.starts_at >= nga and a.starts_at < deri))
    and (termi is null
      or strpos(translate(lower(s.name), 'ëçËÇ', 'ecec'), termi) > 0
      or strpos(translate(lower(coalesce(m.customer_name,p.emri)), 'ëçËÇ', 'ecec'), termi) > 0)
    and (pas_id is null or case when renditja in ('fillimi_asc', 'krijimi_asc')
      then (koha.vlera, a.id) > (pas_koha, pas_id)
      else (koha.vlera, a.id) < (pas_koha, pas_id)
    end)
  order by
    case when renditja in ('fillimi_asc', 'krijimi_asc') then koha.vlera end asc,
    case when renditja in ('fillimi_asc', 'krijimi_asc') then a.id end asc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then koha.vlera end desc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then a.id end desc
  limit 50;
end;
$$;

-- ===== 20261222000600_catalog_gallery.sql

alter table public.services add column description text check (char_length(description) <= 500),
 add column archived_at timestamptz;
alter table public.appointments add column booked_price numeric(8,2) check (booked_price >= 0);

create function salon_private.snapshot_service()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select s.price into new.booked_price from public.services s where s.id=new.service_id and s.archived_at is null;
  if not found then raise exception 'Service unavailable' using errcode='PT422'; end if;
  return new;
end;
$$;
create trigger appointments_snapshot_service before insert on public.appointments
 for each row execute function salon_private.snapshot_service();

create function public.katalogu_aktiv(sherbimi bigint default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('categories',jsonb_build_object('name',c.name))
 order by s.category_id,s.sort_order,s.id),'[]'::jsonb)
 from public.services s join public.categories c on c.id=s.category_id
 where s.archived_at is null and (sherbimi is null or s.id=sherbimi)
$$;

create function public.katalogu_i_pronarit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 return (select coalesce(jsonb_agg(s order by s.category_id,s.sort_order,s.id),'[]'::jsonb) from public.services s);
end;
$$;

create function public.ruaj_sherbimin(kategoria bigint, emri text, pershkrimi text,
 cmimi numeric, minutat int, arkivuar boolean, sherbimi bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare rezultati bigint;
begin
 perform salon_private.require_owner();
 perform salon_private.lock_schedule();
 if kategoria is null or emri is null or char_length(btrim(emri)) not between 2 and 80
 or char_length(pershkrimi)>500 or cmimi is null or cmimi not between 0 and 999999.99
 or cmimi<>round(cmimi,2) or minutat is null or minutat not between 5 and 480 or arkivuar is null
 then raise exception 'Invalid service fields' using errcode='22023'; end if;
 if sherbimi is null then
  insert into public.services(category_id,name,description,price,duration_min,archived_at)
  values(kategoria,btrim(emri),nullif(btrim(pershkrimi),''),cmimi,minutat,case when arkivuar then now() end)
  returning id into rezultati;
 else
  update public.services set category_id=kategoria,name=btrim(emri),description=nullif(btrim(pershkrimi),''),
   price=cmimi,duration_min=minutat,archived_at=case when arkivuar then coalesce(archived_at,now()) end
  where id=sherbimi returning id into rezultati;
  if not found then raise exception 'Service not found' using errcode='PT409'; end if;
 end if;
 return rezultati;
end;
$$;

create function public.ruaj_kategorine(emri text,kategoria bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare rezultati bigint;
begin
 perform salon_private.require_owner();
 if emri is null or char_length(btrim(emri)) not between 2 and 60
 then raise exception 'Invalid category name' using errcode='22023'; end if;
 if kategoria is null then insert into public.categories(name) values(btrim(emri)) returning id into rezultati;
 else
  update public.categories set name=btrim(emri) where id=kategoria returning id into rezultati;
  if not found then raise exception 'Category not found' using errcode='PT409'; end if;
 end if;
 return rezultati;
end;
$$;

create table public.salon_information (
 id boolean primary key check(id),
 name text not null check(char_length(name) between 2 and 80),
 description text not null default '' check(char_length(description)<=600),
 address text not null default '' check(char_length(address)<=160)
);
alter table public.salon_information enable row level security;
revoke all on public.salon_information from public,anon,authenticated;
grant select on public.salon_information to anon,authenticated;
create policy salon_information_read on public.salon_information for select to anon,authenticated using(true);

create function public.ruaj_informacionin(emri text,pershkrimi text,adresa text)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 insert into public.salon_information values(true,btrim(emri),coalesce(btrim(pershkrimi),''),coalesce(btrim(adresa),''))
 on conflict (id) do update set name=excluded.name,description=excluded.description,address=excluded.address;
end;
$$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('salon-gallery','salon-gallery',false,5242880,array['image/jpeg','image/png','image/webp']);

create table public.salon_gallery (
 path text primary key check(path ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$'),
 position bigint not null,
 created_at timestamptz not null default now()
);
alter table public.salon_gallery enable row level security;
revoke all on public.salon_gallery from public,anon,authenticated;
grant select on public.salon_gallery to anon,authenticated;
create policy salon_gallery_read on public.salon_gallery for select to anon,authenticated using(true);

create policy salon_gallery_published_objects on storage.objects for select to anon,authenticated
 using(bucket_id='salon-gallery' and exists(select from public.salon_gallery g where g.path=name));
create policy salon_gallery_owner_objects on storage.objects for select to authenticated
 using(bucket_id='salon-gallery' and (select public.identiteti_i_pronarit()) is not null);
create policy salon_gallery_upload on storage.objects for insert to authenticated
 with check(bucket_id='salon-gallery' and name ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$' and (select public.identiteti_i_pronarit()) is not null);
create policy salon_gallery_delete on storage.objects for delete to authenticated
 using(bucket_id='salon-gallery' and (select public.identiteti_i_pronarit()) is not null
 and not exists(select from public.salon_gallery g where g.path=name));

create function public.menaxho_foton(skedari text,veprimi text)
returns void language plpgsql security definer set search_path = '' as $$
declare pos bigint; other public.salon_gallery%rowtype;
begin
 perform salon_private.require_owner();
 perform salon_private.lock_schedule();
 if veprimi='add' then
  if not exists(select from storage.objects where bucket_id='salon-gallery' and name=skedari)
  then raise exception 'Storage object missing' using errcode='PT409'; end if;
  if (select count(*) from public.salon_gallery)>=30
  then raise exception 'Gallery is full' using errcode='PT409'; end if;
  insert into public.salon_gallery(path,position)
   select skedari,coalesce(max(position),0)+1 from public.salon_gallery on conflict(path) do nothing;
 elsif veprimi='remove' then delete from public.salon_gallery where path=skedari;
 elsif veprimi in ('up','down') then
  select position into pos from public.salon_gallery where path=skedari;
  select * into other from public.salon_gallery where
   (veprimi='up' and position<pos) or (veprimi='down' and position>pos)
   order by abs(position-pos) limit 1;
  if found then
   update public.salon_gallery set position=other.position where path=skedari;
   update public.salon_gallery set position=pos where path=other.path;
  end if;
 else raise exception 'Invalid gallery action' using errcode='22023'; end if;
end;
$$;

revoke all on function public.katalogu_aktiv(bigint),public.katalogu_i_pronarit(),
 public.ruaj_sherbimin(bigint,text,text,numeric,int,boolean,bigint),public.ruaj_kategorine(text,bigint),
 public.ruaj_informacionin(text,text,text),public.menaxho_foton(text,text) from public,anon,authenticated;
grant execute on function public.katalogu_aktiv(bigint) to anon,authenticated;
grant execute on function public.katalogu_i_pronarit(),public.ruaj_sherbimin(bigint,text,text,numeric,int,boolean,bigint),
 public.ruaj_kategorine(text,bigint),public.ruaj_informacionin(text,text,text),public.menaxho_foton(text,text) to authenticated;

create or replace function public.oraret_e_rezervimit(sherbimi bigint, nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if dite is null or dite not between 1 and 14 or nga is null
    or nga < (now() at time zone 'Europe/Belgrade')::date
    or nga > (now() at time zone 'Europe/Belgrade')::date + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  return query
    select nga + d.n, t.start_at
    from public.services s
    cross join generate_series(0, dite - 1) d(n)
    cross join lateral unnest(salon_private.free_windows(s.category_id, nga + d.n)) f(span)
    cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min),
      interval '30 minutes') t(start_at)
    where s.id = sherbimi and s.archived_at is null and t.start_at > now()
    order by 1,2;
end;
$$;

-- ===== 20261222000700_customers_analytics.sql

create view salon_private.customer_visits as
select a.id,a.starts_at,a.ends_at,a.status,a.completed_at,a.booked_price,
 s.name as service_name,
 coalesce(m.customer_name,p.emri) as customer_name,
 coalesce(a.klienti_id::text,'manual-'||a.id::text) as customer_key
from public.appointments a join public.services s on s.id=a.service_id
left join public.profiles p on p.id=a.klienti_id
left join salon_private.manual_customers m on m.appointment_id=a.id;
revoke all on salon_private.customer_visits from public,anon,authenticated;

create function public.klientet_e_sallonit(kerkimi text default null,pas bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 if char_length(kerkimi)>100 then raise exception 'Invalid search' using errcode='22023'; end if;
 return (select coalesce(jsonb_agg(g order by handle),'[]'::jsonb) from (
  select min(id) as handle,max(customer_name) as name,count(*) as appointments,
   count(*) filter(where completed_at is not null) as visits,
   max(starts_at) filter(where completed_at is not null) as last_visit,
   min(starts_at) filter(where starts_at>=now() and status in ('konfirmuar','ne_pritje')) as next_appointment,
   customer_key like 'manual-%' as manual
  from salon_private.customer_visits
  group by customer_key
  having (pas is null or min(id)>pas)
    and (nullif(btrim(kerkimi),'') is null or strpos(
      translate(lower(coalesce(max(customer_name),'')),'ëçËÇ','ecec'),
      translate(lower(btrim(kerkimi)),'ëçËÇ','ecec'))>0)
  order by handle limit 50
 ) g);
end;
$$;

create function public.historia_e_klientit(termini bigint,pas_koha timestamptz default null,pas_id bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare lidhja text;
begin
 perform salon_private.require_owner();
 select customer_key into lidhja from salon_private.customer_visits where id=termini;
 if ((pas_koha is null)<>(pas_id is null)) then raise exception 'Invalid cursor' using errcode='22023'; end if;
 return (select coalesce(jsonb_agg(v order by starts_at desc,id desc),'[]'::jsonb) from (
  select id,starts_at,ends_at,status,completed_at,service_name,booked_price
  from salon_private.customer_visits where customer_key=lidhja
  and (pas_id is null or (starts_at,id)<(pas_koha,pas_id))
  order by starts_at desc,id desc limit 50
 ) v);
end;
$$;

create function public.statistikat_e_sallonit(nga date,deri date,grupimi text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 if nga is null or deri is null or deri<=nga or deri-nga>366 or grupimi is null
 or grupimi not in ('day','week','month') then raise exception 'Invalid analytics period' using errcode='22023'; end if;
 return (with r as materialized (
  select a.*, (a.starts_at at time zone 'Europe/Belgrade') as lokale
  from public.appointments a where starts_at>=(nga::timestamp at time zone 'Europe/Belgrade')
   and starts_at<(deri::timestamp at time zone 'Europe/Belgrade')
 ), totals as (
  select count(*) as total,count(*) filter(where status='konfirmuar' and completed_at is null) as confirmed,
   count(*) filter(where completed_at is not null) as completed,count(*) filter(where status='refuzuar') as rejected,
   count(*) filter(where status='anuluar') as cancelled,count(*) filter(where status='ne_pritje') as pending,
   count(booked_price) filter(where status='konfirmuar') as priced_count,
   sum(booked_price) filter(where status='konfirmuar') as booked_value,
   count(*) filter(where status='konfirmuar' and booked_price is null) as missing_prices
  from r
 )
 select to_jsonb(totals)||jsonb_build_object(
  'trends',(select coalesce(jsonb_agg(z order by period),'[]'::jsonb) from
   (select date_trunc(grupimi,lokale)::date as period,count(*) as count from r group by 1) z),
  'services',(select coalesce(jsonb_agg(z order by count desc,name),'[]'::jsonb) from
   (select s.name,count(*) as count from r join public.services s on s.id=r.service_id
    where r.status='konfirmuar' group by s.id,s.name order by count desc,s.name limit 5) z),
  'categories',(select coalesce(jsonb_agg(z order by count desc,name),'[]'::jsonb) from
   (select c.name,count(*) as count from r join public.categories c on c.id=r.category_id
    where r.status='konfirmuar' group by c.id,c.name order by count desc,c.name limit 5) z),
  'hours',(select coalesce(jsonb_agg(z order by count desc,hour),'[]'::jsonb) from
   (select extract(hour from lokale) as hour,count(*) as count from r group by 1 order by count desc,hour limit 5) z),
  'returning',(select count(*) from (select klienti_id from r where klienti_id is not null
   and completed_at is not null group by klienti_id having count(*)>=2) z)
 ) from totals);
end;
$$;

revoke all on function public.klientet_e_sallonit(text,bigint),public.historia_e_klientit(bigint,timestamptz,bigint),
 public.statistikat_e_sallonit(date,date,text) from public,anon,authenticated;
grant execute on function public.klientet_e_sallonit(text,bigint),public.historia_e_klientit(bigint,timestamptz,bigint),
 public.statistikat_e_sallonit(date,date,text) to authenticated;

-- ===== 20261222000800_app_notifications.sql

create table public.salon_notifications (
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users(id) on delete cascade,
 audience text not null check(audience in ('owner','customer')),
 kind text not null check(kind in ('request','confirmed','rejected','cancelled','completed','schedule')),
 appointment_id bigint references public.appointments(id) on delete cascade,
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index salon_notifications_recipient on public.salon_notifications(recipient,id desc);
create index salon_notifications_unread on public.salon_notifications(recipient,id) where read_at is null;
alter table public.salon_notifications enable row level security;
revoke all on public.salon_notifications from public,anon,authenticated;
grant select, update(read_at) on public.salon_notifications to authenticated;
create policy notification_self_read on public.salon_notifications for select to authenticated
 using(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null));
create policy notification_self_update on public.salon_notifications for update to authenticated
 using(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null))
 with check(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null));

create function salon_private.notify_appointment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare event_kind text;
begin
 if tg_op='INSERT' then
  if new.status='ne_pritje' then event_kind:='request';
  elsif new.status='konfirmuar' then event_kind:='confirmed';
  else return new;
  end if;
 elsif new.completed_at is distinct from old.completed_at and new.completed_at is not null then event_kind:='completed';
 elsif new.status is distinct from old.status then
  event_kind:=case new.status when 'konfirmuar' then 'confirmed' when 'refuzuar' then 'rejected' when 'anuluar' then 'cancelled' end;
 end if;
 if event_kind is null then return new; end if;
 insert into public.salon_notifications(recipient,audience,kind,appointment_id)
 select user_id,'owner',event_kind,new.id from salon_private.owners;
 if new.klienti_id is not null and event_kind<>'request' then
  insert into public.salon_notifications(recipient,audience,kind,appointment_id)
  values(new.klienti_id,'customer',event_kind,new.id);
 end if;
 return new;
end;
$$;
create trigger appointments_notify after insert or update of status,completed_at on public.appointments
 for each row execute function salon_private.notify_appointment();

create function salon_private.notify_schedule()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.salon_notifications(recipient,audience,kind)
 select user_id,'owner','schedule' from salon_private.owners;
 return null;
end;
$$;
create trigger schedule_notify after insert or update or delete on salon_private.schedule_rules
 for each statement execute function salon_private.notify_schedule();

alter publication supabase_realtime add table public.salon_notifications;

-- ===== 20261222000900_smart_operations.sql

create table salon_private.reschedule_history (
 id bigint generated always as identity primary key,
 appointment_id bigint not null references public.appointments(id) on delete cascade,
 old_start timestamptz not null, old_end timestamptz not null,
 new_start timestamptz not null, new_end timestamptz not null,
 changed_at timestamptz not null default now()
);
create table salon_private.waitlist (
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users(id) on delete cascade,
 service_id bigint not null references public.services(id),
 day date not null, closed_at timestamptz,
 unique(recipient,service_id,day)
);
alter table salon_private.reschedule_history enable row level security;
alter table salon_private.waitlist enable row level security;
revoke all on salon_private.reschedule_history,salon_private.waitlist from public,anon,authenticated;

create function public.alternativa_termini(sherbimi bigint, preferuar timestamptz, termini bigint default null)
returns table(starts_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare d date; c bigint; z interval; a public.appointments%rowtype;
begin
 if preferuar is null or not isfinite(preferuar) then raise exception 'Invalid time' using errcode='22023'; end if;
 d := (preferuar at time zone 'Europe/Belgrade')::date;
 if d < (now() at time zone 'Europe/Belgrade')::date or d > (now() at time zone 'Europe/Belgrade')::date+60
 then raise exception 'Invalid availability period' using errcode='22023'; end if;
 if termini is null then
  return query select x.starts_at from public.oraret_e_rezervimit(sherbimi,d,7) x
   order by abs(extract(epoch from (x.starts_at-preferuar))),x.starts_at limit 8;
 else
  perform salon_private.require_owner();
  select * into a from public.appointments where id=termini;
  if not found or a.status not in ('ne_pritje','konfirmuar') or a.starts_at<=now() then return; end if;
  c:=a.category_id; z:=a.ends_at-a.starts_at;
  return query select t.at_time from generate_series(0,6) g(n)
   cross join lateral unnest(salon_private.open_windows(c,d+g.n)) w(span)
   cross join lateral generate_series(lower(w.span),upper(w.span)-z,interval '30 minutes') t(at_time)
   where t.at_time>now() and t.at_time<>a.starts_at and not exists(
    select from public.appointments b where b.id<>a.id and b.category_id=c
     and b.status in ('ne_pritje','konfirmuar') and tstzrange(b.starts_at,b.ends_at) && tstzrange(t.at_time,t.at_time+z))
   order by abs(extract(epoch from (t.at_time-preferuar))),t.at_time limit 8;
 end if;
end;
$$;

-- Moving an existing appointment preserves the original service, category and duration.
create or replace function salon_private.validate_booking()
returns trigger language plpgsql security definer set search_path='' as $$
declare c bigint; z interval;
begin
 if tg_op='UPDATE' then
  if new.service_id is distinct from old.service_id then raise exception 'Service is immutable' using errcode='PT422'; end if;
  c:=old.category_id; z:=old.ends_at-old.starts_at;
 else
  select s.category_id,make_interval(mins=>s.duration_min) into strict c,z from public.services s where s.id=new.service_id;
 end if;
 if new.starts_at<=clock_timestamp() or new.ends_at is distinct from new.starts_at+z
  or not (salon_private.open_windows(c,(new.starts_at at time zone 'Europe/Belgrade')::date)
   @> tstzrange(new.starts_at,new.ends_at,'[)'))
 then raise exception 'Time unavailable in salon schedule' using errcode='PT422'; end if;
 return new;
end;
$$;

alter table public.salon_notifications drop constraint salon_notifications_kind_check;
alter table public.salon_notifications add constraint salon_notifications_kind_check
 check(kind in ('request','confirmed','rejected','cancelled','completed','schedule','rescheduled'));

create function public.zhvendos_terminin(termini bigint, fillimi_i_pare timestamptz, fillimi_i_ri timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare a public.appointments%rowtype; finish timestamptz;
begin
 perform salon_private.require_owner();
 perform salon_private.lock_schedule();
 select * into a from public.appointments where id=termini for update;
 if not found or a.starts_at is distinct from fillimi_i_pare or a.starts_at<=clock_timestamp()
  or a.status not in ('ne_pritje','konfirmuar') or a.completed_at is not null
 then raise exception 'Appointment cannot be rescheduled' using errcode='PT409'; end if;
 if fillimi_i_ri is null or not isfinite(fillimi_i_ri) or fillimi_i_ri=a.starts_at
 then raise exception 'Invalid new appointment time' using errcode='22023'; end if;
 finish:=fillimi_i_ri+(a.ends_at-a.starts_at);
 update public.appointments set starts_at=fillimi_i_ri,ends_at=finish where id=a.id;
 insert into salon_private.reschedule_history(appointment_id,old_start,old_end,new_start,new_end)
 values(a.id,a.starts_at,a.ends_at,fillimi_i_ri,finish);
 insert into public.salon_notifications(recipient,audience,kind,appointment_id)
 select user_id,'owner','rescheduled',a.id from salon_private.owners;
 if a.klienti_id is not null then
  insert into public.salon_notifications(recipient,audience,kind,appointment_id)
  values(a.klienti_id,'customer','rescheduled',a.id);
 end if;
end;
$$;

create function public.ruaj_pritjen(sherbimi bigint, data date)
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign-in required' using errcode='42501'; end if;
 perform salon_private.lock_schedule();
 if not exists(select from public.services s where s.id=sherbimi and s.archived_at is null)
 then raise exception 'Service unavailable' using errcode='PT422'; end if;
 if exists(select from public.oraret_e_rezervimit(sherbimi,data,1))
 then raise exception 'Slots already available' using errcode='PT409'; end if;
 insert into salon_private.waitlist(recipient,service_id,day) values(uid,sherbimi,data)
 on conflict(recipient,service_id,day) do update set closed_at=null;
end;
$$;

create function public.lista_e_pritjes(pronari boolean default false,pas bigint default null)
returns table(id bigint,service_name text,day date,customer_name text,first_slot timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sot date:=(now() at time zone 'Europe/Belgrade')::date;
begin
 if uid is null then raise exception 'Sign-in required' using errcode='42501'; end if;
 if pronari then perform salon_private.require_owner(); end if;
 return query select w.id,s.name,w.day,p.emri,
  (select min(x.starts_at) from public.oraret_e_rezervimit(w.service_id,w.day,1) x)
 from salon_private.waitlist w join public.services s on s.id=w.service_id
 left join public.profiles p on p.id=w.recipient
 where (pronari or w.recipient=uid) and w.closed_at is null
 and w.day between sot and sot+60 and (pas is null or w.id>pas)
 order by w.id limit 50;
end;
$$;

create function public.mbyll_pritjen(rreshti bigint,pronari boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign-in required' using errcode='42501'; end if;
 if pronari then perform salon_private.require_owner(); end if;
 update salon_private.waitlist set closed_at=now() where id=rreshti and (pronari or recipient=uid) and closed_at is null;
 if not found then raise exception 'Waitlist entry unavailable' using errcode='PT409'; end if;
end;
$$;

create function public.pasqyra_e_orarit(nga date,deri date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare sot date:=(now() at time zone 'Europe/Belgrade')::date;
begin
 perform salon_private.require_owner();
 if nga is null or deri is null or deri<=nga or deri-nga>90 or deri>sot
 then raise exception 'Invalid retrospective window' using errcode='22023'; end if;
 return jsonb_build_object(
 'cancellations',(select coalesce(jsonb_agg(x order by count desc,hour),'[]') from (
  select extract(hour from starts_at at time zone 'Europe/Belgrade') as hour,count(*) as count
  from public.appointments where status='anuluar'
   and starts_at>=nga::timestamp at time zone 'Europe/Belgrade' and starts_at<deri::timestamp at time zone 'Europe/Belgrade'
  group by 1 order by count desc,hour limit 4) x),
 'capacity',(select coalesce(jsonb_agg(x order by name),'[]') from (
  select c.name,
   round(sum(extract(epoch from upper(w.span)-lower(w.span)))/3600,1) as open_hours,
   round(sum(extract(epoch from upper(w.span)-lower(w.span)))/3600 -
    coalesce((select sum(extract(epoch from upper(f.span)-lower(f.span)))/3600
     from generate_series(0,deri-nga-1) g(n)
     cross join lateral unnest(salon_private.free_windows(c.id,nga+g.n)) f(span)),0),1) as reserved_hours
  from public.categories c cross join generate_series(0,deri-nga-1) d(n)
   cross join lateral unnest(salon_private.open_windows(c.id,nga+d.n)) w(span)
  group by c.id,c.name) x)
 );
end;
$$;

revoke all on function public.alternativa_termini(bigint,timestamptz,bigint),
 public.zhvendos_terminin(bigint,timestamptz,timestamptz),public.ruaj_pritjen(bigint,date),
 public.lista_e_pritjes(boolean,bigint),public.mbyll_pritjen(bigint,boolean),public.pasqyra_e_orarit(date,date)
 from public,anon,authenticated;
grant execute on function public.alternativa_termini(bigint,timestamptz,bigint) to anon,authenticated;
grant execute on function public.zhvendos_terminin(bigint,timestamptz,timestamptz),public.ruaj_pritjen(bigint,date),
 public.lista_e_pritjes(boolean,bigint),public.mbyll_pritjen(bigint,boolean),public.pasqyra_e_orarit(date,date) to authenticated;

-- ===== 20261222001000_public_hours_and_appointment_display.sql

create function salon_private.open_windows(c bigint, d date, vetem_javor boolean)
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
  ), '{}'::tstzmultirange);
$$;

create or replace function salon_private.open_windows(c bigint, d date)
returns tstzmultirange language sql stable set search_path = '' as $$
  select salon_private.open_windows(c,d,false);
$$;
revoke all on function salon_private.open_windows(bigint,date,boolean) from public, anon, authenticated;

create function public.orari_publik_i_sallonit()
returns jsonb language sql stable security definer set search_path = '' as $$
  with data as (
    select (now() at time zone 'Europe/Belgrade')::date as sot
  ), kategorite as (
    select c.id, c.name, d.sot, date_trunc('week',d.sot::timestamp)::date as hene,
      salon_private.open_windows(c.id,d.sot) as aktual
    from public.categories c cross join data d
    where exists (select from public.services s where s.category_id=c.id and s.archived_at is null)
  )
  select jsonb_build_object('dita',(select sot from data),'kategorite',coalesce((
    select jsonb_agg(jsonb_build_object(
      'emri',k.name,
      'orarIndryshem',k.aktual <> salon_private.open_windows(k.id,k.sot,true),
      'sot',(select coalesce(jsonb_agg(jsonb_build_object('fillimi',lower(w.span),'fundi',upper(w.span)) order by lower(w.span)),'[]')
        from unnest(k.aktual) w(span)),
      'java',(select jsonb_agg(coalesce((select jsonb_agg(jsonb_build_object(
          'fillimi',lower(w.span),'fundi',upper(w.span)) order by lower(w.span))
        from unnest(salon_private.open_windows(k.id,k.hene+d.n,true)) w(span)),'[]') order by d.n)
        from generate_series(0,6) d(n))
    ) order by k.name,k.id) from kategorite k
  ),'[]'));
$$;
revoke all on function public.orari_publik_i_sallonit() from public, anon, authenticated;
grant execute on function public.orari_publik_i_sallonit() to anon, authenticated;

create or replace function public.detajet_shtese_te_terminit(termini_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select jsonb_build_object('completed_at', a.completed_at, 'customer_name',m.customer_name,'notes',m.notes,
    'booked_price',a.booked_price,'current_price',s.price,
    'can_complete', a.status = 'konfirmuar' and a.completed_at is null and a.ends_at <= now())
    from public.appointments a left join salon_private.manual_customers m on m.appointment_id = a.id
    left join public.services s on s.id=a.service_id
    where a.id = termini_id);
end;
$$;

create or replace function public.historia_e_klientit(termini bigint,pas_koha timestamptz default null,pas_id bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare lidhja text;
begin
 perform salon_private.require_owner();
 select customer_key into lidhja from salon_private.customer_visits where id=termini;
 if ((pas_koha is null)<>(pas_id is null)) then raise exception 'Invalid cursor' using errcode='22023'; end if;
 return (select coalesce(jsonb_agg(v order by starts_at desc,id desc),'[]'::jsonb) from (
  select v.id,v.starts_at,v.ends_at,v.status,v.completed_at,v.service_name,v.booked_price,s.price as current_price
  from salon_private.customer_visits v join public.appointments a on a.id=v.id
  left join public.services s on s.id=a.service_id where v.customer_key=lidhja
  and (pas_id is null or (v.starts_at,v.id)<(pas_koha,pas_id))
  order by v.starts_at desc,v.id desc limit 50
 ) v);
end;
$$;


commit;
