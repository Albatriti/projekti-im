begin;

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
