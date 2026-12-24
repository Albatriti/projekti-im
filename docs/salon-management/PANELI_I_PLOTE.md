# Paneli i sallonit: pjesa që mungonte (24 dhjetor 2026)

**Kush e bëri:** panelin fillestar e ndërtoi Leart Hyseni (PR #2). Ridizajnimin dhe këtë pjesë i bëri Albatrit Alushaj me ndihmën e asistentit AI (Claude), përfshirë SQL-në.

**Gjendja:** migrimi `20261224001100_paneli_i_plote.sql` u provua në Postgres të izoluar dhe u ekzekutua më 24 dhjetor 2026 në projektin Supabase të Albatritit (jo në projektin e provës të Leartit). Pas ekzekutimit u kontrollua që funksionet janë identike me ato të provuara dhe që terminet, statuset e tyre dhe policy-t nuk ndryshuan. Në një projekt tjetër: **së pari migrimi, pastaj kodi**.

## Çfarë u shtua

| Pjesa | Si punon |
|---|---|
| Anulimi nga salloni | Vetëm për termin të konfirmuar dhe jo të kryer, me arsye. Ora lirohet, klientja njoftohet dhe e sheh arsyen. |
| Historia e terminit | Bashkon regjistrat që ekzistojnë: krijimin, vendimin, zhvendosjen, anulimin, kryerjen. |
| Skadimi | Një kërkesë pa përgjigje mbyllet si e anuluar kur i kalon ora. Bëhet kur hapet paneli, jo me orar automatik. |
| Rregullat e rezervimit | Sa kërkesa në pritje për klientë (5) dhe sa ditë përpara (14). I ndryshon pronari. |
| Konfliktet e orarit | Kur një termin pengon mbylljen, paneli tregon cilin dhe e hap me një prekje. |
| Kalendari me orë | Një kolonë për kategori, vija e orës tani, prekja e një vendi të lirë. |
| Termini manual | Telefoni dhe si u la termini (telefon, Instagram, në sallon). |
| Klientet, shërbimet | Telefoni, shërbimi më i shpeshtë; renditja e shërbimeve. |
| Njoftimet | Pronari nuk njoftohet për veprimet e veta. Njoftohet kur një termin zhduket sepse klientja fshiu llogarinë. |

## Si llogariten statistikat

Periudha merret sipas ditës kur **fillon** termini, në orën e sallonit (Europe/Belgrade).

- **Gjithsej:** të gjitha terminet e periudhës, edhe të anuluarat, të refuzuarat dhe të skaduarat.
- **Të konfirmuara:** të pranuara, ende jo të shënuara si të kryera. **Të kryera:** ato që salloni i ka shënuar "U krye".
- **Vlera e shërbimeve të përfunduara:** shuma e çmimeve në çastin e rezervimit, vetëm për të kryerat. Nuk është pagesë.
- **Vlera e termineve të pranuara:** e njëjta shumë, për të konfirmuarat dhe të kryerat bashkë.
- **Klientë që u kthyen:** klientë me llogari dhe të paktën dy termine të kryera brenda periudhës.
- **Sipas ditës së javës:** terminet e pranuara dhe në pritje.
- **Krahasimi:** po aq ditë, menjëherë para periudhës së zgjedhur.
- **Orë të lira sot:** orët që mbeten nga tani, të mbledhura për çdo kategori që ka shërbime.

## Siguria

- Asnjë policy RLS e re ose e ndryshuar. Tabelat e reja janë te `salon_private`, me RLS të ndezur dhe pa asnjë leje.
- Çdo funksion i ri i pronarit nis me `require_owner()` dhe ka `search_path` të fiksuar.
- Provat: `supabase/tests/paneli_i_plote.sql`. Klientja refuzohet nga secili funksion i pronarit.

## Kufizimet e njohura

- Klientja e sheh arsyen e refuzimit ose të anulimit dhe kush e mbylli terminin (`arsyet_e_mia()`, migrimi `20261224001200`, i ekzekutuar më 24 dhjetor 2026 në projektin e Albatritit). Arsyet e shkruara para këtij migrimi mbeten private, sepse atëherë sallonit i thuhej se i sheh vetëm ai.
- Zhvendosja vlen menjëherë, pa pranimin e klientes në aplikacion. Paneli pyet nëse është dakorduar.
- Kapaciteti është një termin në një kohë për kategori, pavarësisht sa punonjëse ka salloni.
- Një termin manual nuk lidhet me llogarinë e klientes, prandaj secili del si klientë më vete.
