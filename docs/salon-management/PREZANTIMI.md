# FixIt për profesorin Agon

## Arkitektura dhe kontributi
FixIt është aplikacion për një sallon. Expo Router ndan zonën e klientit nga zona e mbrojtur e pronarit. Supabase ofron Auth, PostgreSQL, Storage dhe Realtime. Kontributi im mbulon autorizimin e pronarit, kërkesat, kalendarin, orarin, terminet manuale, katalogun, galerinë, klientët, statistikat dhe njoftimet. Faza e fundit shton alternativat, zhvendosjen dhe listën e pritjes.

- `src/app/salloni` përmban ekranet, ndërsa `src/components/salloni` përmban komponentët e ripërdorshëm.
- `src/lib/salloni/QasjaESallonit.tsx` verifikon rolin para hapjes së zonës së pronarit.
- `src/data/api.ts` zbaton leximin e rezervimeve të klientit dhe katalogun.
- `supabase/migrations` ruan ndryshimet e versionuara dhe `supabase/tests` provat e databazës.
- `src/lib/njoftimet.tsx` dhe `sinjaliNjoftimeve.ts` menaxhojnë abonimin dhe rifreskimin.

Kategoritë lidhen me shërbimet. Termini lidhet me shërbimin, kategorinë dhe, për rezervimet në aplikacion, UUID-në nga Auth. Profili i klientit është opsional. Regjistrat privatë mbajnë anëtarësinë e pronarit, shënimet manuale, vendimet, ndryshimet e orarit dhe listën e pritjes. Njoftimet lidhen me marrësin dhe, kur ka, me terminin.

## 25 pyetje të mundshme

1. **Çfarë problemi zgjidh FixIt?** Bashkon rezervimet e një salloni dhe punën e pronarit në një aplikacion.
2. **Cili është kontributi yt?** Zona e pronarit dhe funksionet e databazës që e mbështesin.
3. **Si identifikohet klienti?** Supabase Auth me email dhe fjalëkalim.
4. **A mund të regjistrohem si pronar vetë?** Jo. Administratori regjistron UUID-në në tabelën private të pronarëve.
5. **Pse nuk mjafton roja e Expo Router?** Ajo mbron navigimin. RLS dhe RPC kontrollojnë qasjen te të dhënat.
6. **Çfarë është RLS?** Politika e PostgreSQL që kufizon rreshtat sipas përdoruesit.
7. **Çfarë është RPC?** Thirrje te një funksion i databazës me një kontratë të përcaktuar.
8. **Si kufizohen RPC-të e pronarit?** Kontrollojnë anëtarësinë e `auth.uid()`, kanë `search_path` të fiksuar dhe leje të shprehura.
9. **Cilat janë statuset?** `ne_pritje`, `konfirmuar`, `refuzuar` dhe `anuluar`. Përfundimi ruhet veçmas në `completed_at`.
10. **Çfarë ndodh kur dy pronarë vendosin njëkohësisht?** Përditësimi kushtëzohet nga statusi aktual. Veprimi i vjetruar kthen konflikt.
11. **Si parandalohet mbivendosja?** Kufizimi exclusion ndalon intervalet aktive që mbivendosen në të njëjtën kategori.
12. **A mund të rezervohen dy kategori në të njëjtën orë?** Po. Kapaciteti llogaritet për kategori.
13. **Si bashkërendohen orari dhe rezervimi?** Shkrimet ndajnë një mekanizëm bllokimi në databazë. Kufizimi exclusion mbetet aktiv.
14. **Si llogariten orët?** Në Europe/Belgrade, nga orari javor ose përjashtimi, duke hequr pushimet, blloqet dhe terminet aktive.
15. **Si renditen alternativat?** Sipas largësisë në kohë nga ora e kërkuar brenda dritares së kërkimit.
16. **Çfarë ruhet gjatë zhvendosjes?** Intervali i vjetër dhe i ri në histori, si dhe çmimi dhe kohëzgjatja origjinale.
17. **A rezervon automatikisht lista e pritjes?** Jo. Ajo ruan interesin dhe tregon një orë të mundshme.
18. **A ka llogari Auth për klientin manual?** Jo. Termini manual ka vetëm të dhënat private të nevojshme.
19. **Çfarë bëhet me shërbimin e vjetër?** Arkivohet. Terminet ekzistuese nuk fshihen.
20. **Si shfaqet çmimi historik?** Nga snapshot-i i rezervimit. Çmimi i panjohur mbetet bosh.
21. **Si mbrohet galeria?** Bucket privat, politika për rolin dhe lidhje të nënshkruara për objektet e publikuara.
22. **Si sinkronizohen njoftimet?** Vetëm marrësi lexon rreshtin. Ngjarja nxit rilexim nga databaza.
23. **Çfarë ndodh pas rilidhjes?** Aplikacioni rifreskon gjendjen nga serveri. Nuk varet nga riluajtja e ngjarjeve.
24. **Si janë testuar funksionet?** Me Jest, kontrolle TypeScript/lint, PostgreSQL të izoluar dhe prova Supabase me llogari sintetike për fazat e vendosura.
25. **Cilat janë kufizimet?** Faza 9 u testua në projektin e pavarur Supabase me llogari sintetike. Testimi fizik dhe push-et native nuk janë verifikuar.

## Demonstrim 5–10 minuta

1. Hyr si klient, hap katalogun dhe dërgo një kërkesë.
2. Hyr si pronar, hap përmbledhjen, numrin e kërkesave dhe detajin. Konfirmo ose refuzo.
3. Në ekranin e klientit demonstro njoftimin dhe rifreskimin.
4. Hap kalendarin. Shpjego kohën e sallonit, pushimet dhe një bllok që ndeshet me një termin aktiv.
5. Pas vendosjes së autorizuar të Fazës 9, gjej alternativë, zhvendos një termin të ardhshëm dhe verifiko njoftimin. Në një ditë pa orë shto interes në listën e pritjes.
6. Mbylle me statistikat, skemën e autorizimit dhe provat. Trego rezultatet e testimit në Supabase dhe shpjego se testimi fizik mbetet i hapur.
