# Provider Welcome Greeting

## Overview

The Provider Dashboard now opens with a responsive greeting for the currently selected, approved technician. It displays the provider's name from the existing live technician profile, a time of day greeting, the current local date, and a brief dashboard welcome message. A blank or missing profile name falls back to “there”.

## Files

- Added `src/components/provider/ProviderWelcomeGreeting.tsx` for the welcome section and local date/time handling.
- Added `src/lib/providerGreeting.ts` for greeting period selection and missing-name fallback.
- Updated `src/app/provider/page.tsx` to pass the active technician profile name into the welcome section.

## Implementation

The existing provider page obtains its profile from `useLiveSync()` and the live snapshot. The greeting consumes that same `currentTech.name`, so it follows the dashboard's existing active profile selection and does not add authentication or mock identity data. The local clock is initialized after hydration and refreshed each minute, avoiding server/client time mismatches and keeping the greeting/date current. Tailwind responsive layout utilities adapt the content to narrow and wide screens.

Greeting periods are morning before 12:00, afternoon from 12:00 through 16:59, and evening from 17:00 onward.

## Verification

- `npm.cmd ci` — installed the locked dependencies.
- `npx.cmd tsc src\lib\providerGreeting.ts --target es2020 --module commonjs --outDir .provider-greeting-check --skipLibCheck` followed by Node assertions — morning, afternoon, and evening boundary checks, plus actual-name, blank-name, and null-name fallback cases passed.
- `npx.cmd tsc --noEmit` — passed.
- `npm.cmd run lint` — stopped at Next.js's interactive ESLint configuration prompt; this repository has no ESLint config.
- `npm.cmd test` — unavailable; there is no `test` script or existing test suite.
- `npm.cmd run build` — blocked because the existing `next/font` downloads from Google Fonts failed certificate verification (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`).
- `git diff --check` — passed.
- Responsive behavior was reviewed in the component's breakpoint classes; no browser viewport test runner is configured.
- No backend changes were needed.
