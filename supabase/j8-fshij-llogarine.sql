-- Java 8: fshirja e llogarisë nga vetë klientja (e kërkon Google Play).
--
-- Aplikacioni s'mund ta fshijë vetë një përdorues nga auth.users (kjo kërkon
-- çelësin service_role, që s'vendoset KURRË në aplikacion). Prandaj e bën
-- ky funksion në server: "security definer" do të thotë që ekzekutohet me të
-- drejtat e pronarit të funksionit, por fshin VETËM llogarinë e atij që e thërret
-- (auth.uid()), kurrë një llogari tjetër.
--
-- Terminet e klientes fshihen vetë: appointments.klienti_id ka "on delete cascade".
--
-- Thirrja nga aplikacioni: supabase.rpc('fshij_llogarine')

create or replace function public.fshij_llogarine()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Duhet të hysh në llogari për ta fshirë.';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

-- Vetëm përdoruesit e kyçur mund ta thërrasin; vizitorët (anon) jo.
revoke all on function public.fshij_llogarine() from public, anon;
grant execute on function public.fshij_llogarine() to authenticated;
