# Salon management progress

## Phases 4 and 5 verified on the independent project

- The dry run on `fixit-leart-dev` (`zmhbnvkkrsztwseonqer`) listed only dashboard migration `20261222000400` and scheduling migration `20261222000500`. Both were applied and confirmed in remote migration history. The original project was excluded.
- Hosted checks compared daily dashboard totals, timeline and global pending count against appointment rows. Guest and customer sessions were denied access to owner operations. The exception and break rules appeared in the calendar and changed public slots. An explicit block removed its slot and the existing customer booking payload returned `PT422`.
- A manual booking appeared in owner search and calendar. Its private note remained inaccessible to customers. A same-category overlap returned `23P01` and a booking in another category succeeded at the same time. In the hosted concurrent request, the booking committed and the conflicting block returned `PT409`. The new customer booking was pending with the caller's UID and updated the dashboard count.
- A synthetic past confirmed appointment was completed. Duplicate and future completion returned `PT409`. The customer could still read the original confirmed status with the completion timestamp.
- TypeScript, uncached Expo lint and 71 Jest tests passed again. The local PostgreSQL races previously passed in both orders, and Android export passed. Follow the [device checklist](INTEGRATION_CONTRACT.md#expo-go-for-phases-45) for physical Expo Go and native links. These hosted tests used synthetic sessions through PostgREST.

## Phases 4 and 5 implementation notes

- The protected owner workspace has five tabs with a database pending badge. The dashboard uses salon-day database totals, the next confirmed visit, today's timeline, recent pending requests and links to the operational screens. Shërbimet displays the real catalog. Më shumë includes hours, blocks, profile and logout and marks future sections unavailable.
- The day and week calendar shows real bookings, status, service/category filters, working and available intervals, and blocks or breaks. Owners can edit weekly hours, category overrides, exceptional openings, holidays and block intervals. Manual bookings store a display name and optional private note without creating an Auth user. Confirmed visits can be completed after their end time. Completion is recorded separately from the four customer status values.
- The development timezone is Europe/Belgrade. An app on the scheduling version requests server-calculated slots. The existing booking payload is preserved, and the app falls back to its prior availability calculation only when the new RPC is absent. Existing customer navigation is preserved.
- TypeScript, Expo lint with a fresh cache, 71 Jest tests and Android export passed. Disposable PostgreSQL passed the earlier authorization/search suites and the new dashboard/schedule assertions. Two concurrent SQL tests showed the second operation waited and received PT422 when a block won, or PT409 when a booking won. A read-only check on the independent hosted project returned 200 for the catalog and 404 for the new availability RPC.
- Native deep links and physical Expo Go remain unverified. The calendar has day and week views. Catalog edits, monthly overview and the later owner features are deferred.


## Hosted independent project verified

- The Supabase CLI linked to `fixit-leart-dev` (`zmhbnvkkrsztwseonqer`). The dry run listed exactly the four approved files. Remote history now matches local versions `20261222000000`, `20261222000100`, `20261222000200` and `20261222000300`. The original project `eausftxwlzscadpklvuj` was outside the rollout.
- Created a synthetic owner and two synthetic customers through Supabase Auth Admin with confirmation preset, verified password sign-in for all three, and provisioned only the designated owner. The seed created five appointments covering all four statuses. Test sign-in details are in the ignored `.env.synthetic-test.local`. The admin key was used transiently for account provisioning and is absent from the app configuration.
- Hosted PostgREST verified public catalog access with four categories and 14 services, owner membership, isolation for both customer sessions, and denial of owner operations to guests and customers. The owner read, customer-name search and minimal projection passed. A normal customer booking succeeded and a same-category overlap returned `23P01`.
- One confirmation and one rejection committed. Two concurrent rejection requests produced one success and one `PT409`. A second decision on the confirmed appointment also returned `PT409`. The pending count moved `2 → 3 → 2 → 1`. Each customer saw their updated appointment on refetch, the rejected interval reopened, and the confirmed interval stayed occupied.
- TypeScript, Expo lint and 69 Jest tests passed. The hosted checks exercised Auth and PostgREST with real synthetic sessions. Physical navigation, deep links, customer registration with email confirmation, and customer status refresh in the native UI have not been exercised. Follow the [Expo Go checklist](INDEPENDENT_SUPABASE.md#physical-expo-go-smoke-test).


## Phase 3.1 complete locally

- The owner list and detail now show the current profile display name, when available. Detail shows the stored appointment creation timestamp. The list can sort on creation time or appointment time in either direction. The database applies the name/service search and status, date and category filters across the full authorized dataset before cursor paging.
- Migration `20261222000300_salon_appointment_search.sql` adds the protected search/read and reusable salon-wide pending count RPC. The count reloads when returning from a decision and on pull-to-refresh. The projection excludes contact data, customer identifiers and private decision reasons. The appointment schema has no booked-price history or customer notes. See the integration contract for the smallest future changes.
- TypeScript, Expo lint and all 69 Jest tests passed. The 68 prior scenarios were retained or updated for server-backed filtering and pagination. In disposable PostgreSQL 18, the Phase 2 suite passed again and the Phase 3.1 suite paged through 105 appointments, found a name outside the first page, denied guest, customer and revoked-owner access, and verified the count after both decisions. The customer-side app was not edited.
- GitHub CLI authenticated as `Le4rt`. The repository API confirmed read and write permissions. No push was used for verification.
- Hosted migrations remain pending. An authorized schema snapshot, approved test rollout, PostgREST verification and physical Expo Go smoke test are still required before the dashboard. Follow the [test rollout](INTEGRATION_CONTRACT.md#authorized-test-rollout).


## Phase 3 completed locally

- The protected `/salloni/menaxhimi` list and `/salloni/termini/[id]` detail use `terminet_e_sallonit` and `vendos_per_terminin`. The list supports pull-to-refresh, cursor pages of up to 50, service search, all four statuses, date and category filters, and appointment-time ordering. Filters and count operate on loaded pages, as labeled in the app. Dates and times use the device timezone, consistent with the customer app.
- Detail uses the authorized service, category, start, end, computed duration and status. The current RPC excludes customer name, IDs, contact details, booked price, notes and creation date. Available category names come from the public catalog. Status badges and controls reuse the existing theme, input and button components.
- A pending request can be confirmed after viewing a summary or rejected in an Albanian bottom sheet. Rejection requires one of four presets, with an optional explanation, stored privately by the existing RPC. Success feedback follows a successful RPC. `PT409` reloads the current status, and access errors trigger role re-verification. The detail reloads after a decision and the list and pending count reload when it regains focus.
- TypeScript, Expo lint, Android export and 68 Jest tests passed, including the previous 55. Screen-state, navigation and RPC tests use mocks. The Phase 2 authorization and decision fixture also passed again in a disposable PostgreSQL 18 database. Host RPC behavior, native navigation and the cross-account customer refresh need an authorized end-to-end run.
- No hosted schema snapshot was available. Hosted SQL and the customer app remain as they were in Phase 2.

### Demonstration with synthetic accounts

1. In an authorized test project, compare a read-only schema snapshot with the two existing migrations and obtain explicit approval for test migration application. Provision a synthetic owner using the private membership described in [architecture](ARCHITECTURE.md). Use a separate synthetic customer to create two future requests.
2. In Expo Go open `/salloni`, sign in as the owner and select **Hap zonën e pronarit**. Open one pending request, review the summary and confirm. Open the second and reject it with a preset and optional explanation. Show the resulting statuses and the reduced pending count after returning to the list.
3. On the customer's device, refocus or pull to refresh the existing appointments screen. Verify confirmation, rejection and that the rejected time is available. Try the owner list/detail URLs signed out and as a customer. Check expired and revoked sessions, and repeat a decision from two sessions to demonstrate stale-status handling.


## Phase 2 complete locally

- Implemented a private UID-based membership, a protected owner landing and three Supabase RPCs for identity, appointment reads and decisions. The customer appointment query explicitly filters by its session UID.
- Prepared `20261222000100_salon_owner_authorization.sql` and `20261222000200_customer_cancellation_permissions.sql`, in that order. The first adds private tables and locked-down RPCs. The second restricts existing customer cancellation. Both were applied to disposable local PostgreSQL 18.0 with synthetic identities. No hosted SQL was run.
- The configured project's public Auth health endpoint returned HTTP 200. This establishes connectivity only. No authorized hosted catalog snapshot was available. The settings file remains ignored and GitHub CLI still reports an invalid `Le4rt` token.
- TypeScript, Expo lint and Android export passed. The generated Android bundle contains the new role RPC call. Jest passed 55 tests in 5 suites, including all original 39. New mocks cover auth/signup behavior, explicit customer scoping, missing/invalid/expired role responses, offline denial and protected route registration. A physical device must still test routing and Auth end to end.
- `supabase/tests/phase2_fixture.sql` reconstructs historical SQL on a fresh standalone database named `fixit_phase2_test` and supplies a minimal synthetic Auth fixture. Then `supabase/tests/phase2_authorization.sql` checks PostgreSQL privileges, RLS, escalation denial, revocation, transitions, cancellation compatibility and availability and rolls back its data. Both ran successfully. Run them in that order with `psql -X -f` using explicit disposable localhost connection parameters. A separate two-session test proved one commit, one `PT409` and one decision record for simultaneous confirm and reject. Standalone PostgreSQL does not verify hosted PostgREST, JWT issuance or physical Expo Go behavior.
- The next handoff is an authorized schema comparison and controlled test rollout, followed by the owner request list/detail and confirm/reject UI. Read [the integration contract](INTEGRATION_CONTRACT.md) before changing customer behavior. No approval or coordination with Albatriti is recorded.


## Phase 1 complete

- Reviewed the clean `leart/salon-management` checkout at `b83a279`. The cached `origin/main` and `origin/albatrit/vazhdimi` also point there. Cached `origin/albatrit/customer-experience` is at `9f2947c`. Local `main` is 61 commits behind cached `origin/main`. Remote refs were not refreshed during analysis. Recheck drift before implementing with special attention to shared files in the integration contract.
- Reviewed route tree, components, state, API, auth, theme, scripts, checks and all tracked Supabase SQL. Recorded [architecture](ARCHITECTURE.md), [implementation plan](IMPLEMENTATION_PLAN.md) and [customer integration boundaries](INTEGRATION_CONTRACT.md).
- Reused the setup phase's successful npm install, Metro Android bundle and 39/39 Jest result. Phase 1 rechecked TypeScript and ESLint successfully. No device run or database test was performed in this phase.
- An ignored `.env.local` is now present with nonempty entries for `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Values, validity and target project are unverified. The optional `EXPO_PUBLIC_OFFLINE` entry is absent from that file.
- This phase adds only the four planning Markdown files. Feature implementation, migration application and live DB verification are pending. No shared decisions have been approved or coordinated.

## Open decisions and external checks

| Who | What is needed |
|---|---|
| Leart | Approve the Priority 1 slice. Confirm which account is provisioned, who can grant/revoke ownership, which customer fields the owner needs and whether to capture rejection reasons. |
| Leart / Albatriti | Identify an authorized non-production test project and obtain a redacted schema/catalog snapshot. Verify grants, policies, RPCs, indexes, constraints, Auth settings, relevant publication/buckets and deployed client compatibility. Verify the required app settings target the intended test project. |
| Albatriti | Agree on customer query scope, transition/cancellation rules, phased booking write-boundary rollout and focus/pull-refresh synchronization before shared edits. |
| Salon / Leart | Verify actual timezone, weekly hours, per-category staffing/capacity, any shared resources and cutoffs before scheduling changes. Existing values are demo defaults. |
| Leart | GitHub CLI last reported an invalid token during setup and write access was unverified. Recheck before remote collaboration. Run the first device smoke test with Expo Go and synthetic accounts in the safe environment. |

## Resume point

Await Leart's approval. Start with the schema comparison and protected owner request workflow described in [Priority 1](IMPLEMENTATION_PLAN.md#1-owner-request-decisions).
