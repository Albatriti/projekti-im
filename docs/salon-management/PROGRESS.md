# Salon management progress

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
