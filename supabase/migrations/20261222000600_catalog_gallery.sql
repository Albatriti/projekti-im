begin;

alter table public.services add column description text check (char_length(description) <= 500),
 add column archived_at timestamptz;
alter table public.appointments add column booked_price numeric(8,2) check (booked_price >= 0);

create function salon_private.snapshot_service()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select s.price into new.booked_price from public.services s where s.id=new.service_id and s.archived_at is null;
  if not found then raise exception 'Service unavailable' using errcode='PT422'; end if;
  return new;
end;
$$;
create trigger appointments_snapshot_service before insert on public.appointments
 for each row execute function salon_private.snapshot_service();

create function public.katalogu_aktiv(sherbimi bigint default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('categories',jsonb_build_object('name',c.name))
 order by s.category_id,s.sort_order,s.id),'[]'::jsonb)
 from public.services s join public.categories c on c.id=s.category_id
 where s.archived_at is null and (sherbimi is null or s.id=sherbimi)
$$;

create function public.katalogu_i_pronarit()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 return (select coalesce(jsonb_agg(s order by s.category_id,s.sort_order,s.id),'[]'::jsonb) from public.services s);
end;
$$;

create function public.ruaj_sherbimin(kategoria bigint, emri text, pershkrimi text,
 cmimi numeric, minutat int, arkivuar boolean, sherbimi bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare rezultati bigint;
begin
 perform salon_private.require_owner();
 perform salon_private.lock_schedule();
 if kategoria is null or emri is null or char_length(btrim(emri)) not between 2 and 80
 or char_length(pershkrimi)>500 or cmimi is null or cmimi not between 0 and 999999.99
 or cmimi<>round(cmimi,2) or minutat is null or minutat not between 5 and 480 or arkivuar is null
 then raise exception 'Invalid service fields' using errcode='22023'; end if;
 if sherbimi is null then
  insert into public.services(category_id,name,description,price,duration_min,archived_at)
  values(kategoria,btrim(emri),nullif(btrim(pershkrimi),''),cmimi,minutat,case when arkivuar then now() end)
  returning id into rezultati;
 else
  update public.services set category_id=kategoria,name=btrim(emri),description=nullif(btrim(pershkrimi),''),
   price=cmimi,duration_min=minutat,archived_at=case when arkivuar then coalesce(archived_at,now()) end
  where id=sherbimi returning id into rezultati;
  if not found then raise exception 'Service not found' using errcode='PT409'; end if;
 end if;
 return rezultati;
end;
$$;

create function public.ruaj_kategorine(emri text,kategoria bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare rezultati bigint;
begin
 perform salon_private.require_owner();
 if emri is null or char_length(btrim(emri)) not between 2 and 60
 then raise exception 'Invalid category name' using errcode='22023'; end if;
 if kategoria is null then insert into public.categories(name) values(btrim(emri)) returning id into rezultati;
 else
  update public.categories set name=btrim(emri) where id=kategoria returning id into rezultati;
  if not found then raise exception 'Category not found' using errcode='PT409'; end if;
 end if;
 return rezultati;
end;
$$;

create table public.salon_information (
 id boolean primary key check(id),
 name text not null check(char_length(name) between 2 and 80),
 description text not null default '' check(char_length(description)<=600),
 address text not null default '' check(char_length(address)<=160)
);
alter table public.salon_information enable row level security;
revoke all on public.salon_information from public,anon,authenticated;
grant select on public.salon_information to anon,authenticated;
create policy salon_information_read on public.salon_information for select to anon,authenticated using(true);

create function public.ruaj_informacionin(emri text,pershkrimi text,adresa text)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform salon_private.require_owner();
 insert into public.salon_information values(true,btrim(emri),coalesce(btrim(pershkrimi),''),coalesce(btrim(adresa),''))
 on conflict (id) do update set name=excluded.name,description=excluded.description,address=excluded.address;
end;
$$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('salon-gallery','salon-gallery',false,5242880,array['image/jpeg','image/png','image/webp']);

create table public.salon_gallery (
 path text primary key check(path ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$'),
 position bigint not null,
 created_at timestamptz not null default now()
);
alter table public.salon_gallery enable row level security;
revoke all on public.salon_gallery from public,anon,authenticated;
grant select on public.salon_gallery to anon,authenticated;
create policy salon_gallery_read on public.salon_gallery for select to anon,authenticated using(true);

create policy salon_gallery_published_objects on storage.objects for select to anon,authenticated
 using(bucket_id='salon-gallery' and exists(select from public.salon_gallery g where g.path=name));
create policy salon_gallery_owner_objects on storage.objects for select to authenticated
 using(bucket_id='salon-gallery' and (select public.identiteti_i_pronarit()) is not null);
create policy salon_gallery_upload on storage.objects for insert to authenticated
 with check(bucket_id='salon-gallery' and name ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$' and (select public.identiteti_i_pronarit()) is not null);
create policy salon_gallery_delete on storage.objects for delete to authenticated
 using(bucket_id='salon-gallery' and (select public.identiteti_i_pronarit()) is not null
 and not exists(select from public.salon_gallery g where g.path=name));

create function public.menaxho_foton(skedari text,veprimi text)
returns void language plpgsql security definer set search_path = '' as $$
declare pos bigint; other public.salon_gallery%rowtype;
begin
 perform salon_private.require_owner();
 perform salon_private.lock_schedule();
 if veprimi='add' then
  if not exists(select from storage.objects where bucket_id='salon-gallery' and name=skedari)
  then raise exception 'Storage object missing' using errcode='PT409'; end if;
  if (select count(*) from public.salon_gallery)>=30
  then raise exception 'Gallery is full' using errcode='PT409'; end if;
  insert into public.salon_gallery(path,position)
   select skedari,coalesce(max(position),0)+1 from public.salon_gallery on conflict(path) do nothing;
 elsif veprimi='remove' then delete from public.salon_gallery where path=skedari;
 elsif veprimi in ('up','down') then
  select position into pos from public.salon_gallery where path=skedari;
  select * into other from public.salon_gallery where
   (veprimi='up' and position<pos) or (veprimi='down' and position>pos)
   order by abs(position-pos) limit 1;
  if found then
   update public.salon_gallery set position=other.position where path=skedari;
   update public.salon_gallery set position=pos where path=other.path;
  end if;
 else raise exception 'Invalid gallery action' using errcode='22023'; end if;
end;
$$;

revoke all on function public.katalogu_aktiv(bigint),public.katalogu_i_pronarit(),
 public.ruaj_sherbimin(bigint,text,text,numeric,int,boolean,bigint),public.ruaj_kategorine(text,bigint),
 public.ruaj_informacionin(text,text,text),public.menaxho_foton(text,text) from public,anon,authenticated;
grant execute on function public.katalogu_aktiv(bigint) to anon,authenticated;
grant execute on function public.katalogu_i_pronarit(),public.ruaj_sherbimin(bigint,text,text,numeric,int,boolean,bigint),
 public.ruaj_kategorine(text,bigint),public.ruaj_informacionin(text,text,text),public.menaxho_foton(text,text) to authenticated;

create or replace function public.oraret_e_rezervimit(sherbimi bigint, nga date, dite int default 1)
returns table (day date, starts_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if dite is null or dite not between 1 and 14 or nga is null
    or nga < (now() at time zone 'Europe/Belgrade')::date
    or nga > (now() at time zone 'Europe/Belgrade')::date + 60
  then raise exception 'Invalid availability period' using errcode = '22023'; end if;
  return query
    select nga + d.n, t.start_at
    from public.services s
    cross join generate_series(0, dite - 1) d(n)
    cross join lateral unnest(salon_private.free_windows(s.category_id, nga + d.n)) f(span)
    cross join lateral generate_series(lower(f.span), upper(f.span) - make_interval(mins => s.duration_min),
      interval '30 minutes') t(start_at)
    where s.id = sherbimi and s.archived_at is null and t.start_at > now()
    order by 1,2;
end;
$$;
commit;
