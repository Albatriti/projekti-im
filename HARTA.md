# HARTA

## Puna e vetme

> **Klientja i sheh shërbimet e sallonit tonë dhe rezervon një termin të lirë për flokë, grim, thonj ose vetulla, direkt nga telefoni, pa shkruar në Instagram dhe pa thirrur askënd.**

## Pse vetëm beauty sallonet

Asistenti na këshilloi: *"Ngushtoje: një zanat, një lokal i parë."* Prandaj nuk fillojmë me nëntë zanate, por me **një lloj biznesi: beauty sallonin**.

- Në Kosovë ka shumë sallone, dhe pothuajse të gjithë rezervojnë sot me Instagram ose telefon.
- Te biseda me Fluturën (shih `BISEDAT.md`) problemi ishte pikërisht ky: priti me orë për përgjigje dhe nuk i dinte çmimet.
- Shërbimet kanë çmim dhe kohëzgjatje të qartë, prandaj oraret e lira llogariten lehtë.
- Berberët i lamë jashtë qëllimisht, sepse një ekip tjetër në kurs punon me berberë.

**Lokali i parë:** ende nuk është zgjedhur. Synimi është një sallon i vërtetë që e provon aplikacionin me klientet e veta.

**Aplikacioni është për një sallon të vetëm.** FixIt nuk është listë salloneve: është aplikacioni i **një** beauty salloni, me shërbimet e tij. Nuk ka mundësi për të shtuar sallone të tjera. Deri sa ta zgjedhim sallonin e vërtetë, përdorim emrin prove "Beauty Studio Elira" (`src/constants/salloni.ts`).

**Shërbimet shihen pa llogari.** Kushdo që e instalon aplikacionin i sheh shërbimet, çmimet dhe kohëzgjatjet. Llogaria kërkohet vetëm kur klientja do të rezervojë një termin.

Çdo gjë që ndërtojmë duhet ta ndihmojë këtë punë. Nëse një funksion nuk e ndihmon, shkon te lista "Jashtë".

## Rrjedha kryesore (4 ekrane)

```
┌──────────────────┐    ┌──────────────┐    ┌────────────┐    ┌──────────────┐
│ 1. Kreu          │ ─► │ 2. Hyrja     │ ─► │ 3. Rezervo │ ─► │ 4. Terminet  │
│ (pa llogari)     │    │ (vetëm nëse  │    │            │    │    e mia     │
│                  │    │  s'ka hyrë)  │    │            │    │              │
└──────────────────┘    └──────────────┘    └────────────┘    └──────────────┘
```

| # | Ekrani | Çfarë sheh përdoruesi | Çfarë bën |
|---|---|---|---|
| 1 | **Kreu** | Emrin dhe orarin e sallonit, kërkimin, kategoritë (Flokë, Grim, Thonj, Vetulla & qerpikë) dhe shërbimet me kohëzgjatje dhe çmim (p.sh. "Manikyr me xhel · 60 min · 15 €"). Shihet **pa llogari**. | Zgjedh kategorinë ose kërkon shërbimin, shtyp "Rezervo" |
| 2 | **Hyrja** | Email-in dhe fjalëkalimin, "Hyr" ose "Krijo llogari" | Hyn ose krijon llogari; pastaj vazhdon te rezervimi |
| 3 | **Rezervo** | Ditët në vijim dhe oraret e lira për shërbimin e zgjedhur | Zgjedh datën dhe orën, konfirmon |
| 4 | **Terminet e mia** | Skedat Të ardhshme / Të kryera / Të anuluara dhe statusin (Në pritje / I konfirmuar) | Kontrollon terminin ose e anulon |

Navigimi: shiriti poshtë **Kreu · Terminet · Profili** shihet edhe pa llogari. Pa llogari, Terminet dhe Profili tregojnë vetëm butonin "Hyr". Profili ka email-in, të dhënat e sallonit dhe "Dil".

## Brenda (versioni i parë)

- Regjistrim dhe hyrje me email dhe fjalëkalim
- Shërbimet shihen pa llogari; llogaria duhet vetëm për rezervim
- Dy role: **klient** dhe **salloni** (pronari ose stafi i sallonit tonë)
- Katër kategori shërbimesh: **Flokë, Grim, Thonj, Vetulla & qerpikë**
- Kërkimi i shërbimeve me emër dhe filtrimi sipas kategorisë
- Shërbimet me çmim dhe kohëzgjatje, dhe orari i punës së sallonit
- Klientja zgjedh **shërbimin**, jo punonjësen
- **Një orar për çdo kategori:** thonj në 11:00 dhe flokë në 11:00 lejohen njëkohësisht, por dy shërbime të së njëjtës kategori në të njëjtën kohë jo
- Rezervimi i një orari të lirë që e merr parasysh kohëzgjatjen e shërbimit (pa mbivendosje brenda kategorisë)
- Salloni e pranon ose e refuzon rezervimin
- Klienti e sheh dhe e anulon terminin
- Ndërfaqe në shqip

## Jashtë (jo tani)

- Zgjedhja e punonjëses në sallon, me orarin e saj (vjen pas versionit të parë)
- Kategori të tjera si depilimi, kujdesi i fytyrës ose masazhi
- Sallone të tjera ose listë salloneve (aplikacioni është vetëm për një sallon)
- Zanate të tjera (elektricist, mekanik etj.)
- Pagesa online (pagesa bëhet me para në dorë te ofruesi)
- Njoftimet push nga serveri (nuk punojnë në Expo Go)
- Kërkimi me GPS / harta (në fillim mjafton filtri sipas qytetit)
- Chat mes klientit dhe ofruesit
- Vlerësimet dhe të preferuarit (vijnë pasi rrjedha kryesore të punojë)
- Paneli i plotë i adminit (në fillim aprovimi i ofruesve bëhet direkt në databazë)
- Fotot e punës së sallonit
- Statistikat dhe raportet
- Gjuhë të tjera përveç shqipes
