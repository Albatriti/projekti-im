# Salon management final audit

## PR #2 review stabilization

On backgrounding, the previous role check unmounted the owner routes. The owner stack now stays mounted for a previously verified owner while an opaque gate blocks the retained content and actions. Foregrounding revalidates membership. Explicit denial and invalid sessions discard the protected state, and abandoned requests cannot authorize a different account. Drafts live in memory and are lost if the operating system ends the process.

Older bookings now display a clearly labeled current price when the snapshot is absent and the authorized service price is visible. Zero prices count as valid. Analytics continue to use snapshots. Gallery selection and publishing are separate, and dismissing the picker has no upload side effect. The shared salon-information reader deduplicates refreshes and uses the current name across booking, profiles, sign-in and new reminders.

`20261222001000_public_hours_and_appointment_display.sql` adds a read-only public hours projection using the existing schedule engine and extends owner-only appointment price projections. No private schedule rows, customer data, or booking occupancy are added to the public response. RLS and owner RPC checks remain in force. Until this migration is approved and deployed, public hours show an unavailable state and owner price views can only display fields returned by the older contract. The shared project still requires a compatibility review. Migration `000000` is for a fresh database.

TypeScript, Expo lint, Android export and **102 Jest tests** passed, including mounted React lifecycle and gallery tests with mocked native inputs and Auth. Disposable PostgreSQL passed authorization, search, schedule, concurrency, catalog, Phase 9 and review checks. Those checks do not establish physical-device behavior for these fixes. The prior iPhone acceptance below predates them.

### Ritestim në iPhone të Leartit dhe Samsung të Albatritit

Përdorni `npx expo start --go --clear` dhe një mjedis prove të autorizuar. Testet e orarit publik dhe çmimit aktual në anën e pronarit kërkojnë migrimin `001000` në atë mjedis, me miratim të veçantë.

1. Te **Termin manual**, plotësoni emrin, datën dhe orën. Kaloni në një aplikacion tjetër dhe kthehuni. Duhet të hapet i njëjti formular me të njëjtat vlera pas verifikimit. Pa internet, formulari mbetet i fshehur deri sa **Provo përsëri** të verifikojë qasjen.
2. Te **Galeria**, hapni zgjedhësin e fotove me dhe pa leje të mëparshme. Anulimi kthen te Galeria pa ngarkuar asgjë. Zgjedhja shfaq parapamjen. Vetëm **Publiko foton** ngarkon një kopje.
3. Hapni një termin të vjetër dhe një të ri. I vjetri tregon **Çmimi aktual** nëse është i dukshëm. I riu tregon **Çmimi i rezervuar** edhe kur ndryshon çmimi i shërbimit. Kur mungojnë të dy, del **Çmimi i padisponueshëm**.
4. Ndryshoni emrin e sallonit në mjedisin e provës. Rihapni **Kreu**, **Profili**, rezervimin, detajet dhe konfirmimin. Emri i ri duhet të jetë i njëjtë. Ndryshoni një ditë javore dhe shtoni pushim ose mbyllje. Kreu dhe Profili duhet të dallojnë orarin javor nga përjashtimi i sotëm dhe kategoritë.
5. Me një llogari prove të autorizuar, hiqni rolin e pronarit ndërsa aplikacioni është në sfond. Pas kthimit, paneli dhe drafti nuk duhet të jenë të arritshëm. Provojeni edhe pas daljes nga llogaria dhe hyrjes si kliente.
6. Si kliente, krijoni një termin dhe kontrolloni pritjen. Si pronar, miratojeni. Numri në pritje duhet të ulet, ndërsa klientja duhet të shohë statusin e ri dhe njoftimin.

## Physical iPhone results

Leart reported that Expo Go on a physical iPhone verified owner identification, access to salon management and all five owner tabs. All 11 steps of the customer-to-owner booking workflow passed, including appointment creation, owner approval, pending-count update, customer status synchronization and notification receipt. The test used the independent Supabase project `zmhbnvkkrsztwseonqer`. The current UI was accepted and visual improvements were deferred.

Physical verification is limited to that run. Gallery uploads, rescheduling, waitlist matching, direct-link denial, native background and reconnect behavior, device session expiry, and physical Android remain unverified. Hosted and automated evidence for those areas is recorded separately.



## Verification and limits

| Area | Evidence |
| --- | --- |
| Owner access, revoked membership, deep links, session changes | PostgreSQL role and RLS regression and Jest route and session coverage. Physical owner identification and access passed on iPhone. Deep-link denial and device session expiry remain pending. |
| Dashboard, decisions, calendar, working hours and manual bookings | Previously verified on the independent hosted project with synthetic accounts. Local scheduling regression covers blocked slots and overlap protection. |
| Services, gallery and historical snapshots | Previously verified on independent hosted PostgREST and Storage. Local regression covers price preservation and gallery permissions. |
| Customer analytics, notifications and Realtime | Previously verified recipient isolation and Realtime reconnection on the independent project. Local tests cover cleanup and catch-up. Physical background and foreground behavior is pending. |
| Alternatives, rescheduling and waitlist | Disposable PostgreSQL covers unavailable slots, stale updates, waitlist isolation, preserved booking history and customer notification. Independent hosted Auth and PostgREST verified ranked alternatives, waitlist matching, organizer authorization, one winner in a concurrent reschedule, and atomic overlap rejection. |
| Business insights | Existing popularity, booking peaks and returning-customer totals are available over selected dates. New cancellation-hour and underused-hour metrics are descriptive. They use the current configured hours and capacity to estimate prior periods. A returning-customer time series and automatic schedule recommendations are outside this implementation. |

The new private tables enable RLS and grant no direct client access. New privileged functions pin an empty search path and scope reads and writes by salon membership or customer identity. The public alternatives API returns slot times. Appointment moves share the schedule lock with booking operations and preserve the original duration and price. The waitlist never creates a booking and does not send automatic alerts. Availability suggestions can become stale, so the final write validates the slot again.

Authenticated synthetic sessions on independent project `zmhbnvkkrsztwseonqer` verified online owner and customer notifications, recipient isolation, and reconnect catch-up by refetching the updated booking and inbox. Physical iPhone notification receipt passed during the booking workflow. Native background behavior remains pending. The original hosted schema has never been compared to this rollout.

## Dependency technical debt

A fresh `npm audit --json` on the existing dependency tree reported **48 entries** (1 critical, 20 high, 27 moderate). The critical entry was `cross-spawn`. High entries include `expo`, `expo-splash-screen`, `jest-expo`, `jsdom`, `plist`, `terser`, and `ws`. The total includes dependency-chain entries and does not establish reachability in the mobile runtime. Expo Doctor passed 19 of 20 checks. Doctor and `expo install --check` flagged the eight SDK 58 mismatches below. The dependency versions were kept pinned.



| Package | Installed | Expected by Expo |
| --- | --- | --- |
| @expo/ui | 58.1.2 | ~58.2.1 |
| expo | 58.1.3 | ~58.1.5 |
| expo-linking | 58.0.17 | ~58.0.18 |
| expo-notifications | 58.1.11 | ~58.1.12 |
| expo-router | 58.1.0 | ~58.1.2 |
| expo-splash-screen | 58.0.15 | ~58.0.16 |
| react-native-worklets | 0.13.0 | 0.13.3 |
| jest-expo | 58.0.16 | ~58.0.18 |

The package manifest and lockfile retain the current versions. The minor UI update and native runtime changes need device coverage of shared customer screens. The bundle export alone cannot establish native compatibility.


## Database rollout

For a fresh independent database, run migrations `20261222000000` through `20261222000900` in filename order. The approved dry run on `fixit-leart-dev` (`zmhbnvkkrsztwseonqer`) listed only `20261222000900_smart_operations.sql`. It was applied and all ten local versions match remote history. See the [independent project runbook](INDEPENDENT_SUPABASE.md).

Hosted checks used existing synthetic accounts. Test bookings were cancelled, temporary schedule rules removed and the waitlist entry closed. Historical test records remain.

## Physical Expo Go checklist

From the repository root run "npm ci" and "npx expo start --go --clear". Use only the owner and two customer credentials in the ignored repository-root file .env.synthetic-test.local. Expo loads .env.local for the independent project connection.

1. Verify that the ignored mobile environment points to `zmhbnvkkrsztwseonqer`. On a phone with a compatible Expo Go build, use the same network as Metro, run `npx expo start --go`, and scan its QR code.
2. Open an owner deep link while signed out, then as a synthetic customer. Confirm denial. Sign in as the synthetic owner and check dashboard, calendar, manual bookings, catalog and gallery. Sign out and repeat the deep-link check.
3. Book as one synthetic customer. Verify pending count and run confirmation, rejection, cancellation and completion on separate eligible appointments. Check customer status and inbox after each change. Verify another customer cannot see the appointment or inbox item.
4. After Phase 9 rollout, open a fully booked date and request alternatives and waitlist. Open a matching slot as owner. Check waitlist visibility, then reschedule a future appointment and verify the original duration, customer notification and updated date.
5. Toggle airplane mode while viewing appointments. Check error and retry behavior, reconnect catch-up, and notification links after backgrounding and reopening. Check empty states using the second synthetic account.

## Proposed Git handoff

- `feat(db): add smart scheduling and waitlist operations` — migration and PostgreSQL regression.
- `feat(salon): add rescheduling, alternatives, waitlist and schedule insights` — app integration and route coverage.
- `docs(salon): record final verification and presentation guide` — progress, audit, Expo Go and Albanian presentation.

Draft PR title — Complete salon management with smart scheduling and final verification

Draft PR body — Adds ranked availability, atomic owner rescheduling, scoped waitlists and deterministic scheduling insights. Includes the Phase 9 migration, PostgreSQL assertions, verification evidence and the Expo Go and presentation guides. Phase 9 was verified on the independent project. The reported iPhone booking workflow passed. Broader physical coverage and SDK 58 dependency alignment remain open.
