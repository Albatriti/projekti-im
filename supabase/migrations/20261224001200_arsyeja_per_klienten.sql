-- Klientja sheh pse iu refuzua ose iu anulua termini.
-- Shkruar me ndihmën e AI. Nuk shton dhe nuk ndryshon asnjë policy RLS.
-- Ekzekutohet pas 20261224001100_paneli_i_plote.sql dhe para kodit të ri.
begin;

-- Deri tani sallonit i thuhej se arsyen e sheh vetëm ai. Prandaj arsyet e vjetra mbeten private (false),
-- dhe vetëm ato që shkruhen nga tani i shfaqen klientes (true).
alter table salon_private.appointment_decisions add column shown_to_customer boolean not null default false;
alter table salon_private.appointment_decisions alter column shown_to_customer set default true;
alter table salon_private.cancellations add column shown_to_customer boolean not null default false;
alter table salon_private.cancellations alter column shown_to_customer set default true;

-- Vetëm për terminet e vetë klientes që thërret. Tabelat private mbeten të mbyllura.
create function public.arsyet_e_mia()
returns table (appointment_id bigint, actor text, reason text)
language sql stable security definer set search_path = '' as $$
  select a.id, 'salloni', case when d.shown_to_customer then d.reason end
  from public.appointments a join salon_private.appointment_decisions d on d.appointment_id = a.id
  where a.klienti_id = (select auth.uid()) and a.status = 'refuzuar'
  union all
  select a.id, c.actor, case when c.shown_to_customer then c.reason end
  from public.appointments a join salon_private.cancellations c on c.appointment_id = a.id
  where a.klienti_id = (select auth.uid()) and a.status = 'anuluar';
$$;
revoke all on function public.arsyet_e_mia() from public, anon, authenticated;
grant execute on function public.arsyet_e_mia() to authenticated;

notify pgrst, 'reload schema';
commit;
