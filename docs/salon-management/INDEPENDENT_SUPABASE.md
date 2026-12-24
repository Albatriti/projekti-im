# Independent Supabase development project

The independent project reference supplied by Leart is `zmhbnvkkrsztwseonqer`. The original project `eausftxwlzscadpklvuj` is excluded from this rollout. This setup uses checked-in definitions and synthetic data. The original hosted schema and data were not inspected.

## Configure Expo

- Keep the original settings in the ignored `.env.teammate-backup.local`. Put the independent project URL and dashboard publishable key in the ignored staging file `.env.independent.local`. Check the URL hostname is exactly `zmhbnvkkrsztwseonqer.supabase.co`. A read-only GET to `/auth/v1/health` with the matching publishable key must succeed before promoting the staged file to `.env.local`.
- Keep database passwords, secret keys and service-role credentials out of Expo, Git, chat and command output. Restart Metro after switching. Confirm `git check-ignore .env.local .env.independent.local .env.teammate-backup.local` lists all three paths. [Expo environment setup](https://docs.expo.dev/guides/using-supabase/)

## Apply only after explicit approval

1. Verify the project reference in the dashboard and the CLI link, and confirm the database has no FixIt tables or migration history. Run the following commands from the repository root with your Supabase administrator login. The CLI can manage a hosted project without a local Docker stack. Inspect the dry-run list before applying. Stop if an expected version is missing or any unexpected migration appears. [Supabase CLI database push](https://supabase.com/docs/reference/cli/supabase-db-push)
2. The expected order is `20261222000000_fresh_salon_baseline.sql`, `20261222000100_salon_owner_authorization.sql`, `20261222000200_customer_cancellation_permissions.sql`, and `20261222000300_salon_appointment_search.sql`.

```bash
npx supabase login
npx supabase link --project-ref zmhbnvkkrsztwseonqer
test "$(cat supabase/.temp/project-ref)" = "zmhbnvkkrsztwseonqer" || exit 1
npx supabase db push --remote --dry-run
# After approving the exact list and rechecking the target:
test "$(cat supabase/.temp/project-ref)" = "zmhbnvkkrsztwseonqer" || exit 1
npx supabase db push --remote --yes
npx supabase migration list --remote
```

The baseline uses the managed Supabase Auth schema and roles. It creates the four salon categories and the checked-in services, then the J7–J9 appointment, profile and favorite definitions in dependency order. It includes `btree_gist`, the category trigger, overlap exclusion constraint, RLS grants and policies, `oraret_e_zena` and self-account deletion. The later versions add owner membership, atomic decisions, cancellation restrictions, and owner search and counts. The baseline omits the unused legacy `providers` table and the historical demo-account/DELETE scripts. No app dependency on Storage buckets or a Realtime publication was found. Neither is required for this workflow. Do not apply the new baseline to an existing FixIt installation without reconciling its schema and migration history.

## Synthetic seed and smoke test

1. After approval, use only this project's Auth dashboard to create three separate synthetic users, with distinct email addresses under your control and test-only passwords. Record their generated UUIDs locally. Alternatively register and confirm the test accounts through the app. Use the owner UUID and the two customer UUIDs in `supabase/tests/seed_independent_dev.sql`. Run it on the verified development connection only, with psql variables `owner_uid`, `customer_a_uid` and `customer_b_uid`. Enter any required database password at the prompt. The seed is transactional, expects an empty app dataset, and produces two pending rows and one row each for confirmed, rejected and cancelled. Fixture statuses are examples. Exercise the real decision RPCs on pending requests.
2. Run `npx expo start --go` on the development config and scan the QR code on a physical device on the same network. Open the app normally as each customer. For the owner entry use `exp://<Metro-host>:<port>/--/salloni` after onboarding. Sign in and open the owner area. Test the list and detail deep links as a guest and as a customer first to confirm access is denied.
3. Register or sign into both customers and check that each sees only their own appointments. Have Customer A book an open future slot. Try the same slot and category from Customer B and verify that only one active booking persists.
4. As the owner, search by the customer's profile display name and review the unfiltered pending count. Confirm one pending request and reject the other. Refresh the owner list and each customer list. Verify statuses, the lower pending count, and that the rejected slot is available again. Test simultaneous decisions from two sessions and verify the second sees a conflict. Record the target reference, migration versions, device, and each outcome.
5. The app is the PostgREST smoke test for these operations. Confirm service read, customer appointment creation and self-scoped reads, and owner identity, search, count and decision RPCs work using actual synthetic sessions. Verify that a customer session cannot invoke owner reads or writes. Build or Metro success alone does not establish these results.

## Verification status

The independent Auth endpoint returned HTTP 200 with the project publishable key. Expo points to `zmhbnvkkrsztwseonqer`. The four reviewed migration versions are confirmed in hosted history. The baseline and owner SQL had also passed on disposable PostgreSQL 18 before rollout.

Three synthetic users signed in successfully. The hosted fixture initially held two pending, one confirmed, one rejected and one cancelled appointment. The hosted smoke test created one more request, confirmed one and rejected another. The final fixture has one pending, two confirmed, two rejected and one cancelled. It demonstrated customer-scoped reads, owner authorization and search, overlap protection, stale and concurrent decision handling, a reopened slot and customer status refetch through PostgREST. TypeScript, Expo lint and all 69 Jest tests passed.

## Physical Expo Go smoke test

1. Open the FixIt repository and run `npx expo start --go`. On a physical phone with an Expo Go build compatible with SDK 58, join the same network as Metro and scan its QR code. Finish onboarding. Use the credentials in the ignored `.env.synthetic-test.local` file locally. The owner and both customers are already confirmed. [Expo Go downloads](https://expo.dev/go)
2. Start as a guest. Open `exp://<Metro-host>:<port>/--/salloni/menaxhimi` and a detail deep link under `/salloni/termini/<id>`. Verify they lead to the access screen and show no appointment data. Sign in as Customer A and repeat. Confirm the customer can see only their own appointments.
3. From separate customer sessions, create two future requests. Use unoccupied slots shown in the booking screen. For the overlap check, open the same category and slot on two devices before either submits. Submit one then try the stale selection on the other. Switch back to the owner's session and open `exp://<Metro-host>:<port>/--/salloni`. Verify the list, name search, detail view and pending badge.
4. Confirm one request and reject the other in the owner UI. Return to the list and verify the pending count drops after each decision. On each customer's session, refocus or pull to refresh **Terminet**, verify the new status and check that the rejected slot can be selected. An existing fixture request remains pending if you want to inspect a detail screen before creating more requests.
5. Record the device, role, and outcomes. If verifying public registration too, use a separate test email you control and follow the project's email confirmation flow. The seeded accounts were created through Auth Admin, so that flow is a separate test.
