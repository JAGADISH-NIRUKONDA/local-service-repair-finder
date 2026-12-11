# Provider Profile Summary

## Overview

The Provider Dashboard's existing technician header now presents a responsive profile summary. It shows the technician avatar initials (or a default avatar), name, provider ID, phone, designation, primary category, KYC verification state, and a completion progress bar. Fields missing from the current data model are shown as unavailable instead of being inferred.

## Files

- Added `src/components/provider/ProviderProfileSummary.tsx` for the profile card and its responsive information layout.
- Added `src/lib/providerProfile.ts` for profile response validation, avatar initials, and completion calculation.
- Updated `src/app/provider/page.tsx` to render the summary while preserving the existing profile selector and online/offline controls, and to provide an empty/error state with retry.

## Data and API integration

The summary reuses the existing `/api/bootstrap` snapshot through `useLiveSync()` and the selected technician record. No backend endpoint or database changes were added. The current record contains name, provider ID, phone, specialty, categories, avatar initials, area, and KYC status. It does not contain provider email, years of experience, profile image URL, account registration date, or a profile edit route. The stored `submittedAt` value represents KYC submission and is not presented as registration date. Edit profile is disabled because no edit flow exists.

The application has customer registration but no provider authentication/session or provider-specific profile API. Its “Acting as” selector is a demo selection, not an authenticated identity, and `/api/bootstrap` returns all technician records without provider authorization. This UI therefore cannot claim authenticated-provider isolation; adding that guarantee requires a provider login/session and a protected profile API, which are not present in this project. The summary displays only the active record's requested profile fields and does not expose KYC document identifiers or certificate details.

The completion percentage uses the ten displayed requested profile fields; unavailable email, experience, and registration data remain incomplete rather than being filled with invented values. Invalid technician records are filtered out, the existing loading skeleton remains, and failed profile loading offers a retry action.

## Verification

- `npx.cmd tsc --noEmit` - passed.
- Compiled `src/lib/providerProfile.ts` with `npx.cmd tsc ... --outDir .provider-profile-check`, then ran Node assertions - profile validation, optional-field fallbacks, category/missing-data completion percentages, and avatar initials passed.
- `npm.cmd test` - unavailable; there is no test script or existing suite.
- `npm.cmd run lint` - paused at Next.js's interactive ESLint configuration prompt; no ESLint config exists.
- `npm.cmd run build` - failed during existing `next/font` compilation because Google Fonts certificate verification failed (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`), including on the approved network retry.
- `git diff --check` - passed.
- Responsive breakpoints were reviewed in the component; no browser viewport test runner is configured.
- PR 1 welcome greeting remains rendered above the profile summary.
