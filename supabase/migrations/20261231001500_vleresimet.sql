-- Vlerësimet (sugjerim i testueses së parë, 31 dhjetor 2026).
-- Vlerëson vetëm klientja që e ka kryer terminin: salloni e ka shënuar "U krye". Një vlerësim për termin.
-- Të tjerët shohin yjet, komentin, shërbimin dhe vetëm emrin e parë. Salloni mund ta fshehë tekstin e një
-- komenti (p.sh. ofendues), por jo yjet: mesatarja mbetet e vërtetë.
-- Tabela nuk hapet drejtpërdrejt për askënd; lexohet dhe shkruhet vetëm me funksionet më poshtë.
-- Shkruar me ndihmën e asistentit AI (Claude). Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet një herë, pas 20261231001400.
begin;

create table salon_private.reviews (
  id bigint generated always as identity primary key,
  -- Kur fshihet llogaria, fshihen terminet dhe bashkë me to vlerësimet.
  appointment_id bigint not null unique references public.appointments(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table salon_private.reviews enable row level security;
revoke all on salon_private.reviews from public, anon, authenticated;

create function public.vlereso_terminin(termini bigint, yje int, komenti text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare teksti text := nullif(btrim(komenti), '');
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if yje is null or yje not between 1 and 5 or char_length(teksti) > 500
  then raise exception 'Invalid review' using errcode = '22023'; end if;
  if exists (select from salon_private.owners o where o.user_id = auth.uid()) or not exists (
    select from public.appointments a where a.id = termini and a.klienti_id = auth.uid() and a.completed_at is not null)
  then raise exception 'Vlerësohet vetëm një termin i yti që është kryer.' using errcode = 'PT409'; end if;
  insert into salon_private.reviews(appointment_id, stars, comment) values (termini, yje, teksti)
  on conflict (appointment_id) do update set stars = excluded.stars, comment = excluded.comment, updated_at = now();
end;
$$;

create function public.hiq_vleresimin(termini bigint)
returns void language sql security definer set search_path = '' as $$
  delete from salon_private.reviews r using public.appointments a
  where r.appointment_id = termini and a.id = r.appointment_id and a.klienti_id = auth.uid();
$$;

create function public.vleresimet_e_mia()
returns table (appointment_id bigint, stars int, comment text)
language sql stable security definer set search_path = '' as $$
  select r.appointment_id, r.stars, r.comment from salon_private.reviews r
  join public.appointments a on a.id = r.appointment_id where a.klienti_id = auth.uid();
$$;

-- Publike, edhe pa llogari. Nuk jep numrin e terminit, mbiemrin ose orën e vizitës.
create function public.vleresimet_publike(sherbimi bigint default null, para bigint default null, sa int default 20)
returns jsonb language sql stable security definer set search_path = '' as $$
  with te as (select r.id, r.stars, case when r.hidden then null else r.comment end as comment, s.name as service_name,
      (r.created_at at time zone 'Europe/Belgrade')::date as day,
      nullif(split_part(btrim(p.emri), ' ', 1), '') as customer_name
    from salon_private.reviews r join public.appointments a on a.id = r.appointment_id
    join public.services s on s.id = a.service_id left join public.profiles p on p.id = a.klienti_id
    where sherbimi is null or a.service_id = sherbimi)
  select jsonb_build_object(
    'count', (select count(*) from te),
    'average', (select round(avg(stars), 1) from te),
    'list', (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') from (
      select * from te where para is null or id < para order by id desc limit least(greatest(coalesce(sa, 20), 1), 50)) x));
$$;

create function public.vleresimet_e_sallonit(para bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') from (
    select r.id, r.appointment_id, r.stars, r.comment, r.hidden, s.name as service_name,
      (r.created_at at time zone 'Europe/Belgrade')::date as day, p.emri as customer_name
    from salon_private.reviews r join public.appointments a on a.id = r.appointment_id
    join public.services s on s.id = a.service_id left join public.profiles p on p.id = a.klienti_id
    where para is null or r.id < para order by r.id desc limit 50) x);
end;
$$;

create function public.fshih_komentin(vleresimi bigint, fshihet boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform salon_private.require_owner();
  update salon_private.reviews set hidden = coalesce(fshihet, false) where id = vleresimi;
  if not found then raise exception 'Review not found' using errcode = 'PT409'; end if;
end;
$$;

revoke all on function public.vlereso_terminin(bigint,int,text), public.hiq_vleresimin(bigint), public.vleresimet_e_mia(),
  public.vleresimet_publike(bigint,bigint,int), public.vleresimet_e_sallonit(bigint), public.fshih_komentin(bigint,boolean)
  from public, anon, authenticated;
grant execute on function public.vleresimet_publike(bigint,bigint,int) to anon, authenticated;
grant execute on function public.vlereso_terminin(bigint,int,text), public.hiq_vleresimin(bigint), public.vleresimet_e_mia(),
  public.vleresimet_e_sallonit(bigint), public.fshih_komentin(bigint,boolean) to authenticated;

commit;
notify pgrst, 'reload schema';
