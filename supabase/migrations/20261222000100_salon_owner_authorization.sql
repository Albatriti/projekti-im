-- Apply after the existing appointment and category SQL. Review hosted drift first.
begin;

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

commit;
