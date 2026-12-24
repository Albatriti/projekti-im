-- Existing mobile PATCH remains update({status: 'anuluar'}).eq('id', id).
-- Review hosted policies and deployed clients before applying.
begin;

revoke update on public.appointments from public, anon, authenticated;
revoke update (id, service_id, category_id, klienti_id, starts_at, ends_at, status, created_at)
  on public.appointments from public, anon, authenticated;
grant update (status) on public.appointments to authenticated;

drop policy "klientja ndryshon terminet e veta" on public.appointments;
create policy "klientja anulon terminet aktive te veta"
  on public.appointments for update to authenticated
  using (
    klienti_id = (select auth.uid())
    and status in ('ne_pritje', 'konfirmuar')
    and starts_at > statement_timestamp()
  )
  with check (
    klienti_id = (select auth.uid())
    and status = 'anuluar'
    and starts_at > statement_timestamp()
  );

commit;
