-- J7: kush sheh dhe kush ndryshon terminet (appointments).
-- Shkruar nga ekipi. Kushtet e statusit (rreshtat me `and status = ...`) dhe
-- korrigjimi i emrit i shtoi asistenti AI me lejen e ekipit.
-- Ekzekutohet pas j7-terminet.sql.

-- Lejet për të kyçurit (authenticated): lexim, shtim dhe ndryshim
grant select, insert, update on public.appointments to authenticated;

-- 1) Klientja lexon vetëm terminet e veta
create policy "klientja lexon terminet e veta"
  on public.appointments for select to authenticated
  using (klienti_id = (select auth.uid()));

-- 2) Klientja shton termin vetëm për vete, dhe vetëm me status 'ne_pritje'
create policy "klientja shton terminet e veta"
  on public.appointments for insert to authenticated
  with check (klienti_id = (select auth.uid()) and status = 'ne_pritje');

-- 3) Klientja ndryshon vetëm terminet e veta, dhe vetëm për t'i anuluar (status 'anuluar')
create policy "klientja ndryshon terminet e veta"
  on public.appointments for update to authenticated
  using (klienti_id = (select auth.uid()))
  with check (klienti_id = (select auth.uid()) and status = 'anuluar');
