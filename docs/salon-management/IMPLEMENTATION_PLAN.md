# Salon management implementation plan

## Phase 3 handoff

The appointment request list, detail and confirm/reject interface are complete locally. The next milestone is hosted test-project validation of the full owner-to-customer workflow, followed by the daily operations dashboard and calendar. Bring the verified salon timezone and capacity rules into that next implementation slice. See the [Phase 3 demonstration](PROGRESS.md#demonstration-with-synthetic-accounts) for exact integration steps.


## Phase 2 handoff

Owner role checks, protected landing, bounded owner read and atomic decision RPCs are implemented locally. Use the verification and provisioning details in [architecture](ARCHITECTURE.md) and [progress](PROGRESS.md). The remainder of Priority 1 is the next implementation phase.

1. Compare an authorized read-only schema snapshot with the migrations, including appointment grants/policies, functions, constraints and table ownership. Get explicit approval for a disposable hosted test project and migration application. Use synthetic accounts and check real PostgREST/Auth behavior, role revocation, and physical Expo Go deep links.
2. Wire the protected owner list and appointment detail to `terminet_e_sallonit` with a cursor and stable ordering. Use `vendos_per_terminin` for confirm/reject, surface `PT409` and refetch. Keep contact fields and customer-visible rejection reasons out until agreed.
3. Demonstrate confirm and reject from two separate test accounts, including customer focus refresh/reminder reconciliation and rejection freeing the slot. Complete customer cancellation conflict feedback and any approved shared data-contract changes before daily operations.


These are proposed implementation slices. Each builds on the prior slice. Review [architecture](ARCHITECTURE.md) and the [customer integration contract](INTEGRATION_CONTRACT.md) before editing shared files. Use an authorized isolated project with synthetic data for the database tests and a physical Expo Go device for runtime checks.

## 1. Owner request decisions

**Objective and dependencies.** Ship the complete customer request → owner detail → confirm or reject → customer sees the new status workflow. Requires Leart's approval, verified database grants/policies in a safe environment, owner provisioning and Albatriti's agreement on the shared write/read contracts.

**Files and database.** Proposed `src/app/salloni/{_layout,index,termini/[id]}.tsx`, `src/components/salloni/**`, `src/data/salloni.ts`, `src/lib/salloni/**` and owner tests. Coordinate the root stack, session integration, any affected `api.ts` contracts and reviewed additive SQL under `supabase/`. Introduce server-managed owner membership, a role check for navigation, scoped list/detail and atomic transition endpoints. Keep the four existing statuses and category constraint. Define a compatible plan to restrict customer cancellation and enforce booking invariants at the DB boundary. Preserve valid old clients during rollout or arrange a coordinated cutover.

**Acceptance and tests.** Guest/customer cold and warm deep links never render owner data. An owner sees real pending requests and can view the date, service and permitted contact fields. Both buttons commit once on eligible rows and the customer sees the result on focus/pull refresh. A rejected interval becomes bookable and confirmed remains occupied. UI covers loading, empty, error/retry, conflict, submission and revoked states. Test independent guest, two customers, owner and revoked owner identities, cross-account reads, self-promotion prevention, direct writes, terminal transitions and concurrent confirm/reject/cancel. Check same-category conflict, adjacent ranges, cross-category booking, account switching, customer reminders and physical Expo Go.

**Decisions and risks.** Confirm owner provision/revoke process, owner entry UX, permitted customer fields, pending expiry, and whether rejection reasons are needed. Decide cancellation cutoff if different from current future-only UI. Coordinate explicit self-scoping if owner read policies change, and confirm existing sessions and bookings remain valid.

## 2. Daily operations

**Objective and dependencies.** Add owner navigation, a dashboard with database-backed daily counts, a calendar, manual appointments, business and category schedules, breaks/blocked time, service management, completion and owner cancellation. Requires the secure write boundary and verified salon timezone, hours, capacity and business rules.

**Files and database.** Extend owner routes/components/data and tests for dashboard, calendar, schedule and services. Coordinate `koha.ts`, `constants/salloni.ts`, availability RPC, customer status consumers and catalog queries. Propose persisted weekly hours, overrides and blocked intervals after the rules are agreed. Define server validation for manual creation, completion and cancellation, and a non-destructive service archival/history policy. For blocks and bookings, use a common concurrency boundary so simultaneous writes cannot admit a booking into a block. Establish how changes to service prices, categories and durations affect existing appointments. Model manual appointments explicitly if walk-ins do not have an Auth user; the current customer FK is mandatory.

**Acceptance and tests.** Dashboard groups verified statuses by salon-local date. Calendar and public availability agree on overlaps, closure and blocks. Manual and customer bookings share capacity checks. Existing visits stay readable through catalog and schedule changes. Test different device zones, DST, closing boundary, concurrent booking/block edits, legacy rows and every allowed/denied completion or cancellation transition.

**Decisions and risks.** Verify IANA timezone, actual hours and category capacities, shared staff constraints, closures, manual appointment identity/contact, archival semantics, completion rules and handling booked appointments affected by closures. Plan status rollout with Albatriti before DB changes.

## 3. Extended management

**Objective and dependencies.** Add appointment-linked customer management, consented gallery and salon settings, analytics/charts, Realtime refresh and in-app notifications. Requires verified retention policy, role provisioning, schedule semantics and a compatible Expo Go design.

**Files and database.** Extend owner features and tests. Coordinate customer refresh hooks, notification handlers, salon info consumers, and the current `constants/salloni.ts`. Propose minimal customer projections, scoped Storage metadata and object policies, owner-editable salon settings, aggregate read endpoints and a per-recipient event/inbox model. Publish only necessary authenticated events after authorization review. Keep authoritative reads under RLS and make event processing idempotent.

**Acceptance and tests.** Approved data is visible only to its intended user or authorized owner, public gallery only displays approved media, chart counts reconcile against daily stats and reconnect refetch repairs stale state. Test role revocation, object reads/writes and orphan cleanup, permission denial, event replay, deduplication, late reconnect, logout and deletion/retention. Test notification copy without contact details.

**Decisions and risks.** Agree photo consent/publication and deletion, contact retention/access, public settings and notification triggers. Confirm whether notifications are in-app only plus local reminders. Verify package compatibility before adding dependencies.

## 4. Scheduling improvements

**Objective and dependencies.** Add smarter slot suggestions, rescheduling proposals, a waiting list, daily summaries and explainable business insights. Depends on verified scheduling, history, notifications and aggregation.

**Files and database.** Extend owner feature files and tests. Coordinate new proposal/waiting-list customer interactions, availability and notification contracts. Propose expiring persisted offers and proposals, transactional rescheduling with status and conflict checks, and daily aggregates. Keep suggestion rules deterministic and explainable, using salon-local time and authoritative capacity. Avoid external AI services.

**Acceptance and tests.** Suggestions obey schedules and block rules. Proposals expire or resolve once, and the original booking survives failed rescheduling. Wait-list ordering and consent rules hold under concurrency. Summaries reconcile with underlying counts and explain their calculation. Test expiry, simultaneous acceptance, constraint conflicts, retries, date boundaries, privacy and old-client behavior.

**Decisions and risks.** Agree proposal hold behavior, waiting-list priority, expiry and consent, follow-up channels, summary scope and insight definitions. Any new status or public data shape requires a coordinated rollout.

## Recommended next work after approval

Start Priority 1 with a read-only catalog/schema comparison, then implement and test owner membership plus a scoped read and atomic confirm/reject on synthetic accounts. Wire the protected owner request list/detail only after database tests prove the role boundary. Demonstrate one confirmed and one rejected request in the existing customer list via refresh before starting dashboard work.
