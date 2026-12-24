-- HAPI 5: i jep një llogarie rolin e pronarit.
-- Pronari i sheh të gjitha terminet dhe emrat e klienteve, prandaj kontrollo mirë email-in.
-- Llogaria duhet të ekzistojë: regjistrohu së pari në aplikacion me atë email.
-- Zëvendëso EMAIL-I-I-PRONARIT dhe pastaj Run.
insert into salon_private.owners (user_id)
select id from auth.users where email = lower('EMAIL-I-I-PRONARIT')
on conflict (user_id) do nothing;

-- Duhet të dalë saktësisht email-i që shkrove. Nëse lista është bosh, llogaria nuk u gjet.
select u.email from salon_private.owners o join auth.users u on u.id = o.user_id;

-- Për ta hequr rolin më vonë:
-- delete from salon_private.owners where user_id = (select id from auth.users where email = lower('EMAIL-I-I-PRONARIT'));
