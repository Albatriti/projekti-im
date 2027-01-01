-- Disa shërbime në një vizitë (sugjerim i testueses së parë, 31 dhjetor 2026).
-- Çdo shërbim mbetet termin më vete, sepse mund ta bëjë punonjëse tjetër dhe salloni e pranon veç.
-- visit_id i lidh terminet që klientja i kërkoi bashkë. Terminet ekzistuese mbeten me visit_id bosh.
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet një herë, pas 20261230001300.
begin;

-- Klientja e lexon, por nuk e shkruan dot vetë: leja e shtimit mbetet vetëm për shërbimin dhe kohën.
alter table public.appointments add column visit_id uuid;
create index appointments_visit_idx on public.appointments (visit_id) where visit_id is not null;

-- Minutat e përgatitjes janë mes dy klienteve, prandaj nuk vlejnë brenda së njëjtës vizitë.
create function salon_private.staff_is_busy(c bigint, nga timestamptz, deri timestamptz, pervec bigint, vizita uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select from public.appointments a cross join salon_private.booking_settings b
    cross join lateral (select make_interval(mins => case when a.visit_id = vizita then 0 else b.buffer_min end) as koha) p
    where a.id is distinct from pervec and a.status in ('ne_pritje', 'konfirmuar')
      and salon_private.same_staff(a.category_id, c)
      and a.starts_at < deri + p.koha and a.ends_at > nga - p.koha);
$$;

create or replace function salon_private.staff_is_busy(c bigint, nga timestamptz, deri timestamptz, pervec bigint)
returns boolean language sql stable set search_path = '' as $$
  select salon_private.staff_is_busy(c, nga, deri, pervec, (select a.visit_id from public.appointments a where a.id = pervec));
$$;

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
  if salon_private.staff_is_busy(c, new.starts_at, new.ends_at, new.id, new.visit_id)
  then raise exception 'Staff is busy at this time' using errcode = '23P01'; end if;
  return new;
end;
$$;

-- Kufiri i kërkesave në pritje numëron vizitat, jo shërbimet.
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
  if (select count(distinct coalesce(a.visit_id::text, a.id::text)) from public.appointments a
      where a.klienti_id = new.klienti_id and a.status = 'ne_pritje' and a.starts_at > now()
        and (new.visit_id is null or a.visit_id is distinct from new.visit_id)) >= r.max_pending then
    raise exception 'Ke arritur kufirin e kërkesave në pritje (%). Prit përgjigjen e sallonit.', r.max_pending using errcode = 'PT429';
  end if;
  return new;
end;
$$;

-- Shërbimet sipas radhës së zgjedhur, me minutat nga fillimi i vizitës. Pa llogari dhe pa të dhëna klientesh.
create function salon_private.visit_services(sherbimet bigint[])
returns table (rendi int, service_id bigint, category_id bigint, nga interval, deri interval)
language plpgsql stable set search_path = '' as $$
begin
  if sherbimet is null or cardinality(sherbimet) not between 1 and 5
    or (select count(distinct x) from unnest(sherbimet) x) <> cardinality(sherbimet)
  then raise exception 'Invalid services' using errcode = '22023'; end if;
  if (select count(*) from public.services s where s.id = any(sherbimet) and s.archived_at is null) <> cardinality(sherbimet)
  then raise exception 'Service unavailable' using errcode = 'PT422'; end if;
  return query
    select u.ord::int, s.id, s.category_id,
      make_interval(mins => (sum(s.duration_min) over (order by u.ord) - s.duration_min)::int),
      make_interval(mins => (sum(s.duration_min) over (order by u.ord))::int)
    from unnest(sherbimet) with ordinality u(id, ord) join public.services s on s.id = u.id
    order by u.ord;
end;
$$;

-- Orët kur të gjitha shërbimet kanë vend njëri pas tjetrit.
create function public.oraret_e_vizites(sherbimet bigint[], nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
    with v as materialized (select * from salon_private.visit_services(sherbimet)),
    o as materialized (select x.day, x.starts_at from public.oraret_e_rezervimit(sherbimet[1], nga, dite) x),
    f as materialized (select d.day, k.category_id, salon_private.free_windows(k.category_id, d.day) as lira
      from (select distinct o.day from o) d cross join (select distinct v.category_id from v) k)
    select o.day, o.starts_at from o
    where not exists (select from v join f on f.day = o.day and f.category_id = v.category_id
      where not (f.lira @> tstzrange(o.starts_at + v.nga, o.starts_at + v.deri, '[)')))
    order by 1, 2;
end;
$$;

-- Të gjitha ose asnjë: nëse njëri shërbim nuk zihet dot, funksioni dështon dhe nuk mbetet asgjë.
create function public.rezervo_viziten(sherbimet bigint[], fillimi timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare vizita uuid := gen_random_uuid(); s record;
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if fillimi is null or not isfinite(fillimi) then raise exception 'Invalid time' using errcode = '22023'; end if;
  for s in select * from salon_private.visit_services(sherbimet) v order by v.rendi loop
    insert into public.appointments(service_id, klienti_id, starts_at, ends_at, status, visit_id)
    values (s.service_id, auth.uid(), fillimi + s.nga, fillimi + s.deri, 'ne_pritje', vizita);
  end loop;
  return vizita;
end;
$$;

-- Paneli: shërbimet e tjera të së njëjtës vizitë.
create function public.vizita_e_terminit(termini bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'service_name', s.name,
      'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status) order by b.starts_at), '[]')
    from public.appointments a join public.appointments b on b.visit_id = a.visit_id and b.id <> a.id
    join public.services s on s.id = b.service_id where a.id = termini);
end;
$$;

revoke all on function salon_private.staff_is_busy(bigint,timestamptz,timestamptz,bigint,uuid),
  salon_private.visit_services(bigint[]) from public, anon, authenticated;
revoke all on function public.oraret_e_vizites(bigint[],date,int), public.rezervo_viziten(bigint[],timestamptz),
  public.vizita_e_terminit(bigint) from public, anon, authenticated;
grant execute on function public.oraret_e_vizites(bigint[],date,int) to anon, authenticated;
grant execute on function public.rezervo_viziten(bigint[],timestamptz), public.vizita_e_terminit(bigint) to authenticated;

commit;
notify pgrst, 'reload schema';
