# Provider Earnings Summary

## Overview

The Provider Dashboard now shows selected-period net earnings, gross service value, recorded platform fees, daily/weekly/monthly earnings, and settlement cards. Today, This Week, This Month, and This Year filters update the selected-period total and breakdown. The daily/weekly/monthly cards remain fixed period rollups.

## Calculation rules

- Earnings come only from completed bookings assigned to the active technician ID. Each booking ID is counted once.
- Completion time uses the last valid `COMPLETED` timeline timestamp, with `updatedAt` as fallback. Date periods use the browser's local calendar and weeks start Monday.
- Gross service value is `standardServiceCharge + sparePartsCost`.
- Provider net follows the existing store completion credit rule: `standardServiceCharge + round(sparePartsCost * 10%)`. This formula is shared by the store's completion update and the dashboard calculation.
- Recorded platform fees sum `pricing.platformFee` separately. No commission settlement/rate is stored, so the UI does not invent a commission figure.
- Payment transactions and payout state do not exist. Pending Earnings, Paid Earnings, and Available Balance therefore display “Not tracked”. The legacy seeded `technician.weeklyEarnings` field is no longer displayed or used by this section.

## API, authentication, and charting

No API or database changes were added. The component uses booking records already fetched by `useLiveSync()` from `/api/bootstrap`. There is no payment API, transaction entity, provider session, or provider-authorized endpoint in this project. The dashboard's provider selector is a demo selector, so client-side technician filtering cannot provide authenticated-provider isolation. Implementing that security guarantee requires provider authentication and a protected earnings endpoint.

No charting dependency exists in the project, so no new chart or dependency was added. Empty periods show a no-completed-jobs message. The dashboard's existing loading skeleton and profile-load retry cover snapshot loading and failure.

## Files

- Added `src/components/provider/ProviderEarningsSummary.tsx` for the period controls and earnings cards.
- Added `src/lib/providerEarnings.ts` for date ranges, booking validation, totals, and the shared provider payout formula.
- Updated `src/app/provider/page.tsx` to pass live bookings and the active technician ID.
- Updated `src/components/provider/EarningsSummary.tsx` to remove the seeded weekly earnings tile; the jobs-completed and rating cards remain.
- Updated `src/lib/store.ts` to reuse the shared payout formula without changing its result or the database schema.

## Verification

- `npx.cmd --prefix <project> tsc --noEmit --project <project>\tsconfig.json` - passed.
- Compiled `src/lib/providerEarnings.ts` and ran Node assertions for payout formula, gross/platform/net totals, Today/Week/Month/Year filters, completed-only handling, provider filtering, duplicate suppression, malformed amounts, completion timestamp fallback, and untracked payout states - passed.
- `npm.cmd --prefix <project> test` - unavailable; no test script or existing suite is configured.
- `npm.cmd --prefix <project> run lint` - stopped at Next.js's interactive ESLint setup prompt; no ESLint configuration exists.
- `npm.cmd --prefix <project> run build` - failed in the existing `next/font` fetch from Google Fonts. Sandbox build failed DNS resolution; the approved retry failed certificate verification (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`).
- `git diff --check` - passed.
- No browser viewport test runner or chart library is configured.
- PR 1 greeting, PR 2 profile summary, and PR 3 job statistics remain in the dashboard.
