-- Njoftimi kur lirohet një orë për klientet në listën e pritjes (sugjerim i testueses së parë, 2 janar 2027).
--   * Kur një ditë ishte plot dhe lirohet (anulim, refuzim, ndryshim ore, fshirje ose ndryshim i orarit),
--     çdo klientë që e pret merr një njoftim në aplikacion. Ora nuk ruhet: e merr ajo që rezervon e para.
--   * Njoftohet vetëm kalimi nga "plot" në "ka vend", jo çdo ndryshim.
--   * Kur klientja e rezervon vetë atë shërbim për atë ditë, pritja mbyllet.
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet një herë, pas 20270101001600.
begin;

-- Ora e fundit e lirë në kontrollin e fundit; bosh kur dita ishte plot.
alter table salon_private.waitlist add column last_slot timestamptz;

alter table public.salon_notifications drop constraint salon_notifications_kind_check;
alter table public.salon_notifications add constraint salon_notifications_kind_check
  check (kind in ('request', 'confirmed', 'rejected', 'cancelled', 'completed', 'schedule', 'rescheduled', 'removed', 'slot_free'));

-- Orët sipas rregullave të klientes, edhe kur ndryshimin e bën pronarja (oraret_e_rezervimit asaj i tregon më shumë orë).
create function salon_private.waitlist_slots(sherbimi bigint, data date, out e_para timestamptz, out e_fundit timestamptz)
language sql stable set search_path = '' as $$
  select min(t.at_time), max(t.at_time)
  from public.services s cross join salon_private.booking_settings b
  cross join lateral unnest(salon_private.free_windows(s.category_id, data)) f(span)
  cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min), interval '30 minutes') t(at_time)
  where s.id = sherbimi and s.archived_at is null and t.at_time > now()
    and t.at_time >= now() + make_interval(hours => b.min_notice_hours)
    and data <= (now() at time zone 'Europe/Belgrade')::date + b.advance_days;
$$;

create function salon_private.notify_waitlist()
returns trigger language plpgsql security definer set search_path = '' as $$
declare w record; s record; njoftim_min interval; sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  if tg_table_name = 'appointments' and tg_op = 'INSERT' then
    update salon_private.waitlist x set closed_at = now()
    where x.closed_at is null and x.recipient = new.klienti_id and x.service_id = new.service_id
      and x.day = (new.starts_at at time zone 'Europe/Belgrade')::date;
  end if;
  select make_interval(hours => b.min_notice_hours) into strict njoftim_min from salon_private.booking_settings b;
  for w in select * from salon_private.waitlist x where x.closed_at is null and x.day >= sot order by x.id loop
    select * into s from salon_private.waitlist_slots(w.service_id, w.day);
    -- Dita quhej e lirë vetëm nëse ora e fundit e parë atëherë mund të rezervohej ende.
    if s.e_para is not null and (w.last_slot is null or w.last_slot < now() + njoftim_min) then
      insert into public.salon_notifications(recipient, audience, kind, note)
      select w.recipient, 'customer', 'slot_free', left(v.name, 100) || ' · '
        || to_char(s.e_para at time zone 'Europe/Belgrade', 'DD.MM') || ', nga ora ' || to_char(s.e_para at time zone 'Europe/Belgrade', 'HH24:MI')
      from public.services v where v.id = w.service_id;
    end if;
    if s.e_fundit is distinct from w.last_slot then
      update salon_private.waitlist x set last_slot = s.e_fundit where x.id = w.id;
    end if;
  end loop;
  return null;
exception when others then
  -- Njoftimi nuk është i domosdoshëm: një gabim këtu nuk e prish rezervimin ose anulimin.
  raise warning 'notify_waitlist: % %', sqlstate, sqlerrm;
  return null;
end;
$$;

-- Në fund të transaksionit, që të shihet vetëm gjendja përfundimtare (orari p.sh. ndryshon me disa hapa).
create constraint trigger appointments_notify_waitlist after insert or update of status, starts_at or delete
  on public.appointments deferrable initially deferred for each row execute function salon_private.notify_waitlist();
create constraint trigger schedule_notify_waitlist after insert or update or delete
  on salon_private.schedule_rules deferrable initially deferred for each row execute function salon_private.notify_waitlist();
create constraint trigger settings_notify_waitlist after update
  on salon_private.booking_settings deferrable initially deferred for each row execute function salon_private.notify_waitlist();

-- Si më parë; vetëm last_slot fillon nga e para kur dita shtohet përsëri.
create or replace function public.ruaj_pritjen(sherbimi bigint, data date)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  perform salon_private.lock_schedule();
  if not exists (select from public.services s where s.id = sherbimi and s.archived_at is null)
  then raise exception 'Service unavailable' using errcode = 'PT422'; end if;
  if exists (select from public.oraret_e_rezervimit(sherbimi, data, 1))
  then raise exception 'Slots already available' using errcode = 'PT409'; end if;
  insert into salon_private.waitlist(recipient, service_id, day) values (uid, sherbimi, data)
  on conflict (recipient, service_id, day) do update set closed_at = null, last_slot = null;
end;
$$;

-- Si më parë, me service_id në fund, që lista ta hapë rezervimin direkt.
drop function public.lista_e_pritjes(boolean, bigint);
create function public.lista_e_pritjes(pronari boolean default false, pas bigint default null)
returns table (id bigint, service_name text, day date, customer_name text, first_slot timestamptz, service_id bigint)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  if uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  if pronari then perform salon_private.require_owner(); end if;
  return query select w.id, s.name, w.day, p.emri,
    (select min(x.starts_at) from public.oraret_e_rezervimit(w.service_id, w.day, 1) x), w.service_id
  from salon_private.waitlist w join public.services s on s.id = w.service_id
  left join public.profiles p on p.id = w.recipient
  where (pronari or w.recipient = uid) and w.closed_at is null
    and w.day between sot and sot + 60 and (pas is null or w.id > pas)
  order by w.id limit 50;
end;
$$;

revoke all on function salon_private.waitlist_slots(bigint, date), salon_private.notify_waitlist() from public, anon, authenticated;
revoke all on function public.lista_e_pritjes(boolean, bigint) from public, anon, authenticated;
grant execute on function public.lista_e_pritjes(boolean, bigint) to authenticated;

commit;
notify pgrst, 'reload schema';
