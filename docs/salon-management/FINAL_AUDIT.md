# Salon management final audit

## Verification and limits

| Area | Evidence |
| --- | --- |
| Owner access, revoked membership, deep links, session changes | PostgreSQL role and RLS regression and Jest route and session coverage. Physical navigation and device session expiry are pending. |
| Dashboard, decisions, calendar, working hours and manual bookings | Previously verified on the independent hosted project with synthetic accounts. Local scheduling regression covers blocked slots and overlap protection. |
| Services, gallery and historical snapshots | Previously verified on independent hosted PostgREST and Storage. Local regression covers price preservation and gallery permissions. |
| Customer analytics, notifications and Realtime | Previously verified recipient isolation and Realtime reconnection on the independent project. Local tests cover cleanup and catch-up. Physical background and foreground behavior is pending. |
| Alternatives, rescheduling and waitlist | Disposable PostgreSQL covers unavailable slots, stale updates, waitlist isolation, preserved booking history and customer notification. Independent hosted Auth and PostgREST verified ranked alternatives, waitlist matching, organizer authorization, one winner in a concurrent reschedule, and atomic overlap rejection. |
| Business insights | Existing popularity, booking peaks and returning-customer totals are available over selected dates. New cancellation-hour and underused-hour metrics are descriptive. They use the current configured hours and capacity to estimate prior periods. A returning-customer time series and automatic schedule recommendations are outside this implementation. |

The new private tables enable RLS and grant no direct client access. New privileged functions pin an empty search path and scope reads and writes by salon membership or customer identity. The public alternatives API returns slot times. Appointment moves share the schedule lock with booking operations and preserve the original duration and price. The waitlist never creates a booking and does not send automatic alerts. Availability suggestions can become stale, so the final write validates the slot again.

Authenticated synthetic sessions on independent project `zmhbnvkkrsztwseonqer` verified online owner and customer notifications, recipient isolation, and reconnect catch-up by refetching the updated booking and inbox. Physical Expo Go and native background behavior remain pending. The original hosted schema has never been compared to this rollout.

Expo Doctor passed 19 of 20 checks. Both Doctor and `expo install --check` flagged eight version mismatches in the existing SDK 58 dependency set. Android export passed with the existing lockfile. The credential scan covered all 21 changed or new files and found zero matches against credential patterns and local secret values. The environment files are Git-ignored.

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

1. Verify that the ignored mobile environment points to `zmhbnvkkrsztwseonqer`. On a physical Android phone with a compatible Expo Go build, use the same network as Metro, run `npx expo start --go`, and scan its QR code.
2. Open an owner deep link while signed out, then as a synthetic customer. Confirm denial. Sign in as the synthetic owner and check dashboard, calendar, manual bookings, catalog and gallery. Sign out and repeat the deep-link check.
3. Book as one synthetic customer. Verify pending count and run confirmation, rejection, cancellation and completion on separate eligible appointments. Check customer status and inbox after each change. Verify another customer cannot see the appointment or inbox item.
4. After Phase 9 rollout, open a fully booked date and request alternatives and waitlist. Open a matching slot as owner. Check waitlist visibility, then reschedule a future appointment and verify the original duration, customer notification and updated date.
5. Toggle airplane mode while viewing appointments. Check error and retry behavior, reconnect catch-up, and notification links after backgrounding and reopening. Check empty states using the second synthetic account.

## Proposed Git handoff

- `feat(db): add smart scheduling and waitlist operations` — migration and PostgreSQL regression.
- `feat(salon): add rescheduling, alternatives, waitlist and schedule insights` — app integration and route coverage.
- `docs(salon): record final verification and presentation guide` — progress, audit, Expo Go and Albanian presentation.

Draft PR title — Complete salon management with smart scheduling and final verification

Draft PR body — Adds ranked availability, atomic owner rescheduling, scoped waitlists and deterministic scheduling insights. Includes the Phase 9 migration, PostgreSQL assertions, verification evidence and the Expo Go and presentation guides. Phase 9 was verified on the independent project. Physical Expo Go confirmation and the SDK 58 dependency compatibility check remain open.
