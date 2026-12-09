# HARTA

## Puna e vetme

> **Klientja gjen një beauty sallon në qytetin e vet dhe i rezervon një termin të lirë për flokë, grim, thonj ose vetulla, direkt nga telefoni, pa shkruar në Instagram dhe pa thirrur askënd.**

## Pse vetëm beauty sallonet

Asistenti na këshilloi: *"Ngushtoje: një zanat, një lokal i parë."* Prandaj nuk fillojmë me nëntë zanate, por me **një lloj biznesi: beauty sallonin**.

- Në Kosovë ka shumë sallone, dhe pothuajse të gjithë rezervojnë sot me Instagram ose telefon.
- Te biseda me Fluturën (shih `BISEDAT.md`) problemi ishte pikërisht ky: priti me orë për përgjigje dhe nuk i dinte çmimet.
- Shërbimet kanë çmim dhe kohëzgjatje të qartë, prandaj oraret e lira llogariten lehtë.
- Berberët i lamë jashtë qëllimisht, sepse një ekip tjetër në kurs punon me berberë.

**Lokali i parë:** ende nuk është zgjedhur. Synimi është një sallon i vërtetë që e provon aplikacionin me klientet e veta.

**Në fillim vetëm një sallon.** Në databazë ka vetëm një sallon prove ("Beauty Studio Elira"), derisa ta gjejmë sallonin e vërtetë. Lista e salloneve dhe filtri sipas qytetit mbeten në plan, por kanë kuptim vetëm kur të ketë më shumë se një sallon.

Çdo gjë që ndërtojmë duhet ta ndihmojë këtë punë. Nëse një funksion nuk e ndihmon, shkon te lista "Jashtë".

## Rrjedha kryesore (5 ekrane)

```
┌─────────┐    ┌──────────────┐    ┌──────────────────┐    ┌────────────┐    ┌──────────────┐
│ 1. Kreu │ ─► │ 2. Sallonet  │ ─► │ 3. Profili i     │ ─► │ 4. Rezervo │ ─► │ 5. Terminet  │
│         │    │   (lista)    │    │    sallonit      │    │            │    │    e mia     │
└─────────┘    └──────────────┘    └──────────────────┘    └────────────┘    └──────────────┘
```

| # | Ekrani | Çfarë sheh përdoruesi | Çfarë bën |
|---|---|---|---|
| 1 | **Kreu** | Shiritin e kërkimit, kategoritë e shërbimeve (Flokë, Grim, Thonj, Vetulla & qerpikë), sallonet e rekomanduara | Zgjedh kategorinë ose kërkon me emër |
| 2 | **Sallonet** | Listën e salloneve me qytetin, vlerësimin dhe çmimin fillestar | Filtron sipas qytetit, hap një sallon |
| 3 | **Profili i sallonit** | Emrin e sallonit, adresën, orarin, shërbimet me çmim dhe kohëzgjatje (p.sh. "Manikyr me xhel · 60 min · 15 €"), vlerësimet | Zgjedh shërbimin dhe shtyp "Rezervo" |
| 4 | **Rezervo** | Ditët në vijim dhe oraret e lira për atë ditë | Zgjedh datën dhe orën, konfirmon |
| 5 | **Terminet e mia** | Terminet e ardhshme dhe statusin e tyre (Në pritje / I konfirmuar) | Kontrollon terminin ose e anulon |

## Brenda (versioni i parë)

- Regjistrim dhe hyrje me email dhe fjalëkalim
- Dy role: **klient** dhe **ofrues** (ofruesi është pronari i sallonit)
- Katër kategori shërbimesh: **Flokë, Grim, Thonj, Vetulla & qerpikë**
- Kërkimi me emër dhe filtrimi sipas kategorisë dhe qytetit
- Profili i sallonit me shërbime, çmime, kohëzgjatje dhe orar pune
- Klientja zgjedh **shërbimin**, jo punonjësen (salloni ka një orar të përbashkët)
- Rezervimi i një orari të lirë që e merr parasysh kohëzgjatjen e shërbimit (pa mbivendosje)
- Salloni e pranon ose e refuzon rezervimin
- Klienti e sheh dhe e anulon terminin
- Ndërfaqe në shqip, me qytetet e Kosovës

## Jashtë (jo tani)

- Zgjedhja e punonjëses në sallon, me orarin e saj (vjen pas versionit të parë)
- Kategori të tjera si depilimi, kujdesi i fytyrës ose masazhi
- Zanate të tjera (elektricist, mekanik etj.), nëse salloni funksionon mirë
- Pagesa online (pagesa bëhet me para në dorë te ofruesi)
- Njoftimet push nga serveri (nuk punojnë në Expo Go)
- Kërkimi me GPS / harta (në fillim mjafton filtri sipas qytetit)
- Chat mes klientit dhe ofruesit
- Vlerësimet dhe të preferuarit (vijnë pasi rrjedha kryesore të punojë)
- Paneli i plotë i adminit (në fillim aprovimi i ofruesve bëhet direkt në databazë)
- Fotot e punës së sallonit
- Statistikat dhe raportet
- Gjuhë të tjera përveç shqipes
