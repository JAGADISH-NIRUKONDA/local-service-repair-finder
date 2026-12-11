# Provider Working Hours

## Overview

The Provider Dashboard can configure a working interval for each weekday, enable or disable individual days, and optionally set one break interval inside the working interval. The dashboard lists the saved schedule and reports validation, save, and API errors.

## Booking behavior

- Working hours are stored on the existing technician object in `data/db.json` as optional `workingHours`; existing records remain valid without a schedule.
- `PATCH /api/technicians` accepts and validates a full weekly schedule. The dashboard refreshes its live snapshot after saving.
- Customer booking slots are generated from a provider's configured hours in two-hour intervals over the next seven calendar days. No fallback schedule is supplied. A provider without configured times has no selectable slots.
- `POST /api/bookings` now requires a structured local date, start time, and end time in addition to the display label. The store validates the weekday, enabled state, working interval, and break interval before persisting the booking.
- One continuous working interval and one optional break per day are supported. End times must follow start times; breaks must stay within working hours. Overnight schedules and multiple work intervals are not supported by the existing slot model.

## Access limitation

The application does not have provider login/session authorization. The provider dashboard uses a demo technician selector, and the existing technician API accepts a technician ID. Therefore the current architecture cannot enforce that only an authenticated provider can read or update their own schedule. This implementation follows the existing API and data-access pattern.

## Files

- Added `src/components/provider/ProviderWorkingHours.tsx` for the responsive weekly editor and saved schedule display.
- Added `src/lib/providerWorkingHours.ts` for schedule validation, slot generation, and booking-time checks.
- Updated `src/lib/types.ts`, `src/lib/providerProfile.ts`, and `src/lib/store.ts` for the optional schedule and persisted booking time fields.
- Updated `src/app/api/technicians/route.ts`, `src/app/api/bookings/route.ts`, and `src/hooks/useLiveSync.tsx` for schedule saves and structured booking validation.
- Updated `src/components/customer/BookingModal.tsx` to show generated provider slots, and `src/app/provider/page.tsx` to add the schedule editor.

## Verification

- TypeScript check passed.
- Focused helper checks passed for weekly schedule validation, weekday restrictions, break exclusion, slot generation, invalid break ranges, and overnight rejection.
- `npm test` is unavailable because the repository has no `test` script; no separate backend test script is configured.
- `npm run lint` stopped at Next.js's first-run interactive ESLint setup prompt; the repository has no ESLint config.
- `npm run build` was attempted in the sandbox and with network access. Existing `next/font` imports for Inter and Plus Jakarta Sans could not fetch Google Fonts (DNS failure in the sandbox and certificate verification failure on retry), so the production build did not complete.
