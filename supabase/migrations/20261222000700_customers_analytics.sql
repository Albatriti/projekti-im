begin;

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
commit;
