-- Keep the Phase 2 read RPC for existing owner clients.
begin;

create function public.kerko_terminet_e_sallonit(
  termini_id bigint default null,
  kerkimi text default null,
  gjendja text default null,
  kategoria bigint default null,
  nga timestamptz default null,
  deri timestamptz default null,
  renditja text default 'fillimi_asc',
  pas_koha timestamptz default null,
  pas_id bigint default null
)
returns table (
  id bigint, service_id bigint, service_name text, category_id bigint,
  starts_at timestamptz, ends_at timestamptz, status text,
  customer_name text, created_at timestamptz, sort_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  termi text := nullif(translate(lower(btrim(kerkimi)), 'ëçËÇ', 'ecec'), '');
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  if renditja is null or renditja not in ('fillimi_asc', 'fillimi_desc', 'krijimi_asc', 'krijimi_desc')
    or (gjendja is not null and gjendja not in ('ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar'))
    or char_length(termi) > 100
    or ((pas_koha is null) <> (pas_id is null))
    or ((nga is null) <> (deri is null))
    or (nga is not null and nga >= deri)
  then
    raise exception 'Invalid appointment filters' using errcode = '22023';
  end if;

  return query
  select a.id, a.service_id, s.name, a.category_id, a.starts_at, a.ends_at, a.status,
    p.emri, a.created_at, koha.vlera
  from public.appointments as a
  join public.services as s on s.id = a.service_id
  left join public.profiles as p on p.id = a.klienti_id
  cross join lateral (
    select case when renditja in ('krijimi_asc', 'krijimi_desc') then a.created_at else a.starts_at end
  ) as koha(vlera)
  where (termini_id is null or a.id = termini_id)
    and (gjendja is null or a.status = gjendja)
    and (kategoria is null or a.category_id = kategoria)
    and (nga is null or (a.starts_at >= nga and a.starts_at < deri))
    and (termi is null
      or strpos(translate(lower(s.name), 'ëçËÇ', 'ecec'), termi) > 0
      or strpos(translate(lower(p.emri), 'ëçËÇ', 'ecec'), termi) > 0)
    and (pas_id is null or case when renditja in ('fillimi_asc', 'krijimi_asc')
      then (koha.vlera, a.id) > (pas_koha, pas_id)
      else (koha.vlera, a.id) < (pas_koha, pas_id)
    end)
  order by
    case when renditja in ('fillimi_asc', 'krijimi_asc') then koha.vlera end asc,
    case when renditja in ('fillimi_asc', 'krijimi_asc') then a.id end asc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then koha.vlera end desc,
    case when renditja in ('fillimi_desc', 'krijimi_desc') then a.id end desc
  limit 50;
end;
$$;

create function public.numri_i_termineve_ne_pritje()
returns bigint
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if public.identiteti_i_pronarit() is null then
    raise exception 'Salon owner access required' using errcode = '42501';
  end if;
  return (select count(*) from public.appointments as a where a.status = 'ne_pritje');
end;
$$;

revoke all on function public.kerko_terminet_e_sallonit(bigint, text, text, bigint, timestamptz, timestamptz, text, timestamptz, bigint)
  from public, anon, authenticated;
revoke all on function public.numri_i_termineve_ne_pritje() from public, anon, authenticated;
grant execute on function public.kerko_terminet_e_sallonit(bigint, text, text, bigint, timestamptz, timestamptz, text, timestamptz, bigint)
  to authenticated;
grant execute on function public.numri_i_termineve_ne_pritje() to authenticated;

commit;
