begin;

create table public.salon_notifications (
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users(id) on delete cascade,
 audience text not null check(audience in ('owner','customer')),
 kind text not null check(kind in ('request','confirmed','rejected','cancelled','completed','schedule')),
 appointment_id bigint references public.appointments(id) on delete cascade,
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index salon_notifications_recipient on public.salon_notifications(recipient,id desc);
create index salon_notifications_unread on public.salon_notifications(recipient,id) where read_at is null;
alter table public.salon_notifications enable row level security;
revoke all on public.salon_notifications from public,anon,authenticated;
grant select, update(read_at) on public.salon_notifications to authenticated;
create policy notification_self_read on public.salon_notifications for select to authenticated
 using(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null));
create policy notification_self_update on public.salon_notifications for update to authenticated
 using(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null))
 with check(recipient=(select auth.uid()) and (audience='customer' or (select public.identiteti_i_pronarit()) is not null));

create function salon_private.notify_appointment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare event_kind text;
begin
 if tg_op='INSERT' then
  if new.status='ne_pritje' then event_kind:='request';
  elsif new.status='konfirmuar' then event_kind:='confirmed';
  else return new;
  end if;
 elsif new.completed_at is distinct from old.completed_at and new.completed_at is not null then event_kind:='completed';
 elsif new.status is distinct from old.status then
  event_kind:=case new.status when 'konfirmuar' then 'confirmed' when 'refuzuar' then 'rejected' when 'anuluar' then 'cancelled' end;
 end if;
 if event_kind is null then return new; end if;
 insert into public.salon_notifications(recipient,audience,kind,appointment_id)
 select user_id,'owner',event_kind,new.id from salon_private.owners;
 if new.klienti_id is not null and event_kind<>'request' then
  insert into public.salon_notifications(recipient,audience,kind,appointment_id)
  values(new.klienti_id,'customer',event_kind,new.id);
 end if;
 return new;
end;
$$;
create trigger appointments_notify after insert or update of status,completed_at on public.appointments
 for each row execute function salon_private.notify_appointment();

create function salon_private.notify_schedule()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.salon_notifications(recipient,audience,kind)
 select user_id,'owner','schedule' from salon_private.owners;
 return null;
end;
$$;
create trigger schedule_notify after insert or update or delete on salon_private.schedule_rules
 for each statement execute function salon_private.notify_schedule();

alter publication supabase_realtime add table public.salon_notifications;
commit;
