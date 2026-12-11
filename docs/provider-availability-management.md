# Provider Availability Management

## Overview

The Provider Dashboard now includes controls for accepting new booking requests and scheduling one temporary unavailability window. The dashboard displays effective availability, lets the provider set start/end times and an optional reason, and reports save or validation errors inline.

## Persistence and booking enforcement

- Availability settings are stored on the existing technician record in `data/db.json`; the JSON store remains backward compatible with records that do not yet contain the optional fields.
- `PATCH /api/technicians` updates the manual booking toggle and optional temporary range. Existing `isOnline` readers receive the effective availability, which pauses during the configured interval and resumes afterward when manual availability remains enabled.
- `POST /api/bookings` rejects new bookings when the selected technician is manually unavailable or inside the temporary pause. The customer provider list also reflects effective availability through `/api/bootstrap`.
- The store supports one temporary interval per technician. Saving a new range replaces the prior range; overlapping ranges cannot coexist as separate records. The API rejects incomplete ranges, invalid dates, end times at or before start times, and reasons longer than 250 characters.

## Access limitation

This application has a demo provider selector and no provider login/session or provider-authorized endpoint. The existing technician update API accepts a technician ID, so it cannot guarantee that the caller is authenticated as that provider. The implementation follows the existing demo API convention; a provider identity/session and authorization middleware are required to satisfy authenticated-provider-only access.

## Files

- Added `src/components/provider/ProviderAvailabilityManagement.tsx` for the responsive controls and form states.
- Added `src/lib/providerAvailability.ts` for validation, local date handling, and effective availability.
- Updated `src/lib/types.ts`, `src/lib/providerProfile.ts`, and `src/lib/store.ts` for optional persisted settings and booking enforcement.
- Updated `src/app/api/technicians/route.ts` and `src/hooks/useLiveSync.tsx` for saves and immediate snapshot updates.
- Updated `src/app/provider/page.tsx` to add the section and replace the previous inline availability toggle.

## Verification

- `npx.cmd --prefix "<repo>" tsc --noEmit --project "<repo>\\tsconfig.json"` passed.
- Focused checks passed for enabled/disabled state, before/during/after a temporary range, malformed and reversed ranges, incomplete range rejection, and reason trimming.
- `npm test` is unavailable because no `test` script is configured.
- `npm run lint` stopped at Next.js's first-run interactive ESLint setup prompt; the repository has no ESLint config.
- `npm run build` was attempted in the sandbox and with network access. Existing `next/font` imports for Inter and Plus Jakarta Sans could not fetch Google Fonts (DNS failure in the sandbox and certificate verification failure on retry), so the production build did not complete.
