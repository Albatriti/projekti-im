-- Optional psql fixture. Create the three synthetic Auth users first.
-- Required psql variables: owner_uid, customer_a_uid, customer_b_uid.
\set ON_ERROR_STOP on
begin;
select set_config('fixit.seed.owner', :'owner_uid', true) is not null as owner_parameter_set;
select set_config('fixit.seed.customer_a', :'customer_a_uid', true) is not null as customer_a_parameter_set;
select set_config('fixit.seed.customer_b', :'customer_b_uid', true) is not null as customer_b_parameter_set;

do $$
declare
  pronari uuid := current_setting('fixit.seed.owner')::uuid;
  klientja_a uuid := current_setting('fixit.seed.customer_a')::uuid;
  klientja_b uuid := current_setting('fixit.seed.customer_b')::uuid;
  sherbimi public.services%rowtype;
  dita timestamptz := (date_trunc('week', now() at time zone 'UTC') + interval '7 days 9 hours') at time zone 'UTC';
begin
  if pronari = klientja_a or pronari = klientja_b or klientja_a = klientja_b then
    raise exception 'Three distinct synthetic accounts are required';
  end if;
  if exists (select from public.appointments) or exists (select from salon_private.owners)
    or exists (select from public.profiles) then
    raise exception 'Fixture requires an empty appointment, membership and profile dataset';
  end if;

  select * into strict sherbimi from public.services where name = 'Prerje flokësh';
  insert into salon_private.owners(user_id) values (pronari);
  insert into public.profiles(id, emri) values (klientja_a, 'Arta Provë'), (klientja_b, 'Besa Provë');
  insert into public.appointments(service_id, klienti_id, starts_at, ends_at, status)
  select sherbimi.id, shembulli.uid, dita + shembulli.ora, dita + shembulli.ora + make_interval(mins => sherbimi.duration_min), shembulli.statusi
  from (values
    (klientja_a, interval '0 hours', 'ne_pritje'),
    (klientja_b, interval '1 hour', 'ne_pritje'),
    (klientja_a, interval '2 hours', 'konfirmuar'),
    (klientja_b, interval '3 hours', 'refuzuar'),
    (klientja_a, interval '4 hours', 'anuluar')
  ) as shembulli(uid, ora, statusi);
end;
$$;
commit;
