# Bellora

Aplikacion mobil për një beauty sallon: **Sibel Glam Studio, Istog**. Klientja sheh shërbimet dhe çmimet, zgjedh një orë të lirë dhe rezervon direkt nga telefoni. Salloni i pranon ose i refuzon kërkesat nga paneli i vet.

**Problemi:** sot termini lihet me Instagram, me telefon ose duke shkuar vetë. Çmimet dhe orët e lira nuk janë publike dhe përgjigjja vonon ([bisedat tona](BISEDAT.md)).

> Shërbimet, çmimet dhe orari janë konfirmuar nga salloni në dhjetor 2026. Çmimi i ngjyrosjes, balayage dhe shatirit ndryshon sipas flokëve.

## Provoje

- **APK për Android:** [Bellora 1.0.0, versioni kandidat 2](https://github.com/Albatriti/projekti-im/releases/tag/v1.0.0-rc2)
- **Politika e privatësisë:** https://albatriti.github.io/projekti-im/privatesia.html

## Çfarë bën

**Klientja**
- sheh shërbimet pa llogari; llogaria duhet vetëm për të rezervuar
- zgjedh një ose disa shërbime, ditën dhe orën nga orët vërtet të lira; i shkruan sallonit një shënim
- i ndjek, i ndryshon dhe i anulon terminet; i vlerëson pasi kryhen; e sheh arsyen kur salloni e refuzon ose e anulon
- ka të preferuarit, listën e pritjes dhe dy kujtesa para terminit (24 dhe 2 orë)
- e fshin vetë llogarinë bashkë me të dhënat

**Salloni**
- pranon, refuzon, zhvendos, anulon dhe përfundon termine
- kalendar me orë, orar javor, pushime dhe ditë të mbyllura
- shton termin për klienten që telefonon
- menaxhon shërbimet, çmimet dhe galerinë; sheh klientet dhe statistikat

**Jashtë projektit:** pagesat online, sallone të tjera, zgjedhja e punonjëses, njoftimet push nga serveri.

## Si është ndërtuar

| Pjesa | Teknologjia |
|---|---|
| Aplikacioni | Expo SDK 58, Expo Router, React Native, TypeScript |
| Databaza dhe hyrja | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Siguria | Row Level Security; funksionet e sallonit kontrollojnë në server nëse thirrësi është pronar |

- `src/app/(tabs)`, `src/app/rezervo`: ekranet e klientes
- `src/app/salloni`: paneli i sallonit
- `src/data`, `src/lib`: thirrjet te Supabase dhe logjika
- `src/theme/tokenat.ts`: ngjyrat, fontet dhe hapësirat
- `supabase/migrations`: ndryshimet e databazës; `supabase/tests`: provat e tyre; `supabase/te-dhenat-e-sallonit.sql`: shërbimet, orari dhe rregullat e sallonit
- `__tests__`: testet e aplikacionit

Dy rezervime nuk mund të bien në të njëjtën orë brenda një kategorie: këtë e ndalon vetë databaza, jo vetëm ekrani.

## Si niset

Duhen Node.js dhe Expo Go në telefon.

```bash
npm install
```

Kopjo `.env.example` si `.env.local` dhe vendos URL-në dhe **Publishable key** nga Supabase. `.env.local` nuk shkon në git. Çelësi sekret nuk përdoret kurrë në aplikacion.

```bash
npx expo start
```

## Kontrollet

```bash
npx tsc --noEmit
npx expo lint
npm test
```

## Dokumentet

- [Ditari i testuesve](docs/TESTUESIT.md)
- [Paneli i sallonit: veçoritë, statistikat dhe kufizimet](docs/salon-management/PANELI_I_PLOTE.md)
- [Ekipi](EKIPI.md) · [Bisedat](BISEDAT.md) · [Harta](HARTA.md)

## Ekipi

Albatrit Alushaj ([@Albatriti](https://github.com/Albatriti)) dhe Leart Hyseni ([@Le4rt](https://github.com/Le4rt)). Asistenti: Agon Bajgora.

Pjesë të kodit, të SQL-së dhe të dokumentimit u shkruan me ndihmën e agjentëve AI.
