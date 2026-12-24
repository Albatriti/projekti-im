-- psql only. Run on a fresh standalone PostgreSQL database named fixit_phase2_test.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'fixit_phase2_test' or to_regnamespace('auth') is not null
    or to_regclass('public.appointments') is not null then
    raise exception 'Use a fresh standalone fixit_phase2_test database';
  end if;
end;
$$;

create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema extensions;
grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text unique);
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

insert into auth.users values
  ('00000000-0000-0000-0000-000000000001', 'albatrit@fixit.test'), -- expected by historical seed only
  ('00000000-0000-0000-0000-000000000002', 'customer-a@example.test'),
  ('00000000-0000-0000-0000-000000000003', 'customer-b@example.test');

\ir ../schema.sql
\ir ../j6-hyrja-rls.sql
\ir ../j7-beauty-sallon.sql
\ir ../j7-sherbimet.sql
\ir ../j7-lexim-publik.sql
\ir ../j7-terminet.sql
\ir ../j7-terminet-rls.sql
\ir ../j7-orar-per-kategori.sql
\ir ../j8-fshij-llogarine.sql
\ir ../j9-profili-preferuarit.sql
\ir ../migrations/20261222000100_salon_owner_authorization.sql
\ir ../migrations/20261222000200_customer_cancellation_permissions.sql
