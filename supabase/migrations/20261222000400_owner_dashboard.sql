begin;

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

commit;
