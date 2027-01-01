-- Shënimi për sallonin dhe ndryshimi i orës nga klientja (sugjerime të testueses së parë, 1 janar 2027).
--   1) Kur rezervon, klientja mund t'i shkruajë sallonit një shënim. E sheh vetëm ajo dhe salloni.
--   2) Klientja e ndryshon vetë ditën ose orën. Termini kthehet "në pritje", sepse salloni duhet ta pranojë orën e re.
--      Për terminin e konfirmuar vlen i njëjti kufi orësh si te anulimi.
-- Tabela e re nuk hapet drejtpërdrejt për askënd; lexohet dhe shkruhet vetëm me funksionet më poshtë.
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet një herë, pas 20261231001500.
begin;

-- 1) SHËNIMI ------------------------------------------------------------------------------
create table salon_private.booking_notes (
  appointment_id bigint primary key references public.appointments(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 300)
);
alter table salon_private.booking_notes enable row level security;
revoke all on salon_private.booking_notes from public, anon, authenticated;

-- Funksioni pa shënim (001400) mbetet; ky e thërret atë dhe e ruan shënimin te çdo shërbim i vizitës.
create function public.rezervo_viziten(sherbimet bigint[], fillimi timestamptz, shenimi text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare vizita uuid; teksti text := nullif(btrim(shenimi), '');
begin
  if char_length(teksti) > 300 then raise exception 'Invalid note' using errcode = '22023'; end if;
  vizita := public.rezervo_viziten(sherbimet, fillimi);
  if teksti is not null then
    insert into salon_private.booking_notes select a.id, teksti from public.appointments a where a.visit_id = vizita;
  end if;
  return vizita;
end;
$$;

create function public.shenimet_e_mia()
returns table (appointment_id bigint, note text)
language sql stable security definer set search_path = '' as $$
  select b.appointment_id, b.note from salon_private.booking_notes b
  join public.appointments a on a.id = b.appointment_id where a.klienti_id = auth.uid();
$$;

create function public.shenimi_i_klientes(termini bigint)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select b.note from salon_private.booking_notes b where b.appointment_id = termini);
end;
$$;

-- 2) NDRYSHIMI I ORËS ---------------------------------------------------------------------
-- Zhvendosjet e deritanishme i ka bërë vetëm salloni. confirmed_at ruan kur ishte pranuar ora e vjetër.
alter table salon_private.reschedule_history
  add column actor text not null default 'salloni' check (actor in ('salloni', 'klientja')),
  add column confirmed_at timestamptz;

-- Pse një termin i imi nuk ndryshohet dot, ose null kur ndryshohet.
create function salon_private.change_blocked(a public.appointments)
returns text language plpgsql stable set search_path = '' as $$
declare ore int;
begin
  select b.cancel_hours into strict ore from salon_private.booking_settings b;
  if a.status = 'konfirmuar' and a.starts_at < now() + make_interval(hours => ore) then
    return format('Termini i konfirmuar ndryshohet deri në %s orë para. Të lutem telefono sallonin.', ore);
  end if;
  -- Mbrojtje nga njoftimet pa fund te salloni.
  if (select count(*) from salon_private.reschedule_history r where r.appointment_id = a.id and r.actor = 'klientja') >= 5 then
    return 'Ky termin është ndryshuar shumë herë. Të lutem telefono sallonin.';
  end if;
  return null;
end;
$$;

-- Orët ku mund të kalojë termini im: koha që zë ai vetë numërohet e lirë.
create function public.oraret_per_ndryshim(termini bigint, nga date, dite int default 14)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare a public.appointments%rowtype; r salon_private.booking_settings%rowtype; z interval; pse text;
  sot date := (now() at time zone 'Europe/Belgrade')::date;
begin
  if dite is null or dite not between 1 and 14 or nga is null or nga < sot or nga > sot + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  select * into a from public.appointments x where x.id = termini and x.klienti_id = auth.uid();
  if not found or a.status not in ('ne_pritje', 'konfirmuar') or a.starts_at <= now()
  then raise exception 'Ky termin nuk ndryshohet më.' using errcode = 'PT409'; end if;
  pse := salon_private.change_blocked(a);
  if pse is not null then raise exception '%', pse using errcode = 'PT429'; end if;
  select * into strict r from salon_private.booking_settings;
  z := a.ends_at - a.starts_at;
  return query
    select nga + g.n, t.at_time from generate_series(0, dite - 1) g(n)
    cross join lateral unnest(salon_private.open_windows(a.category_id, nga + g.n)) w(span)
    cross join lateral generate_series(lower(w.span), upper(w.span) - z, interval '30 minutes') t(at_time)
    where nga + g.n <= sot + r.advance_days and t.at_time <> a.starts_at
      and t.at_time > now() and t.at_time >= now() + make_interval(hours => r.min_notice_hours)
      and not salon_private.staff_is_busy(a.category_id, t.at_time, t.at_time + z, a.id)
    order by 1, 2;
end;
$$;

create function public.ndrysho_terminin_tim(termini bigint, fillimi_i_pare timestamptz, fillimi_i_ri timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.appointments%rowtype; r salon_private.booking_settings%rowtype; pse text; vendosur timestamptz;
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform salon_private.lock_schedule();
  select * into a from public.appointments x where x.id = termini and x.klienti_id = auth.uid() for update;
  if not found or a.starts_at is distinct from fillimi_i_pare or a.starts_at <= clock_timestamp()
    or a.status not in ('ne_pritje', 'konfirmuar')
  then raise exception 'Ky termin nuk ndryshohet më.' using errcode = 'PT409'; end if;
  if fillimi_i_ri is null or not isfinite(fillimi_i_ri) or fillimi_i_ri = a.starts_at
  then raise exception 'Invalid new appointment time' using errcode = '22023'; end if;
  pse := salon_private.change_blocked(a);
  if pse is not null then raise exception '%', pse using errcode = 'PT429'; end if;
  select * into strict r from salon_private.booking_settings;
  if fillimi_i_ri < now() + make_interval(hours => r.min_notice_hours) then
    raise exception 'Ora e re duhet të jetë së paku % orë nga tani.', r.min_notice_hours using errcode = 'PT429';
  end if;
  if (fillimi_i_ri at time zone 'Europe/Belgrade')::date > (now() at time zone 'Europe/Belgrade')::date + r.advance_days then
    raise exception 'Salloni pranon rezervime deri në % ditë përpara.', r.advance_days using errcode = 'PT429';
  end if;

  -- Ora e re pret vendim të ri: i vjetri hiqet që salloni të mund të vendosë përsëri, dhe koha e tij ruhet te historia.
  delete from salon_private.appointment_decisions d where d.appointment_id = a.id returning d.decided_at into vendosur;
  update public.appointments x set starts_at = fillimi_i_ri, ends_at = fillimi_i_ri + (a.ends_at - a.starts_at), status = 'ne_pritje'
  where x.id = a.id;
  insert into salon_private.reschedule_history(appointment_id, old_start, old_end, new_start, new_end, actor, confirmed_at)
  values (a.id, a.starts_at, a.ends_at, fillimi_i_ri, fillimi_i_ri + (a.ends_at - a.starts_at), 'klientja', vendosur);
  insert into public.salon_notifications(recipient, audience, kind, appointment_id, note)
  select o.user_id, 'owner', 'rescheduled', a.id,
    to_char(a.starts_at at time zone 'Europe/Belgrade', 'DD.MM HH24:MI') || ' → ' || to_char(fillimi_i_ri at time zone 'Europe/Belgrade', 'DD.MM HH24:MI')
  from salon_private.owners o;
end;
$$;

-- Historia: kush e zhvendosi, dhe pranimi i orës së vjetër.
create or replace function public.historia_e_terminit(termini bigint)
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
    select 2, 'konfirmuar', r.confirmed_at, 'salloni', null, null, null
    from salon_private.reschedule_history r where r.appointment_id = termini and r.confirmed_at is not null
    union all
    select 3, 'zhvendosur', r.changed_at, r.actor, null, r.old_start, r.new_start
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

revoke all on function salon_private.change_blocked(public.appointments) from public, anon, authenticated;
revoke all on function public.rezervo_viziten(bigint[],timestamptz,text), public.shenimet_e_mia(), public.shenimi_i_klientes(bigint),
  public.oraret_per_ndryshim(bigint,date,int), public.ndrysho_terminin_tim(bigint,timestamptz,timestamptz)
  from public, anon, authenticated;
grant execute on function public.rezervo_viziten(bigint[],timestamptz,text), public.shenimet_e_mia(), public.shenimi_i_klientes(bigint),
  public.oraret_per_ndryshim(bigint,date,int), public.ndrysho_terminin_tim(bigint,timestamptz,timestamptz)
  to authenticated;

commit;
notify pgrst, 'reload schema';
