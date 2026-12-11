# Provider Performance Summary

## Overview

The Provider Dashboard now shows performance cards for completed jobs, completion rate, acceptance rate, cancellation tracking, customer rating, review count, and on-time completion tracking. Filters cover This Week, This Month, and This Year.

## Calculation rules

- Booking metrics use the active provider's `technicianId`, deduplicate by booking ID, and group requests by local-calendar `createdAt`. Weeks start Monday.
- Total requests are the provider-linked bookings in the selected period.
- Accepted jobs reached the existing `ASSIGNED` timeline stage, or have a later current status (`ASSIGNED`, `ON_THE_WAY`, `IN_PROGRESS`, or `COMPLETED`). Each booking is counted once.
- Completed jobs have current status `COMPLETED`.
- Acceptance rate is accepted jobs / provider-linked requests. Completion rate is completed jobs / accepted jobs. Rates are rounded to whole percentages; when a denominator is zero, the rate is unavailable.
- Average rating uses the existing technician `rating` aggregate, which is all-time and does not vary with the date filter.
- Cancellation rate is not available because `BookingStatus` has no cancellation state. `DECLINED` means a request was declined and is not treated as cancellation.
- Total review count is unavailable because there is no review entity/count. On-time completion is unavailable because `scheduledSlot` is display text and there is no machine-readable promised completion time.

## API, authentication, and charts

No API or database changes were made. The dashboard reuses bookings already fetched from `/api/bootstrap` through `useLiveSync()` and the technician record's stored rating. The project has no provider authentication/session or provider-authorized API; local filtering by the demo-selected technician cannot enforce authenticated-provider isolation. A provider session and protected endpoint are needed to guarantee that requirement.

No charting library is installed, so no chart dependency was added. Loading and snapshot failure use the existing provider dashboard skeleton and retry state. Empty request periods show an explanatory empty state.

## Files

- Added `src/components/provider/ProviderPerformanceSummary.tsx` for the responsive metric cards, progress bars, and date filters.
- Added `src/lib/providerPerformance.ts` for validation, cohort filtering, status counting, and rate calculations.
- Updated `src/app/provider/page.tsx` to pass live bookings and the selected technician record.
- Removed `src/components/provider/EarningsSummary.tsx`; its jobs-completed and rating cards are replaced by this broader performance section. PR 4 earnings remain in `ProviderEarningsSummary`.

## Verification

- `npx.cmd --prefix "<repo>" tsc --noEmit --project "<repo>\\tsconfig.json"` passed.
- A focused Node assertion run against the compiled metric helper passed for weekly/monthly/yearly totals, acceptance/completion rates, provider filtering, duplicate IDs, invalid dates, empty denominators, and Monday week boundaries.
- `npm test` could not run because this project has no `test` script.
- `npm run lint` could not run unattended because `next lint` opened the first-run interactive ESLint configuration prompt; no ESLint config exists in the repository.
- `npm run build` was attempted. Next.js could not fetch Inter or Plus Jakarta Sans from Google Fonts (`getaddrinfo ENOTFOUND fonts.googleapis.com`), so the production build stopped in the existing root layout before completing.
- PR 1 greeting, PR 2 profile summary, PR 3 job statistics, and PR 4 earnings remain in the dashboard.
