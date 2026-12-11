# Provider Job Statistics

## Overview

The Provider Dashboard now includes a responsive statistics section with a prominent total and cards for new, pending, accepted, rejected, upcoming, in-progress, completed, and cancelled jobs. Date filters cover today, this week, this month, and this year. Statistics update from the existing live booking snapshot when the provider or selected period changes.

## Statistics and date rules

- Jobs are filtered to the active technician ID and deduplicated by booking ID.
- Date periods use each booking's `createdAt` in the browser's local calendar. Weeks start Monday; each range includes its start and excludes the next period's start.
- `New` means `BOOKED` within the last 24 hours. `Pending` means `BOOKED` more than 24 hours ago.
- `Accepted` means the booking timeline reached `ASSIGNED` at least once.
- `Rejected` maps to the existing `DECLINED` status.
- `Upcoming` maps to current `ASSIGNED` or `ON_THE_WAY` status because the stored `scheduledSlot` is display text, not a machine-readable date.
- `In Progress` and `Completed` map to `IN_PROGRESS` and `COMPLETED`.
- There is no cancellation status in `BookingStatus`; cancelled is shown as not tracked rather than reporting a false zero. New/pending are a disjoint split of `BOOKED`; accepted is a historical milestone and can overlap the current-state upcoming, in-progress, or completed cards.
- The project has no charting library, so no chart dependency or chart component was added.

## API and authorization

No API or database changes were made. The section reuses `/api/bootstrap` through `useLiveSync()` and filters the snapshot's real `bookings` by `technicianId`. The app has no provider authentication/session or provider-specific authorized endpoint; the current provider selector is a demo selector. As documented in PR 2, client-side filtering cannot guarantee authenticated-provider isolation. A provider login/session and protected statistics endpoint are required to enforce that security requirement.

Invalid booking records and invalid `createdAt` values are skipped. The existing dashboard loading skeleton and profile-load retry cover loading and snapshot failures. Empty periods show a zero-state message; unsupported cancellation data is clearly marked.

## Files

- Added `src/components/provider/ProviderJobStatistics.tsx` for the period controls, total, and responsive statistic cards.
- Added `src/lib/providerJobStatistics.ts` for local date ranges, provider filtering, status calculations, and booking deduplication.
- Updated `src/app/provider/page.tsx` to supply existing snapshot bookings and the selected technician ID.

## Verification

- `npx.cmd tsc --noEmit` - passed.
- Compiled `src/lib/providerJobStatistics.ts` with TypeScript and ran Node assertions for totals, every supported status group, provider isolation, duplicate IDs, invalid dates/statuses, empty data, and Today/Week/Month/Year boundaries - passed.
- `npm.cmd test` - unavailable; no test script or existing suite is configured.
- `npm.cmd run lint` - stopped at Next.js's interactive ESLint setup prompt; the repository has no ESLint configuration.
- `npm.cmd run build` - blocked at the existing `next/font` download from Google Fonts. Sandbox build failed DNS resolution; approved network retry failed certificate verification (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`).
- `git diff --check` - passed.
- No browser viewport test runner is configured.
- PR 1 greeting and PR 2 profile summary remain in the Provider Dashboard.
