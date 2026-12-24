begin;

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
commit;
