begin;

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
commit;
