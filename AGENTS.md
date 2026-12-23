# Bellora (më parë FixIt): gjej dhe rezervo në beauty sallon

## Projekti (përmbledhje nga EKIPI.md, BISEDAT.md, HARTA.md)

**Puna e vetme:** klientja i sheh shërbimet e sallonit dhe rezervon një termin të lirë (flokë, grim, thonj, vetulla), direkt nga telefoni, pa Instagram dhe pa thirrje.

**Fokusi:** sipas këshillës së asistentit ("një zanat, një lokal i parë") aplikacioni është **ekskluzivisht për NJË beauty sallon**. Nuk ka listë salloneve dhe nuk ka mundësi për të shtuar sallone. Të dhënat e sallonit janë te `src/constants/salloni.ts` (emër prove derisa ta zgjedhim sallonin e vërtetë); shërbimet janë në tabelën `services`. Shërbimet shihen **pa llogari**; llogaria kërkohet vetëm për rezervim. Tabela `providers` nga java 5–6 nuk përdoret më nga aplikacioni.

- **Ekipi:** Albatrit Alushaj (ana e klientit) dhe Leart Hyseni (ana e ofruesit + admin). Asistenti: Agon Bajgora. Projekt studentor, testohet me **Expo Go**.
- **Përdoruesit:** klientet e sallonit, dhe pronari/stafi i sallonit (roli "salloni"). Kategoritë: **Flokë, Grim, Thonj, Vetulla & qerpikë**. Klientja zgjedh shërbimin, jo punonjësen. Çdo kategori ka orarin e vet (pa mbivendosje brenda kategorisë).
- **Problemi (nga bisedat me Flutura, Arianitin, Gentin):** rezervimi sot bëhet me Instagram, telefon ose duke shkuar direkt. Është i ngadaltë, çmimet dhe oraret e lira nuk janë publike dhe pritja është e gjatë. Njerëzit zgjedhin ofruesin sipas rekomandimeve, fotove të punës dhe vlerësimeve.
- **Rrjedha kryesore (4 ekrane):** Kreu (salloni + shërbimet, pa llogari) → Hyrja (vetëm nëse s'ka hyrë) → Rezervo → Terminet e mia. Shiriti poshtë: Kreu · Terminet · Profili.
- **Brenda:** login/regjistrim, rolet klient/salloni, kategoritë, kërkimi dhe filtri i shërbimeve sipas kategorisë, shërbime/çmime/orar, rezervimi pa mbivendosje (sipas kohëzgjatjes së shërbimit), pranimi/refuzimi nga salloni, anulimi. Ndërfaqja në shqip.
- **Jashtë (jo tani):** pagesa online, push notifications nga serveri (s'punojnë në Expo Go), GPS/harta, chat, gjuhë të tjera, zgjedhja e punonjëses, sallone të tjera, zanate të tjera. Vlerësimet, të preferuarit, fotot dhe paneli i adminit vijnë pas rrjedhës kryesore.

## Teknologjia dhe rregullat e projektit

- Expo SDK 58, Expo Router, TypeScript, `StyleSheet` (pa NativeWind).
- **Dizajni:** ngjyrat, fontet (Cormorant Garamond + Manrope), hapësirat (4–40) dhe rrezet janë te `src/theme/tokenat.ts`. Tema e errët / e çelët / e sistemit te `src/theme/Tema.tsx` (`useTema`, `krijoStilet`). Asnjë ekran nuk shkruan kod hex. Emri i aplikacionit dhe të dhënat e sallonit vetëm te `src/constants/salloni.ts`.
- **Supabase** për databazë (dhe më vonë autentikim). Klienti është te `src/lib/supabase.ts`, thirrjet te `src/data/api.ts`, skema SQL te `supabase/schema.sql`.
- Çelësat lexohen nga `.env.local` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Ky file **nuk** shkon në git. Modeli është te `.env.example`. **Asnjëherë** mos përdor `secret` / `service_role` key në aplikacion.
- Çdo gjë duhet të punojë në Expo Go: mos shto librari me kod nativ që Expo Go nuk i ka.
- Teksti në ndërfaqe është në shqip. Emrat e variablave mund të jenë në shqip (si në kodin ekzistues).
- Bëj commit pas çdo hapi të vogël.

---

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
