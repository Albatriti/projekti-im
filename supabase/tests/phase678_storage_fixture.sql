-- Separate Storage stubs for disposable PostgreSQL only. Load the Auth stub first.
\set ON_ERROR_STOP on
do $$
begin
 if current_database() <> 'fixit_phase2_test' or to_regnamespace('storage') is not null
  or to_regclass('public.appointments') is not null
 then raise exception 'Use a fresh disposable FixIt test database'; end if;
end;
$$;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id bigint generated always as identity primary key,bucket_id text references storage.buckets(id),name text);
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant select,insert,delete on storage.objects to authenticated;
grant select on storage.objects to anon;
create publication supabase_realtime;
