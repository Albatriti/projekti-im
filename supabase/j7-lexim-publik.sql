-- J7: shërbimet dhe kategoritë shihen edhe pa llogari (vetëm lexim).
-- Shkruar nga ekipi, pa AI. Ekzekutohet në Supabase → SQL Editor, pas j7-sherbimet.sql.

-- Kategoritë për vizitorët (anon)
grant select on public.categories to anon;
create policy "vizitorët lexojnë kategoritë" on public.categories for select to anon using (true);

-- Shërbimet për të gjithë (anon, authenticated)
grant select on public.services to anon, authenticated;
create policy "të gjithë lexojnë shërbime" on public.services for select to anon, authenticated using (true);
