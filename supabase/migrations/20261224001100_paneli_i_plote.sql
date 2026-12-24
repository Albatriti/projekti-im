-- Paneli i sallonit, pjesa që mungonte:
--   1) salloni anulon një termin të konfirmuar, me arsye
--   2) historia e një termini
--   3) kërkesat pa përgjigje mbyllen kur kalon ora e tyre
--   4) kufi për kërkesat në pritje dhe për ditët përpara
--   5) pronari sheh telefonin e klientes që ka termin, dhe burimin e terminit manual
--   6) pronari sheh cilat termine pengojnë një ndryshim orari
--   7) njoftimet: jo për veprimet e veta; po kur një termin zhduket me llogarinë
--   8) renditja e shërbimeve dhe statistika shtesë
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS:
-- tabelat e reja janë private dhe lexohen vetëm nga funksionet që kontrollojnë pronarin.
-- Ekzekutohet një herë, pas 20261222001000.
begin;

-- 1) ANULIMI -----------------------------------------------------------------
create table salon_private.cancellations (
  appointment_id bigint primary key references public.appointments(id) on delete cascade,
  actor text not null check (actor in ('salloni', 'klientja', 'skadoi')),
  reason text check (char_length(reason) between 1 and 300),
  cancelled_at timestamptz not null default now()
);
alter table salon_private.cancellations enable row level security;
revoke all on salon_private.cancellations from public, anon, authenticated;

-- Çdo anulim regjistrohet vetë, nga cilado anë që vjen.
create function salon_private.record_cancellation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'anuluar' and old.status <> 'anuluar' then
    insert into salon_private.cancellations(appointment_id, actor)
    values (new.id, case when new.klienti_id = auth.uid() then 'klientja' else 'salloni' end);
  end if;
  return new;
end;
$$;
create trigger appointments_record_cancellation after update of status on public.appointments
  for each row execute function salon_private.record_cancellation();

create function public.anulo_nga_salloni(termini_id bigint, arsyeja text)
returns void language plpgsql security definer set search_path = '' as $$
declare arsyeja_paster text := nullif(btrim(arsyeja), '');
begin
  perform salon_private.require_owner();
  if arsyeja_paster is null or char_length(arsyeja_paster) > 300
  then raise exception 'Reason required' using errcode = '22023'; end if;
  update public.appointments set status = 'anuluar'
  where id = termini_id and status = 'konfirmuar' and completed_at is null;
  if not found then raise exception 'Appointment cannot be cancelled' using errcode = 'PT409'; end if;
  update salon_private.cancellations set actor = 'salloni', reason = arsyeja_paster where appointment_id = termini_id;
end;
$$;

-- 2) SKADIMI -----------------------------------------------------------------
-- Një kërkesë pa përgjigje nuk vlen më kur kalon ora e saj. E thërret paneli kur hapet.
create function public.mbyll_kerkesat_e_skaduara()
returns int language plpgsql security definer set search_path = '' as $$
declare mbyllur bigint[];
begin
  perform salon_private.require_owner();
  if not exists (select from public.appointments where status = 'ne_pritje' and starts_at <= now()) then return 0; end if;
  with u as (
    update public.appointments set status = 'anuluar'
    where status = 'ne_pritje' and starts_at <= now() returning id
  ) select array_agg(id) into mbyllur from u;
  update salon_private.cancellations set actor = 'skadoi' where appointment_id = any(mbyllur);
  return coalesce(array_length(mbyllur, 1), 0);
end;
$$;

create or replace function public.numri_i_termineve_ne_pritje()
returns bigint language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select count(*) from public.appointments a where a.status = 'ne_pritje' and a.starts_at > now());
end;
$$;

create or replace function salon_private.validate_confirmation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'konfirmuar' and old.status = 'ne_pritje' then
    if new.starts_at <= now() then
      raise exception 'Appointment request has expired' using errcode = 'PT409';
    end if;
    if not (salon_private.open_windows(new.category_id, (new.starts_at at time zone 'Europe/Belgrade')::date)
      @> tstzrange(new.starts_at, new.ends_at, '[)'))
    then raise exception 'Appointment is outside available hours' using errcode = 'PT422'; end if;
  end if;
  return new;
end;
$$;

-- 3) RREGULLAT E REZERVIMIT ----------------------------------------------------
create table salon_private.booking_settings (
  id boolean primary key default true check (id),
  max_pending int not null default 5 check (max_pending between 1 and 20),
  advance_days int not null default 14 check (advance_days between 1 and 60) -- aplikacioni i klientes tregon 14 ditë
);
insert into salon_private.booking_settings default values;
alter table salon_private.booking_settings enable row level security;
revoke all on salon_private.booking_settings from public, anon, authenticated;

create function public.rregullat_e_rezervimit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select jsonb_build_object('max_pending', b.max_pending, 'advance_days', b.advance_days)
    from salon_private.booking_settings b);
end;
$$;

create function public.ruaj_rregullat_e_rezervimit(kerkesa_max int, dite_perpara int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  if kerkesa_max is null or kerkesa_max not between 1 and 20 or dite_perpara is null or dite_perpara not between 1 and 60
  then raise exception 'Invalid booking rules' using errcode = '22023'; end if;
  update salon_private.booking_settings set max_pending = kerkesa_max, advance_days = dite_perpara where id;
end;
$$;

-- Vetëm për rezervimet që i bën vetë klientja. Mesazhet janë në shqip, sepse aplikacioni ia tregon klientes siç janë.
-- Dy kërkesa njëkohësisht nuk e kapërcejnë kufirin: appointments_schedule_lock i vë në radhë.
create function salon_private.limit_customer_bookings()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r salon_private.booking_settings%rowtype;
begin
  if new.klienti_id is null then return new; end if;
  select * into strict r from salon_private.booking_settings;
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
create trigger appointments_limit_customer before insert on public.appointments
  for each row execute function salon_private.limit_customer_bookings();

create or replace function public.oraret_e_rezervimit(sherbimi bigint, nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  if dite is null or dite not between 1 and 14 or nga is null or nga < sot or nga > sot + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  return query
    select nga + d.n, t.start_at
    from public.services s
    cross join generate_series(0, dite - 1) d(n)
    cross join lateral unnest(salon_private.free_windows(s.category_id, nga + d.n)) f(span)
    cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min),
      interval '30 minutes') t(start_at)
    where s.id = sherbimi and s.archived_at is null and t.start_at > now()
      and (nga + d.n <= sot + (select b.advance_days from salon_private.booking_settings b)
        or exists (select from salon_private.owners o where o.user_id = auth.uid()))
    order by 1, 2;
end;
$$;

-- 4) KLIENTJA: TELEFONI DHE BURIMI ----------------------------------------------
alter table salon_private.manual_customers
  add column phone text check (phone ~ '^\+?[0-9 ]{6,20}$'),
  add column source text check (source in ('telefon', 'instagram', 'sallon', 'tjeter'));

drop function public.shto_termin_manual(bigint, timestamptz, text, text);
create function public.shto_termin_manual(sherbimi bigint, fillimi timestamptz, emri text, shenime text default null,
  telefoni text default null, burimi text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare termini bigint;
begin
  perform salon_private.require_owner();
  insert into public.appointments(service_id, klienti_id, starts_at, ends_at, status)
  select s.id, null, fillimi, fillimi + make_interval(mins => s.duration_min), 'konfirmuar'
  from public.services s where s.id = sherbimi returning id into termini;
  if termini is null then raise exception 'Unknown service' using errcode = '22023'; end if;
  insert into salon_private.manual_customers(appointment_id, customer_name, notes, phone, source)
  values (termini, nullif(btrim(emri), ''), nullif(btrim(shenime), ''), nullif(btrim(telefoni), ''), burimi);
  return termini;
end;
$$;

create or replace function public.detajet_shtese_te_terminit(termini_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select jsonb_build_object('completed_at', a.completed_at, 'customer_name', m.customer_name, 'notes', m.notes,
    'booked_price', a.booked_price, 'current_price', s.price,
    'phone', coalesce(m.phone, nullif(btrim(p.telefoni), '')), 'source', coalesce(m.source, case when m.appointment_id is null then 'aplikacion' end),
    'can_complete', a.status = 'konfirmuar' and a.completed_at is null and a.ends_at <= now(),
    'can_cancel', a.status = 'konfirmuar' and a.completed_at is null)
    from public.appointments a
    left join salon_private.manual_customers m on m.appointment_id = a.id
    left join public.profiles p on p.id = a.klienti_id
    left join public.services s on s.id = a.service_id
    where a.id = termini_id);
end;
$$;

create or replace view salon_private.customer_visits as
select a.id, a.starts_at, a.ends_at, a.status, a.completed_at, a.booked_price,
  s.name as service_name,
  coalesce(m.customer_name, p.emri) as customer_name,
  coalesce(a.klienti_id::text, 'manual-' || a.id::text) as customer_key,
  coalesce(m.phone, nullif(btrim(p.telefoni), '')) as customer_phone
from public.appointments a join public.services s on s.id = a.service_id
left join public.profiles p on p.id = a.klienti_id
left join salon_private.manual_customers m on m.appointment_id = a.id;

create or replace function public.klientet_e_sallonit(kerkimi text default null, pas bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  if char_length(kerkimi) > 100 then raise exception 'Invalid search' using errcode = '22023'; end if;
  return (select coalesce(jsonb_agg(g order by handle), '[]'::jsonb) from (
    select min(id) as handle, max(customer_name) as name, count(*) as appointments,
      count(*) filter (where completed_at is not null) as visits,
      max(starts_at) filter (where completed_at is not null) as last_visit,
      min(starts_at) filter (where starts_at >= now() and status in ('konfirmuar', 'ne_pritje')) as next_appointment,
      customer_key like 'manual-%' as manual,
      max(customer_phone) as phone,
      mode() within group (order by service_name) filter (where completed_at is not null) as favorite_service
    from salon_private.customer_visits
    group by customer_key
    having (pas is null or min(id) > pas)
      and (nullif(btrim(kerkimi), '') is null or strpos(
        translate(lower(coalesce(max(customer_name), '')), 'ëçËÇ', 'ecec'),
        translate(lower(btrim(kerkimi)), 'ëçËÇ', 'ecec')) > 0)
    order by handle limit 50
  ) g);
end;
$$;

-- 5) HISTORIA E NJË TERMINI ------------------------------------------------------
-- Bashkon regjistrat që ekzistojnë; nuk ruan asgjë dy herë.
create function public.historia_e_terminit(termini bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select coalesce(jsonb_agg(h order by h.at, h.rendi), '[]'::jsonb) from (
    select 1 as rendi, 'krijuar' as kind, a.created_at as at,
      case when a.klienti_id is null then 'salloni' else 'klientja' end as actor,
      null::text as reason, null::timestamptz as old_start, null::timestamptz as new_start
    from public.appointments a where a.id = termini
    union all
    select 2, d.status, d.decided_at, 'salloni', d.reason, null, null
    from salon_private.appointment_decisions d where d.appointment_id = termini
    union all
    select 3, 'zhvendosur', r.changed_at, 'salloni', null, r.old_start, r.new_start
    from salon_private.reschedule_history r where r.appointment_id = termini
    union all
    select 4, 'anuluar', c.cancelled_at, c.actor, c.reason, null, null
    from salon_private.cancellations c where c.appointment_id = termini
    union all
    select 5, 'kryer', a.completed_at, 'salloni', null, null, null
    from public.appointments a where a.id = termini and a.completed_at is not null
  ) h);
end;
$$;

-- 6) LISTA E TERMINEVE: çmimi dhe filtri "të kryera" ---------------------------------
create or replace view salon_private.owner_appointments as
select a.id, a.service_id, s.name as service_name, a.category_id, a.starts_at, a.ends_at, a.status,
  coalesce(m.customer_name, p.emri) as customer_name, a.created_at, a.starts_at as sort_at, a.completed_at,
  a.booked_price
from public.appointments a join public.services s on s.id = a.service_id
left join public.profiles p on p.id = a.klienti_id
left join salon_private.manual_customers m on m.appointment_id = a.id;

-- Kthehen dy kolona më shumë, prandaj funksioni rikrijohet me të njëjtat parametra.
drop function public.kerko_terminet_e_sallonit(bigint, text, text, bigint, timestamptz, timestamptz, text, timestamptz, bigint);
create function public.kerko_terminet_e_sallonit(
  termini_id bigint default null, kerkimi text default null, gjendja text default null, kategoria bigint default null,
  nga timestamptz default null, deri timestamptz default null, renditja text default 'fillimi_asc',
  pas_koha timestamptz default null, pas_id bigint default null
)
returns table (
  id bigint, service_id bigint, service_name text, category_id bigint,
  starts_at timestamptz, ends_at timestamptz, status text,
  customer_name text, created_at timestamptz, sort_at timestamptz,
  completed_at timestamptz, booked_price numeric
)
language plpgsql stable security definer set search_path = '' as $$
declare termi text := nullif(translate(lower(btrim(kerkimi)), 'ëçËÇ', 'ecec'), '');
begin
  perform salon_private.require_owner();
  if renditja is null or renditja not in ('fillimi_asc', 'fillimi_desc', 'krijimi_asc', 'krijimi_desc')
    or (gjendja is not null and gjendja not in ('ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar', 'kryer'))
    or char_length(termi) > 100
    or ((pas_koha is null) <> (pas_id is null))
    or ((nga is null) <> (deri is null))
    or (nga is not null and nga >= deri)
  then raise exception 'Invalid appointment filters' using errcode = '22023'; end if;

  return query
  select v.id, v.service_id, v.service_name, v.category_id, v.starts_at, v.ends_at, v.status,
    v.customer_name, v.created_at, koha.vlera, v.completed_at, v.booked_price
  from salon_private.owner_appointments v
  cross join lateral (
    select case when renditja in ('krijimi_asc', 'krijimi_desc') then v.created_at else v.starts_at end
  ) as koha(vlera)
  where (termini_id is null or v.id = termini_id)
    and case gjendja
      when 'kryer' then v.completed_at is not null
      when 'konfirmuar' then v.status = 'konfirmuar' and v.completed_at is null
      when 'ne_pritje' then v.status = 'ne_pritje' and v.starts_at > now()
      else gjendja is null or v.status = gjendja end
    and (kategoria is null or v.category_id = kategoria)
    and (nga is null or (v.starts_at >= nga and v.starts_at < deri))
    and (termi is null
      or strpos(translate(lower(v.service_name), 'ëçËÇ', 'ecec'), termi) > 0
      or strpos(translate(lower(v.customer_name), 'ëçËÇ', 'ecec'), termi) > 0)
    and (pas_id is null or case when renditja in ('fillimi_asc', 'krijimi_asc')
      then (koha.vlera, v.id) > (pas_koha, pas_id)
      else (koha.vlera, v.id) < (pas_koha, pas_id) end)
  order by
    case when renditja in ('fillimi_asc', 'krijimi_asc') then koha.vlera end asc,
    case when renditja in ('fillimi_asc', 'krijimi_asc') then v.id end asc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then koha.vlera end desc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then v.id end desc
  limit 50;
end;
$$;

create or replace function public.permbledhja_e_sallonit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  sot date := (now() at time zone 'Europe/Belgrade')::date;
  nga timestamptz := sot::timestamp at time zone 'Europe/Belgrade';
  deri timestamptz := (sot + 1)::timestamp at time zone 'Europe/Belgrade';
begin
  perform salon_private.require_owner();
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
    -- Orët që mbeten të lira sot, të mbledhura për kategoritë që kanë shërbime.
    'free_hours', (
      select coalesce(round(sum(extract(epoch from upper(w.span) - lower(w.span))) / 3600, 1), 0)
      from public.categories c
      cross join lateral unnest(salon_private.free_windows(c.id, sot) * tstzmultirange(tstzrange(now(), null))) w(span)
      where exists (select from public.services s where s.category_id = c.id and s.archived_at is null)
    ),
    'next', (select to_jsonb(v) from salon_private.owner_appointments v
      where status = 'konfirmuar' and starts_at >= now() order by starts_at, id limit 1),
    'timeline', (select coalesce(jsonb_agg(v order by starts_at, id), '[]'::jsonb)
      from salon_private.owner_appointments v where starts_at >= nga and starts_at < deri),
    'recent', (select coalesce(jsonb_agg(v order by created_at desc, id desc), '[]'::jsonb)
      from (select * from salon_private.owner_appointments where status = 'ne_pritje' and starts_at > now()
        order by created_at desc, id desc limit 5) v)
  );
end;
$$;

-- 7) ORARI: cilat termine e pengojnë një ndryshim --------------------------------------
create function salon_private.apply_schedule_rule(
  lloji text, kategoria bigint, dita_javes int, data date, hapja time, mbyllja time, rregulli_id bigint
)
returns void language plpgsql security definer set search_path = '' as $$
begin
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
    insert into salon_private.schedule_rules(kind, category_id, weekday, day, opens, closes)
    values (lloji, kategoria, dita_javes, data, hapja, mbyllja);
  end if;
end;
$$;

create view salon_private.schedule_conflicts as
select v.* from salon_private.owner_appointments v
where v.ends_at > now() and v.status in ('ne_pritje', 'konfirmuar')
  and not (salon_private.open_windows(v.category_id, (v.starts_at at time zone 'Europe/Belgrade')::date)
    @> tstzrange(v.starts_at, v.ends_at, '[)'));
revoke all on salon_private.schedule_conflicts from public, anon, authenticated;

create or replace function public.ruaj_rregullin_e_orarit(
  lloji text, kategoria bigint, dita_javes int, data date, hapja time, mbyllja time, rregulli_id bigint default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  perform salon_private.apply_schedule_rule(lloji, kategoria, dita_javes, data, hapja, mbyllja, rregulli_id);
  if exists (select from salon_private.schedule_conflicts)
  then raise exception 'Schedule conflicts with an active appointment' using errcode = 'PT409'; end if;
end;
$$;

-- E provon ndryshimin, i mbledh terminet që mbeten jashtë orarit dhe pastaj e zhbën. Orari nuk ndryshon.
create function public.konfliktet_e_orarit(
  lloji text, kategoria bigint, dita_javes int, data date, hapja time, mbyllja time, rregulli_id bigint default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare lista jsonb;
begin
  perform salon_private.require_owner();
  begin
    perform salon_private.apply_schedule_rule(lloji, kategoria, dita_javes, data, hapja, mbyllja, rregulli_id);
    select coalesce(jsonb_agg(v order by v.starts_at, v.id), '[]'::jsonb) into lista
    from (select * from salon_private.schedule_conflicts order by starts_at, id limit 20) v;
    raise exception 'undo' using errcode = 'BL001';
  exception when sqlstate 'BL001' then null;
  end;
  return lista;
end;
$$;

-- 8) NJOFTIMET ----------------------------------------------------------------------
alter table public.salon_notifications add column note text check (char_length(note) <= 160);
alter table public.salon_notifications drop constraint salon_notifications_kind_check;
alter table public.salon_notifications add constraint salon_notifications_kind_check
  check (kind in ('request', 'confirmed', 'rejected', 'cancelled', 'completed', 'schedule', 'rescheduled', 'removed'));

-- Pronari që e kreu vetë veprimin nuk njoftohet për të; pronarët e tjerë po.
create function salon_private.other_owners()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select o.user_id from salon_private.owners o where o.user_id is distinct from auth.uid();
$$;

create or replace function salon_private.notify_appointment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare event_kind text;
begin
  if tg_op = 'INSERT' then
    if new.status = 'ne_pritje' then event_kind := 'request';
    elsif new.status = 'konfirmuar' then event_kind := 'confirmed';
    else return new;
    end if;
  elsif new.completed_at is distinct from old.completed_at and new.completed_at is not null then event_kind := 'completed';
  elsif new.status is distinct from old.status then
    event_kind := case new.status when 'konfirmuar' then 'confirmed' when 'refuzuar' then 'rejected' when 'anuluar' then 'cancelled' end;
  end if;
  if event_kind is null then return new; end if;
  -- Kërkesa e re i duhet pronarit edhe kur e bën vetë nga ana e klientes.
  insert into public.salon_notifications(recipient, audience, kind, appointment_id)
  select o.user_id, 'owner', event_kind, new.id from salon_private.owners o
  where event_kind = 'request' or o.user_id in (select salon_private.other_owners());
  if new.klienti_id is not null and event_kind <> 'request' then
    insert into public.salon_notifications(recipient, audience, kind, appointment_id)
    values (new.klienti_id, 'customer', event_kind, new.id);
  end if;
  return new;
end;
$$;

create or replace function salon_private.notify_schedule()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.salon_notifications(recipient, audience, kind)
  select o, 'owner', 'schedule' from salon_private.other_owners() o;
  return null;
end;
$$;

create or replace function public.zhvendos_terminin(termini bigint, fillimi_i_pare timestamptz, fillimi_i_ri timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.appointments%rowtype; finish timestamptz;
begin
  perform salon_private.require_owner();
  perform salon_private.lock_schedule();
  select * into a from public.appointments where id = termini for update;
  if not found or a.starts_at is distinct from fillimi_i_pare or a.starts_at <= clock_timestamp()
    or a.status not in ('ne_pritje', 'konfirmuar') or a.completed_at is not null
  then raise exception 'Appointment cannot be rescheduled' using errcode = 'PT409'; end if;
  if fillimi_i_ri is null or not isfinite(fillimi_i_ri) or fillimi_i_ri = a.starts_at
  then raise exception 'Invalid new appointment time' using errcode = '22023'; end if;
  finish := fillimi_i_ri + (a.ends_at - a.starts_at);
  update public.appointments set starts_at = fillimi_i_ri, ends_at = finish where id = a.id;
  insert into salon_private.reschedule_history(appointment_id, old_start, old_end, new_start, new_end)
  values (a.id, a.starts_at, a.ends_at, fillimi_i_ri, finish);
  insert into public.salon_notifications(recipient, audience, kind, appointment_id)
  select o, 'owner', 'rescheduled', a.id from salon_private.other_owners() o;
  if a.klienti_id is not null then
    insert into public.salon_notifications(recipient, audience, kind, appointment_id)
    values (a.klienti_id, 'customer', 'rescheduled', a.id);
  end if;
end;
$$;

-- Kur klientja fshin llogarinë, terminet e saj fshihen. Salloni duhet ta dijë që ora u lirua (pa emrin e saj).
create function salon_private.notify_removed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.klienti_id is not null and old.status in ('ne_pritje', 'konfirmuar') and old.starts_at > now() then
    insert into public.salon_notifications(recipient, audience, kind, note)
    select o.user_id, 'owner', 'removed',
      (select left(s.name, 100) from public.services s where s.id = old.service_id)
        || ' · ' || to_char(old.starts_at at time zone 'Europe/Belgrade', 'DD.MM.YYYY HH24:MI')
    from salon_private.owners o where o.user_id <> old.klienti_id;
  end if;
  return old;
end;
$$;
create trigger appointments_notify_removed after delete on public.appointments
  for each row execute function salon_private.notify_removed();

-- 9) RENDITJA E SHËRBIMEVE --------------------------------------------------------------
create function public.rendit_sherbimin(sherbimi bigint, drejtimi text)
returns void language plpgsql security definer set search_path = '' as $$
declare k bigint; vendi bigint; tjetri bigint;
begin
  perform salon_private.require_owner();
  if drejtimi is null or drejtimi not in ('lart', 'poshte') then raise exception 'Invalid direction' using errcode = '22023'; end if;
  perform salon_private.lock_schedule();
  select category_id into k from public.services where id = sherbimi and archived_at is null;
  if not found then raise exception 'Service not found' using errcode = 'PT409'; end if;
  update public.services s set sort_order = r.nr
  from (select id, row_number() over (order by sort_order, id) as nr from public.services
    where category_id = k and archived_at is null) r
  where s.id = r.id and s.sort_order is distinct from r.nr;
  select sort_order into vendi from public.services where id = sherbimi;
  tjetri := case drejtimi when 'lart' then vendi - 1 else vendi + 1 end;
  update public.services set sort_order = vendi where category_id = k and archived_at is null and sort_order = tjetri;
  if found then update public.services set sort_order = tjetri where id = sherbimi; end if;
end;
$$;

-- 10) STATISTIKAT: dita e javës dhe vlera e termineve të kryera ------------------------------
create or replace function public.statistikat_e_sallonit(nga date, deri date, grupimi text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  if nga is null or deri is null or deri <= nga or deri - nga > 366 or grupimi is null
    or grupimi not in ('day', 'week', 'month') then raise exception 'Invalid analytics period' using errcode = '22023'; end if;
  return (with r as materialized (
    select a.*, (a.starts_at at time zone 'Europe/Belgrade') as lokale
    from public.appointments a where starts_at >= (nga::timestamp at time zone 'Europe/Belgrade')
      and starts_at < (deri::timestamp at time zone 'Europe/Belgrade')
  ), totals as (
    select count(*) as total, count(*) filter (where status = 'konfirmuar' and completed_at is null) as confirmed,
      count(*) filter (where completed_at is not null) as completed, count(*) filter (where status = 'refuzuar') as rejected,
      count(*) filter (where status = 'anuluar') as cancelled, count(*) filter (where status = 'ne_pritje') as pending,
      count(booked_price) filter (where status = 'konfirmuar') as priced_count,
      sum(booked_price) filter (where status = 'konfirmuar') as booked_value,
      count(*) filter (where status = 'konfirmuar' and booked_price is null) as missing_prices,
      sum(booked_price) filter (where completed_at is not null) as completed_value,
      count(*) filter (where completed_at is not null and booked_price is null) as completed_missing
    from r
  )
  select to_jsonb(totals) || jsonb_build_object(
    'trends', (select coalesce(jsonb_agg(z order by period), '[]'::jsonb) from
      (select date_trunc(grupimi, lokale)::date as period, count(*) as count from r group by 1) z),
    'services', (select coalesce(jsonb_agg(z order by count desc, name), '[]'::jsonb) from
      (select s.name, count(*) as count from r join public.services s on s.id = r.service_id
        where r.status = 'konfirmuar' group by s.id, s.name order by count desc, s.name limit 5) z),
    'categories', (select coalesce(jsonb_agg(z order by count desc, name), '[]'::jsonb) from
      (select c.name, count(*) as count from r join public.categories c on c.id = r.category_id
        where r.status = 'konfirmuar' group by c.id, c.name order by count desc, c.name limit 5) z),
    'hours', (select coalesce(jsonb_agg(z order by count desc, hour), '[]'::jsonb) from
      (select extract(hour from lokale) as hour, count(*) as count from r group by 1 order by count desc, hour limit 5) z),
    'weekdays', (select coalesce(jsonb_agg(z order by weekday), '[]'::jsonb) from
      (select extract(isodow from lokale)::int as weekday, count(*) as count from r
        where status in ('konfirmuar', 'ne_pritje') group by 1) z),
    'returning', (select count(*) from (select klienti_id from r where klienti_id is not null
      and completed_at is not null group by klienti_id having count(*) >= 2) z)
  ) from totals);
end;
$$;

-- LEJET ------------------------------------------------------------------------------------
-- "authenticated" mund t'i thërrasë, por secili funksion e refuzon atë që nuk është pronar (require_owner).
do $$
declare f text;
begin
  foreach f in array array[
    'anulo_nga_salloni(bigint,text)', 'mbyll_kerkesat_e_skaduara()', 'rregullat_e_rezervimit()',
    'ruaj_rregullat_e_rezervimit(int,int)', 'shto_termin_manual(bigint,timestamptz,text,text,text,text)',
    'historia_e_terminit(bigint)', 'konfliktet_e_orarit(text,bigint,int,date,time,time,bigint)', 'rendit_sherbimin(bigint,text)',
    'kerko_terminet_e_sallonit(bigint,text,text,bigint,timestamptz,timestamptz,text,timestamptz,bigint)'
  ] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end;
$$;

commit;
notify pgrst, 'reload schema';
