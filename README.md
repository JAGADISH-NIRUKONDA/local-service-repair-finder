# FixTrust — Local Service & Repair Finder

FixTrust is a service and repair booking application for discovering local technicians, scheduling a visit, and following a repair through its booking lifecycle. It also includes provider operations and an admin operations view. The project is a portfolio/demo application backed by a local JSON file; it does not use an external database or implement production user sessions.

### Main routes

- `/` — customer discovery, category and provider search, and booking entry point.
- `/bookings/[id]` — booking progress and receipt view.
- `/register` — customer account registration.
- `/provider` — provider dashboard and job tools.
- `/admin` — demo operations dashboard.

## Project objectives

- Help customers find providers by service category, problem keywords, and service area.
- Make inspection and repair charges visible before a booking is placed.
- Give providers tools to manage availability, schedules, incoming work, and job progress.
- Demonstrate booking tracking with a safety OTP and itemized pricing.
- Provide an operations view for technician KYC status, service rates, city metrics, and disputes.

## Implemented features

### Customer experience

- Browse service categories and search common repair problems.
- Filter and discover technicians using service/category fit, availability, and verified-provider information.
- View inspection fees and standard service charges, including the inspection-fee waiver rule.
- Create a booking with a requested date/time, address, problem description, and provider.
- View booking progress, timeline, pricing, and the safety OTP on the booking tracker.
- Register a customer account.
- See platform booking metrics, upcoming bookings, recent booking activity, recently viewed categories, and popular categories.

### Provider experience

- Switch the active demo provider through the role switcher.
- Review incoming jobs and accept or decline requests.
- Manage online status, temporary unavailability, weekly working hours, holidays, service areas, and daily job capacity.
- Review daily, weekly, and monthly job schedules, provider job statistics, and earnings summaries.
- Progress accepted jobs, report travel, verify the customer safety OTP, update parts/pricing details, and complete a job.
- View job addresses and booking details needed to execute a visit.

### Admin experience

- Review city-level booking and technician metrics.
- Update category inspection and standard service rates.
- Review technician KYC records/statuses and change a technician's KYC status.
- Resolve or mark disputes as refunded.

The UI includes seeded demo records to make workflows visible on first run. These are sample data from the repository, not a connected provider directory or live marketplace.

## Technology stack

| Area | Technologies |
| --- | --- |
| Web framework | Next.js 15 App Router, React 19 |
| Language | TypeScript 5, strict compiler settings |
| Styling | Tailwind CSS 4, project-local UI components |
| Icons and motion | lucide-react, Framer Motion |
| Utility styling | clsx, tailwind-merge |
| Server data | Node.js filesystem APIs, JSON persistence, in-process EventEmitter and Server-Sent Events |
| Tests | Node.js built-in test runner with TypeScript transpilation through the installed TypeScript package |

## Architecture

### Frontend

The application uses the Next.js App Router. Route pages live under `src/app`; shared layout, navigation, and the demo role switcher are composed in `src/app/layout.tsx`. Customer, provider, booking tracker, registration, and admin screens are React components. `src/hooks/useLiveSync.tsx` loads the initial snapshot, exposes booking and operations actions, listens to `/api/events`, and displays toast feedback. Most visual primitives are local components under `src/components/ui`.

### Backend and live updates

Next.js route handlers under `src/app/api` call domain/store functions in `src/lib`. `src/lib/store.ts` loads and updates application state. It keeps a process-local in-memory copy and persists state to `data/db.json` under the current working directory. If no usable file exists, it creates seed data from `src/lib/seed.ts`. Writes use a temporary file followed by a rename.

Mutations emit in-process events. `/api/events` exposes these as Server-Sent Events (SSE), which the browser uses to refresh the shared snapshot. This event mechanism is process-local and is not a distributed message bus.

### Authentication and authorization

Customer registration is implemented at `POST /api/auth/register`. Passwords are hashed with Node's `scrypt` before storage. The application does **not** implement login, session/token issuance, authenticated route guards, or role-based authorization. The role switcher selects demo customer/provider/admin UI state; it is not an authentication boundary. Routes that mutate bookings, technician records, categories, or disputes do not currently verify an authenticated administrator/provider. Treat this implementation as a demo and add authorization before exposing it to untrusted users.

## Installation and local setup

### Prerequisites

- Node.js and npm compatible with the versions of Next.js and React in `package.json`.
- Git, if cloning the repository.

### Install dependencies

```bash
git clone https://github.com/JAGADISH-NIRUKONDA/local-service-repair-finder.git
cd local-service-repair-finder
npm install
```

There are currently no required environment variables. `.env.example` is intentionally comment-only. The app does not read `process.env` for application configuration. No external database service or API credentials are required for the local demo.

### Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The server creates `data/db.json` when it first loads the store. The `data/` directory is ignored by Git because it contains the local mutable database file.

### Production build and server

```bash
npm run build
npm run start
```

`npm run start` serves the most recent production build. The JSON data file must be writable from the process working directory and should be backed up separately if its contents need to be retained.

## Environment variables

No environment variables are currently consumed by application source code. Do not put real secrets in `.env.example`. If environment-specific configuration is added later, document each key and keep secret values in an ignored local environment file or a deployment secret manager. The supplied `.env.example` contains only a comment and can be left unused.

## Storage configuration and data model

There is no SQL, NoSQL, ORM, or migration configuration. The store is a JSON file at `data/db.json` relative to `process.cwd()`. It contains a `DatabaseState` object defined in `src/lib/types.ts`:

| Property | Type | Purpose |
| --- | --- | --- |
| `users` | `CustomerAccount[]` | Registered customer accounts; passwords are stored as scrypt hashes. |
| `categories` | `ServiceCategory[]` | Service catalog and pricing defaults. |
| `technicians` | `Technician[]` | Provider profiles, skills, KYC state, service areas, schedules, and capacity. |
| `bookings` | `Booking[]` | Customer requests, schedule, provider assignment, status, timeline, OTP state, and price breakdown. |
| `disputes` | `DisputeRecord[]` | Booking disputes and their resolution/refund status. |
| `avgResponseMinutes` | `number` | Seeded city response metric. |

### Principal record fields

- **Customer account:** `id`, `name`, normalized `email`, `passwordHash` (`scrypt:<salt>:<derived-key-hex>`), `createdAt`.
- **Service category:** `id`, `name`, `description`, `icon` (`Wrench`, `Zap`, `Wind`, `Hammer`, or `Refrigerator`), `baseInspectionFee`, `standardServiceCharge`, `feeWaivedOnRepair`, `avgEtaMinutes`, `sampleProblems`.
- **Technician:** `id`, `name`, `avatarInitials`, `accentColor`, `phone`, `area`, `categoryIds`, `specialty`, `rating`, `completedJobs`, `distanceKm`, `etaMinutes`, `isOnline`, `kycStatus`, `kycDocumentId`, `kycCertificateName`, `submittedAt`, `weeklyEarnings`; optional `unavailableFrom`, `unavailableUntil`, `unavailabilityReason`, `manualAvailabilityEnabled`, `workingHours`, `holidays`, `serviceAreas`, and `dailyJobCapacity`.
- **Booking:** `id`, `customerName`, `customerPhone`, `categoryId`, nullable `technicianId`, `problemSummary`, `scheduledSlot`, optional `scheduledDate`, `scheduledStartTime`, and `scheduledEndTime`, `address`, `landmark`, `status`, `safetyOtp`, `otpVerified`, `distanceKm`, `pricing`, `timeline`, `createdAt`, and `updatedAt`.
- **Pricing breakdown:** `baseInspectionFee`, `inspectionWaived`, `standardServiceCharge`, `sparePartsCost`, `sparePartsNote`, `platformFee`, `totalAmount`.
- **Timeline event:** `status`, `timestamp`, `note`.
- **Technician working day:** `enabled`, `start`, `end`, `breakStart`, `breakEnd`. A weekly schedule maps the seven lowercase weekday names to these records.
- **Provider holiday:** `date`, optional `reason`. **Provider service area:** `id`, `city`, `locality`, `postalCode`, `isPrimary`.
- **Dispute:** `id`, `bookingId`, `customerName`, `technicianName`, `reason`, `refundAmount`, status (`OPEN`, `RESOLVED`, or `REFUNDED`), and `createdAt`.
- **Calculated city metrics:** `activeBookings`, `completedBookings`, `verifiedTechnicians`, `pendingKycCount`, `avgResponseMinutes`, `openDisputes`.

Booking statuses are `BOOKED`, `ASSIGNED`, `ON_THE_WAY`, `IN_PROGRESS`, `COMPLETED`, and `DECLINED`. KYC statuses are `PENDING`, `APPROVED`, and `REJECTED`.

`GET /api/bootstrap` returns an `AppSnapshot`, which excludes the private `users` collection and adds calculated city metrics. The file store is intended for local/demo use: it has no cross-process locking, database transactions, schema migration system, or multi-instance synchronization.

## API routes

All routes are same-origin Next.js Route Handlers and exchange JSON except the SSE endpoint. Error responses generally use an `{ "error": "..." }` shape. The route handlers currently have no authentication/authorization middleware.

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/bootstrap` | Return the public application snapshot and calculated metrics. |
| `GET` | `/api/events` | Open an SSE stream. Sends `connected`, `sync` updates, and periodic `ping` heartbeats. |
| `GET` | `/api/categories` | Return `{ categories }`. |
| `PATCH` | `/api/categories` | Update a category's `baseInspectionFee`; optionally update `standardServiceCharge`. Requires `categoryId` and numeric `baseInspectionFee`. Returns the category and updated snapshot. |
| `GET` | `/api/technicians` | Return `{ technicians }`. |
| `PATCH` | `/api/technicians` | Update a technician. Requires `technicianId`; supports `isOnline`, `kycStatus`, availability fields (`unavailableFrom`, `unavailableUntil`, `unavailabilityReason`), `workingHours`, `holidays`, `serviceAreas`, and `dailyJobCapacity`, with validation in the corresponding domain modules. Returns the technician and snapshot. |
| `GET` | `/api/bookings` | Return `{ bookings }`. |
| `POST` | `/api/bookings` | Create a booking. Requires `categoryId`, `technicianId`, `scheduledSlot`, `scheduledDate`, `scheduledStartTime`, `scheduledEndTime`, and non-empty `address`; accepts customer name/phone, problem summary, and landmark. Returns the booking and snapshot (`201` on success). The store checks provider availability, working hours, service area, and configured daily capacity. |
| `GET` | `/api/bookings/{id}` | Return the selected booking and current snapshot, or `404` when missing. |
| `PATCH` | `/api/bookings/{id}` | Apply a booking action. `action` is one of `ACCEPT`, `DECLINE`, `ON_THE_WAY`, `VERIFY_OTP`, `COMPLETE`, or `UPDATE_PARTS`. Optional action data includes `technicianId`, `otp`, `declineReason`, `sparePartsCost`, and `sparePartsNote`. Returns the updated booking and snapshot. |
| `PATCH` | `/api/disputes` | Resolve a dispute. Requires `disputeId` and `status` of `RESOLVED` or `REFUNDED`. Returns the dispute and snapshot. |
| `POST` | `/api/auth/register` | Register a customer. Requires `name`, `email`, and `password`; validates name length 2–80, email length/format, and password length 8–128. Returns `201`, or validation/conflict errors. Does not log the user in or issue a session. |

There are no implemented `PUT` or `DELETE` routes in the current API route tree.

## Project structure

```text
src/
  app/
    admin/                  Admin operations page
    api/                    Next.js API route handlers
    bookings/[id]/          Customer booking tracker
    provider/               Provider dashboard
    register/               Customer registration form
    layout.tsx              Root layout, navigation, demo role switcher, live-sync provider
    page.tsx                Customer discovery and booking entry point
    globals.css             Global styles and Tailwind CSS
  components/
    admin/                  KYC, city metrics, and rate-management UI
    customer/               Search, categories, provider list, booking modal
    provider/               Provider job, schedule, profile, availability, and earnings UI
    shared/                 Navigation, role switcher, shared display components
    tracker/                Booking progress, safety OTP, and digital receipt UI
    ui/                     Project-local reusable controls and primitives
  hooks/
    useLiveSync.tsx         Snapshot loading, API actions, SSE synchronization, toast UI
  lib/
    auth.ts                 Password hashing helper
    seed.ts                 Initial demo records
    store.ts                JSON file persistence and domain mutation entry points
    types.ts                Shared application and data model types
    provider*.ts            Provider domain rules and calculations
tests/                      Node built-in tests for selected provider domain modules
docs/                        Feature notes for selected provider capabilities
```

## Testing and checks

The repository does not define an `npm test` script. Run the existing tests explicitly:

```bash
node --test tests/providerAppointmentDetails.test.cjs tests/providerDailyJobSchedule.test.cjs tests/providerRequestNotifications.test.cjs
```

TypeScript check:

```bash
npx tsc --noEmit
```

Production build:

```bash
npm run build
```

The `lint` script in `package.json` is `next lint`; check compatibility with the installed Next.js CLI if using it in a newer Next.js version.

## Screenshots

No screenshots are included in the repository yet. Add real, current captures in this section when available.

- **Customer discovery:** placeholder — add a screenshot of the customer discovery page.
- **Provider dashboard:** placeholder — add a screenshot of the provider dashboard and schedule.
- **Booking tracker:** placeholder — add a screenshot of booking progress and receipt.
- **Admin operations:** placeholder — add a screenshot of the admin operations page.

## Limitations and future enhancements

- Storage is a local JSON file and in-process memory. It is not suitable for concurrent multi-instance production deployment or durable transactional workloads.
- Live synchronization uses an in-process event emitter; separate server processes do not share events.
- Registration is implemented, but login, sessions, password reset, and authorization are not. Demo role selection is not security.
- The test suite covers selected provider domain logic; API routes and end-to-end user journeys do not have automated coverage in the current repository.
- Seeded records are for demonstration and must not be treated as real customers, technicians, or service availability.
- KYC/document fields are data presented by the demo; this repository does not provide a document upload or external identity-verification integration.

Potential next steps include adding authenticated role-based access, replacing JSON persistence with a transactional database and migrations, sharing live events across instances, expanding API and browser-level tests, and documenting deployment/operational configuration as those capabilities are implemented.
