-- Run after Phase 8 in the disposable FixIt PostgreSQL fixture with Storage stubs.
\set ON_ERROR_STOP on
begin;
insert into salon_private.owners values ('00000000-0000-0000-0000-000000000001');
insert into public.profiles(id,emri) values ('00000000-0000-0000-0000-000000000002','Kliente Provë');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$
declare c bigint; s bigint;
begin
 c:=public.ruaj_kategorine('Kategori prove');
 perform public.ruaj_kategorine('Kategori e përditësuar',c);
 s:=public.ruaj_sherbimin(c,'Provë e re','Përshkrim',25.50,45,false);
 if jsonb_array_length(public.katalogu_aktiv(s))<>1 then raise exception 'Created service missing'; end if;
 perform set_config('fixit.test.service',s::text,true);
 insert into storage.objects(bucket_id,name) values('salon-gallery','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.jpg');
 insert into storage.objects(bucket_id,name) values('salon-gallery','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.jpg');
 perform public.menaxho_foton('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.jpg','add');
 perform public.ruaj_informacionin('Sallon prove','Përshkrim prove','Adresa e provës');
end;
$$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$
declare s bigint:=current_setting('fixit.test.service')::bigint;
 t timestamptz := ((date_trunc('week',now() at time zone 'Europe/Belgrade')::date+7)+time '10:00') at time zone 'Europe/Belgrade';
 a bigint;
begin
 insert into public.appointments(service_id,starts_at,ends_at) values(s,t,t+interval '45 min') returning id into a;
 perform set_config('fixit.test.appointment',a::text,true);
 if (select booked_price from public.appointments where id=a)<>25.50 then raise exception 'Booked price missing'; end if;
 if (select count(*) from storage.objects where bucket_id='salon-gallery')<>1 then raise exception 'Unpublished gallery object leaked'; end if;
 begin
  insert into storage.objects(bucket_id,name) values('salon-gallery','cccccccc-cccc-cccc-cccc-cccccccccccc.jpg');
  raise exception 'Customer uploaded to gallery';
 exception when insufficient_privilege then null; end;
 begin
  perform public.klientet_e_sallonit();
  raise exception 'Customer saw owner directory';
 exception when insufficient_privilege then null; end;
 begin
  perform public.statistikat_e_sallonit(current_date,current_date+1,'day');
  raise exception 'Customer saw analytics';
 exception when insufficient_privilege then null; end;
 if exists(select from public.salon_notifications) then raise exception 'New-request event visible to customer'; end if;
end;
$$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$
declare a bigint:=current_setting('fixit.test.appointment')::bigint;
 s public.services%rowtype;
 d date;
 stats jsonb;
begin
 select * into strict s from public.services where id=current_setting('fixit.test.service')::bigint;
 perform public.ruaj_sherbimin(s.category_id,s.name,'Edited',70,60,true,s.id);
 if jsonb_array_length(public.katalogu_aktiv(s.id))<>0 then raise exception 'Archived service remained in catalog'; end if;
 perform public.vendos_per_terminin(a,'konfirmuar');
 if not exists(select from public.salon_notifications where audience='owner' and kind='request' and appointment_id=a)
 then raise exception 'Owner request notification missing'; end if;
 perform set_config('fixit.test.owner_notification',(select id::text from public.salon_notifications
  where audience='owner' and kind='request' and appointment_id=a),true);
 perform public.ruaj_rregullin_e_orarit('break',s.category_id,null,
  date_trunc('week',now() at time zone 'Europe/Belgrade')::date+8,'12:00','13:00');
 -- Since 20261224001100 an owner is not notified about their own change; paneli_i_plote.sql covers the other owners.
 if exists(select from public.salon_notifications where audience='owner' and kind='schedule')
 then raise exception 'Owner was notified about their own schedule change'; end if;
 if jsonb_array_length(public.klientet_e_sallonit('kliente prove'))<>1
 or jsonb_array_length(public.historia_e_klientit(a))<>1 then raise exception 'Customer directory or history failed'; end if;
end;
$$;
do $$
declare a bigint:=current_setting('fixit.test.appointment')::bigint;
 s public.services%rowtype;
 d date:=date_trunc('week',now() at time zone 'Europe/Belgrade')::date+7;
 stats jsonb;
begin
 select * into strict s from public.services where id=current_setting('fixit.test.service')::bigint;
 stats:=public.statistikat_e_sallonit(d,d+1,'day');
 if stats->>'total'<>'1' or stats->>'confirmed'<>'1' or (stats->>'booked_value')::numeric<>25.50
 then raise exception 'Analytics aggregations or historical value incorrect'; end if;
 if exists(select from public.oraret_e_rezervimit(s.id,d+1)) then raise exception 'Archived service can still book'; end if;
 perform public.ruaj_sherbimin(s.category_id,s.name,'Edited',70,60,false,s.id);
 if jsonb_array_length(public.katalogu_aktiv(s.id))<>1 then raise exception 'Reactivation failed'; end if;
 perform public.menaxho_foton('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.jpg','add');
 perform public.menaxho_foton('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.jpg','up');
 if (select path from public.salon_gallery order by position limit 1)<>'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.jpg'
 then raise exception 'Gallery move failed'; end if;
 perform public.menaxho_foton('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.jpg','remove');
 delete from storage.objects where name='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.jpg';
 if not found then raise exception 'Owner could not clean up detached gallery object'; end if;
end;
$$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';
do $$ begin
 if exists(select from public.salon_notifications) then raise exception 'Notification leaked to unrelated customer'; end if;
end $$;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$
declare a bigint:=current_setting('fixit.test.appointment')::bigint;
begin
 if not exists(select from public.salon_notifications where appointment_id=a and audience='customer' and kind='confirmed')
 or exists(select from public.salon_notifications where audience='owner')
 then raise exception 'Customer notifications scope incorrect'; end if;
 update public.salon_notifications set read_at=now() where id=current_setting('fixit.test.owner_notification')::bigint;
 if found then raise exception 'Customer marked another recipient notification'; end if;
 update public.salon_notifications set read_at=now() where appointment_id=a and kind='confirmed';
 if not found then raise exception 'Mark one failed'; end if;
 begin
  update public.salon_notifications set appointment_id=null where appointment_id=a;
  raise exception 'Customer rewrote a notification link';
 exception when insufficient_privilege then null; end;
 update public.appointments set status='anuluar' where id=a;
 if not exists(select from public.salon_notifications where appointment_id=a and kind='cancelled' and read_at is null)
 then raise exception 'Unread cancellation notification missing'; end if;
 update public.salon_notifications set read_at=now() where read_at is null;
 if not found or exists(select from public.salon_notifications where read_at is null) then raise exception 'Mark all failed'; end if;
 if not exists(select from public.appointments where id=a and booked_price=25.50 and ends_at-starts_at=interval '45 minutes')
 then raise exception 'Historical booking changed after catalog edit'; end if;
end $$;
reset role;
delete from salon_private.owners;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
do $$ begin
 if exists(select from public.salon_notifications) then raise exception 'Revoked owner still sees owner events'; end if;
end $$;
reset role;
do $$ begin
 if not exists(select from pg_publication_tables where pubname='supabase_realtime' and tablename='salon_notifications')
 then raise exception 'Realtime publication is missing notifications'; end if;
end $$;
rollback;
\echo Phase 6-8 database assertions passed.
