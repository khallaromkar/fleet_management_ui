# Architecture

## Executive Summary
LetzRyd is a premium fleet-management web application with two clearly separated experiences: a fleet-owner operating cockpit and a driver field workspace. The owner experience manages drivers, vehicles, trips, live fleet movement, workshop operations, profitability, alerts, access activity, and insurance records. The driver experience is intentionally narrower and supports field expenses, reimbursements, own trip logging, in-route repair reports, assigned vehicle guidance, and a sample vehicle assistant.

This is a greenfield UI-first build. The first implementation uses structured dummy data persisted in browser storage so records created during a session survive refresh and can later be swapped for API responses without changing UI contracts.

## Decision Summary
| Category | Decision | Version | Rationale |
|----------|----------|---------|-----------|
| Stack | Next.js App Router + TypeScript + Tailwind CSS | Next.js latest scaffold, TypeScript, Tailwind | Best fit for a polished dashboard with route-level pages, reusable cards, client interactivity, and fast scaffold support. |
| State and persistence | Local typed data repository backed by localStorage | Browser API | Meets persistent dummy-data requirement without backend ceremony; repository boundary can later call real APIs. |
| Visual system | Premium dark-on-light dashboard shell with service color tokens | Tailwind utilities | Lets owner/driver navigation feel cohesive while making service areas recognizable. |
| Charts and maps | CSS/SVG-first visualizations and animated map panels | Native React + SVG/CSS | Avoids heavy external dependencies while supporting charts, route playback, and moving vehicle icons. |
| Role separation | Route groups and role-scoped navigation definitions | App-level routes | Prevents accidental exposure of owner-only navigation in driver workspace. |
| Voice assistant | Progressive Web Speech API with typed fallback | Browser speech APIs | Satisfies voice UI affordance when supported and remains usable in browsers without speech support. |

## Project Structure
```text
.
├── app/
│   ├── page.tsx
│   ├── owner/
│   │   ├── page.tsx
│   │   ├── drivers/
│   │   ├── vehicles/
│   │   ├── trips/
│   │   ├── fleet/
│   │   ├── workshop/
│   │   ├── profitability/
│   │   ├── alerts/
│   │   ├── access-control/
│   │   └── insurance/
│   ├── driver/
│   │   ├── page.tsx
│   │   ├── expenses/
│   │   ├── trips/
│   │   ├── repairs/
│   │   ├── assistant/
│   │   └── vehicle/
│   └── globals.css
├── components/
│   ├── layout/
│   ├── cards/
│   ├── charts/
│   ├── maps/
│   ├── forms/
│   └── assistant/
├── lib/
│   ├── data/
│   │   ├── seed.ts
│   │   ├── types.ts
│   │   ├── repository.ts
│   │   └── calculations.ts
│   ├── navigation.ts
│   └── format.ts
└── public/
```

## Stack

```yaml
slug: nextjs-tailwind
rationale: Next.js with Tailwind is the fastest supported scaffold for a polished, route-rich, interactive dashboard with reusable UI components.
package_manager: npm
```

## Technology Stack
### Core Technologies
- **TypeScript**: strict domain types for drivers, vehicles, trips, repairs, expenses, alerts, and assistant messages.
- **Next.js App Router**: route-based owner and driver workspaces with nested detail pages for drivers and vehicles.
- **React client components**: forms, live-map movement, route playback, assistant chat, animated score cards, and local persistence.
- **Tailwind CSS**: cohesive color system, cards, spacing, responsive layouts, transitions, and dashboard polish.
- **Lucide React icons**: consistent service icons for helmet/user, car, route, truck, wrench, finance, alerts, access, and insurance.

### Integration Points
- **Current build**: browser localStorage for persistent dummy records and placeholder image metadata.
- **Future records**: `operational_records` capability can replace the repository implementation with a durable database-backed API.
- **Future media**: `media_uploads` capability can replace photo placeholders with object storage uploads.
- **Future AI**: assistant sample-answer lookup can be replaced by an AI response provider behind the same `askAssistant(question)` interface.

## Implementation Patterns
- Keep all domain records in `lib/data/types.ts`; never shape ad hoc objects inside pages.
- Seed data lives in `lib/data/seed.ts`; mutable session records flow through `lib/data/repository.ts`.
- UI components read through repository hooks/functions rather than importing seed arrays directly.
- Calculated values such as driver score, dead kilometers, utilization, health, and workshop metrics live in `lib/data/calculations.ts`.
- Owner-only routes live under `/owner/*`; driver-only routes live under `/driver/*`.
- Role-specific navigation lives in `lib/navigation.ts` and is rendered by shared layout components.
- Forms optimistically update local repository state and show confirmation toast/banner feedback.
- Dummy photo uploads store filename/object URL metadata only; no backend upload is attempted in this build.

## Consistency Rules
### Naming Conventions
- Domain types use singular PascalCase names: `Driver`, `Vehicle`, `Trip`, `RepairJob`, `DriverExpense`.
- Collections use plural camelCase: `drivers`, `vehicles`, `trips`, `repairJobs`.
- Routes use descriptive lowercase segments: `/owner/drivers`, `/owner/vehicles/[id]`, `/driver/assistant`.
- Component names describe product intent: `DriverScoreCard`, `FleetLiveMap`, `SwapAssistantPanel`.

### Code Organization
- Pages compose feature sections from reusable components; complex calculations stay in `lib/data/calculations.ts`.
- Shared layout primitives live under `components/layout`; product-specific visual cards live under `components/cards`.
- Chart and map visuals live under `components/charts` and `components/maps` using SVG/CSS.
- Driver and owner features may share primitive components but must not share navigation arrays.

### Error Handling
- Form validation errors are inline and field-specific.
- Unsupported browser voice APIs show a non-blocking notice and keep typed chat fully available.
- Corrupt localStorage data falls back to seed data and shows a small recovery notice instead of crashing.

### Logging Strategy
- No production logging is required for the dummy-data build.
- Demo audit/system/user activity logs are represented as domain seed records for owner access-control views.

## Data Architecture
### Core Entities
- **Driver**: id, name, contactNumber, licenseNumber, photoUrl, assignedVehicleId, joiningDate, attendance, complaints, cancellations, accidents, challans, idleHours, tripsCompleted, revenueGenerated.
- **DriverHistoryEvent**: id, driverId, type, date, title, description, severity.
- **Vehicle**: id, registrationNumber, model, type, assignedDriverId, status, city, destination, healthState, odometerKm.
- **VehicleManualTopic**: id, vehicleId, title, category, body, faq.
- **DiagnosticReading**: vehicleId, speedKph, rpm, engineTemp, batteryVoltage, diagnosticCodes, updatedAt.
- **FuelEntry**: id, vehicleId, tripId, fuelUsedLiters, averageConsumption, tamperStatus.
- **Trip**: id, ownerVisible, driverId, vehicleId, startLocation, endLocation, deadKilometers, totalTimeMinutes, distanceKm, status, routePoints, revenue, createdAt.
- **LiveVehicle**: vehicleId, driverId, currentSpeed, destination, routeName, progress, coordinates.
- **MaintenanceEvent**: id, vehicleId, type, dueDate, status, workshopName, costEstimate.
- **RepairJob**: id, vehicleId, workshopName, status, openedAt, completedAt, cost, issueSummary.
- **DriverExpense**: id, driverId, amount, category, receiptName, approvalStatus, reimbursed, createdAt.
- **RepairReport**: id, driverId, vehicleId, description, photoNames, status, createdAt.
- **AssistantMessage**: id, role, text, source, createdAt, spoken.
- **OperationalAlert**: id, type, severity, title, description, relatedEntityId, createdAt.

### Persistence
- The repository stores a single versioned object under `letzryd.demo.v1`.
- On first load, repository hydrates seed data; subsequent writes merge into the same object.
- Every created record receives `crypto.randomUUID()` when available with a timestamp fallback.
- Repository functions mirror future API verbs: `listDrivers`, `createDriver`, `listDriverExpenses`, `createDriverExpense`, `createTrip`, `createRepairReport`.

### Derived Calculations
- Driver score is a weighted 0-100 score: completed trips and revenue increase score; cancellations, accidents, challans, complaints, absence, and idle time reduce score.
- Dead kilometers use deterministic dummy distance values derived from known city-pair mappings with a fallback estimate.
- Vehicle health combines maintenance recency, diagnostic severity, fuel tamper status, and repair count.
- Swap suggestions rank free vehicles by same city/proximity, health state, utilization, and type match.

## API Contracts
This build has no network API. Internal repository functions are intentionally shaped like future API contracts:

```ts
interface Repository<TCreate, TRecord> {
  list(): Promise<TRecord[]>;
  create(input: TCreate): Promise<TRecord>;
  update(id: string, patch: Partial<TRecord>): Promise<TRecord>;
}
```

Future API responses should preserve existing field names or adapt at the repository boundary, not inside page components.

## Security Architecture
- Current build uses a simulated role selector/entry experience, not real authentication.
- Role separation is enforced by workspace routes and navigation filtering: owner-only links are never rendered in driver navigation.
- Driver pages consume only assigned-driver and assigned-vehicle records from repository selectors.
- Uploaded images are local previews/metadata only; no external upload, no public URL, and no secret handling in this build.

## Performance Considerations
- Keep seed data compact and normalized enough for instant client-side filtering.
- Use memoized derived rankings/metrics on pages with larger lists.
- Animate live-map vehicles with CSS transforms rather than interval-heavy DOM rewrites.
- Prefer SVG/CSS charts for low overhead and predictable rendering.

## Deployment Architecture
- Development preview runs as a scaffolded Next.js app.
- Production publish later uses the platform deploy flow; no deployment story is part of this build.
- When real storage is introduced, repository functions become the integration boundary for server/API routes.

## Development Environment
### Prerequisites
- Node.js 20+
- npm

### Setup Commands
```bash
npm install
npm run dev
npm run build
```

## UI Architecture
LetzRyd uses a role-aware, card-forward dashboard UI built with Next.js App Router, React client components, TypeScript, Tailwind CSS utilities, Lucide React icons, and custom CSS/SVG visualizations. The UI is intentionally implementation-ready: route pages compose domain-specific feature components, feature components consume typed repository selectors/actions, and shared layout primitives keep owner and driver experiences visually cohesive without sharing owner-only navigation with the driver workspace.

### UI Principles and State Management
- **Role boundary first** (`REQ-access-001`, `NFR-SEC-1`): owner routes under `/owner/*` render `ownerNavigation`; driver routes under `/driver/*` render `driverNavigation`. Driver pages must not import owner-only page components, owner navigation groups, fleet-wide analytics, profitability, access control, city comparison, or all-driver leaderboard widgets.
- **Repository-backed optimistic UI** (`REQ-drivers-001`, `REQ-driver-field-001`, `REQ-trips-001`, `REQ-experience-001`, `NFR-UX-1`, `NFR-DATA-1`): forms call typed repository create/update functions, optimistically insert the new record in local state, show `ConfirmationBanner`, and rely on repository persistence to survive refresh.
- **Client components only where interaction requires them**: forms, charts with hover, animated route playback, live vehicle movement, mobile navigation, assistant voice controls, and localStorage hydration use `"use client"`; static page shells and headings remain server components where possible.
- **Accessible premium density** (`REQ-experience-001`): dashboard pages use concise metric cards, semantic headings, visible status text in addition to color, and touch targets of at least 44px.
- **Data visualization without external providers** (`REQ-fleet-001`, `REQ-trips-001`, `REQ-owner-operations-001`): charts and map-style panels are SVG/CSS components that accept typed data arrays and render deterministic visuals.

### Design System
No `design/A-Design-System/tokens.css` exists in this greenfield project, and no package-level Tailwind config exists yet. Implement the visual system as Tailwind theme extensions plus matching CSS custom properties in `app/globals.css` so utility classes and custom SVG/CSS components share the same tokens.

#### Tailwind Theme Token Contract
```ts
// tailwind.config.ts theme.extend
colors: {
  brand: {
    50: '#eef7ff',
    100: '#d9edff',
    200: '#bce0ff',
    300: '#8ecbff',
    400: '#58abff',
    500: '#2f86ff',
    600: '#1767f2',
    700: '#1452c4',
    800: '#17479a',
    900: '#183f79',
    950: '#10284d'
  },
  ink: {
    50: '#f6f8fb',
    100: '#e9eef5',
    200: '#cfd9e8',
    300: '#a8b8ce',
    400: '#7b90ad',
    500: '#5c718f',
    600: '#465873',
    700: '#39475d',
    800: '#2f3b4d',
    900: '#1f2937',
    950: '#0b1220'
  },
  accent: {
    cyan: '#08b8d8',
    emerald: '#10b981',
    amber: '#f59e0b',
    rose: '#f43f5e',
    violet: '#8b5cf6',
    indigo: '#6366f1'
  },
  surface: {
    page: '#f4f7fb',
    panel: '#ffffff',
    elevated: '#ffffff',
    muted: '#eef3f8',
    inverse: '#0b1220'
  },
  status: {
    success: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626',
    info: '#2563eb',
    neutral: '#64748b'
  },
  service: {
    drivers: '#2563eb',
    vehicles: '#0891b2',
    trips: '#7c3aed',
    fleet: '#059669',
    workshop: '#ea580c',
    finance: '#ca8a04',
    alerts: '#e11d48',
    access: '#4f46e5',
    insurance: '#0d9488',
    assistant: '#9333ea'
  }
},
fontFamily: {
  sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  display: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui']
},
boxShadow: {
  card: '0 18px 45px rgba(15, 23, 42, 0.08)',
  glow: '0 20px 50px rgba(47, 134, 255, 0.20)'
},
borderRadius: {
  card: '1.25rem',
  control: '0.875rem'
}
```

#### CSS Custom Properties
```css
:root {
  --color-page: #f4f7fb;
  --color-panel: #ffffff;
  --color-ink: #0b1220;
  --color-muted: #64748b;
  --color-border: #dbe4ef;
  --color-brand: #1767f2;
  --color-success: #16a34a;
  --color-warning: #d97706;
  --color-danger: #dc2626;
  --radius-card: 20px;
  --radius-control: 14px;
  --shadow-card: 0 18px 45px rgba(15, 23, 42, 0.08);
}
```

#### Typography
| Token | Tailwind classes | Use |
|-------|------------------|-----|
| Display | `font-display text-4xl md:text-5xl font-extrabold tracking-tight text-ink-950` | Landing/role selector hero and major dashboard intro |
| Page title | `font-display text-2xl md:text-3xl font-bold text-ink-950` | Page header titles |
| Section title | `font-display text-lg md:text-xl font-bold text-ink-900` | Card groups and panels |
| Body | `text-sm md:text-base leading-6 text-ink-700` | Form help, descriptions, table copy |
| Small/meta | `text-xs font-medium uppercase tracking-wide text-ink-500` | Labels, timestamps, status metadata |
| Numeric metric | `font-display text-2xl md:text-3xl font-extrabold tabular-nums text-ink-950` | KPI cards and scores |

#### Spacing and Layout
- Base spacing unit: Tailwind 4px scale.
- Page gutters: `px-4 sm:px-6 lg:px-8`.
- Main content max width: `max-w-[1440px] mx-auto`.
- Card padding: `p-4 sm:p-5 lg:p-6`.
- Dense panel gaps: `gap-3 sm:gap-4`; dashboard grid gaps: `gap-4 lg:gap-6`.
- Breakpoints: mobile `<640px`, tablet `640px-1023px`, desktop `1024px-1279px`, wide `>=1280px`.

#### Service Color and Icon Map
| Service area | Token | Icon recommendation | Requirements |
|--------------|-------|---------------------|--------------|
| Drivers | `service.drivers` | `UsersRound`, `Trophy` | `REQ-drivers-001`, `REQ-experience-001` |
| Vehicles | `service.vehicles` | `CarFront`, `Gauge` | `REQ-vehicles-001`, `REQ-experience-001` |
| Trips | `service.trips` | `Route`, `PlayCircle` | `REQ-trips-001`, `REQ-experience-001` |
| Fleet/live map | `service.fleet` | `MapPinned`, `Truck` | `REQ-fleet-001`, `REQ-experience-001` |
| Workshop | `service.workshop` | `Wrench`, `CalendarDays` | `REQ-workshop-001`, `REQ-experience-001` |
| Finance/city | `service.finance` | `IndianRupee`, `BarChart3` | `REQ-owner-operations-001`, `REQ-experience-001` |
| Alerts | `service.alerts` | `BellRing`, `TriangleAlert` | `REQ-owner-operations-001`, `REQ-experience-001` |
| Access | `service.access` | `ShieldCheck`, `Activity` | `REQ-access-001`, `REQ-owner-operations-001` |
| Insurance | `service.insurance` | `FileHeart`, `ShieldAlert` | `REQ-owner-operations-001` |
| Assistant | `service.assistant` | `MessageCircleQuestion`, `Mic` | `REQ-driver-assistant-001` |

### Page Layouts
Every route must implement loading, empty, error, and populated states. Loading states use skeleton cards that preserve final layout dimensions. Empty states include one primary action where a record can be created. Error states use `RecoveryNotice` with a retry action and never show raw stack traces.

#### 1. Role Selection Landing (`/`)
- **Purpose**: Let a demo user enter either the fleet-owner cockpit or driver field workspace.
- **Requirements**: `REQ-access-001`, `REQ-experience-001`.
- **Layout**:
```text
+--------------------------------------------------------------------------------+
| LetzRyd logo                         Demo data badge        Reset demo data      |
|                                                                                |
|  Premium fleet operations, split by role                                       |
|  [Owner Cockpit Card]        [Driver Workspace Card]                            |
|  - full fleet oversight       - own trips/expenses                              |
|  - analytics/workshop         - assigned vehicle help                           |
|                                                                                |
|  Trust strip: persistent dummy records | role-safe navigation | sample assistant |
+--------------------------------------------------------------------------------+
```
- **Key interactions**: choose owner, choose driver, reset local demo data with confirmation.
- **States**: loading checks repository health; empty is not applicable; error shows storage recovery; populated shows role cards.
- **Responsive**: role cards stack on mobile and sit in two columns on tablet+.

#### 2. Owner Dashboard (`/owner`)
- **Purpose**: Provide a daily operating cockpit summary across drivers, vehicles, trips, fleet movement, workshop, finance, alerts, and insurance.
- **Requirements**: `REQ-access-001`, `REQ-drivers-001`, `REQ-vehicles-001`, `REQ-trips-001`, `REQ-fleet-001`, `REQ-workshop-001`, `REQ-owner-operations-001`, `REQ-experience-001`.
- **Layout**:
```text
+---------------- Sidebar ----------------+---------------- Main ------------------+
| Owner nav by service color              | Header: date, demo role, quick actions |
| Fleet Overview                          | KPI row: revenue | active vehicles |    |
| Drivers / Vehicles / Trips              | driver score avg | open alerts          |
| Fleet / Workshop / Finance              | Service card grid (8 cards)            |
| Alerts / Access / Insurance             | Live fleet mini-map | urgent alerts       |
+-----------------------------------------+----------------------------------------+
```
- **Key interactions**: navigate to service pages, quick add driver/trip, select live vehicle from mini-map, dismiss/read alerts.
- **States**: empty shows seeded setup recovery; loading skeleton includes KPI and card grid; error shows repository recovery notice; populated shows current metrics.
- **Responsive**: desktop fixed sidebar; tablet collapsible sidebar; mobile bottom navigation plus top menu.

#### 3. Owner Drivers and Leaderboard (`/owner/drivers` and `/owner/drivers/[id]`)
- **Purpose**: Onboard drivers, review score/rank, and inspect profile history.
- **Requirements**: `REQ-drivers-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Drivers                         [Add driver]                            |
+ Score summary cards: Avg score | Top driver | Incidents | Revenue              |
+-----------------------------+-----------------------------+--------------------+
| Driver onboarding drawer    | Driver list/table           | Leaderboard        |
| fields + photo indicator    | name/contact/license/vehicle| # rank + score     |
+-----------------------------+-----------------------------+--------------------+
| Detail route: Profile card | behavior summary | trip history | incident timeline   |
```
- **Key interactions**: open onboarding form, validate required fields, submit persistent driver, sort/search driver list, open profile, compare leaderboard ranks.
- **States**: empty list prompts add driver; loading skeleton for table and leaderboard; validation errors inline; populated list updates within 1 second after submit.
- **Responsive**: form opens as side drawer desktop and full-screen sheet mobile; leaderboard moves below table on mobile.

#### 4. Owner Vehicles and Vehicle Profile (`/owner/vehicles`, `/owner/vehicles/[id]`)
- **Purpose**: Inspect vehicle identity, assignment, operating condition, diagnostics, fuel, manual topics, and FAQs.
- **Requirements**: `REQ-vehicles-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Vehicles                         filters: status/type/city              |
+ Vehicle status cards: Healthy | Attention | Critical | Workshop                |
+ Vehicle grid/table ------------------------------------------------------------+
| Reg # | model/type | assigned driver | status pill | health ring | details       |
+ Detail profile ----------------------------------------------------------------+
| Identity card | Assignment | Live readings | Fuel metrics | Tamper status         |
| Health summary | Manual topics accordion | FAQ cards | Recent trips/repairs       |
+-------------------------------------------------------------------------------+
```
- **Key interactions**: filter vehicles, open profile, expand manual topics/FAQs, inspect diagnostics and fuel metrics.
- **States**: empty shows no vehicles and seed reset action; loading cards; error recovery; populated with health labels and status text.
- **Responsive**: grid cards replace table below `md`; diagnostics stack in one column mobile.

#### 5. Owner Trips, Planner, Playback, and Analytics (`/owner/trips`)
- **Purpose**: Create trips, review route details, replay completed routes, and analyze trip metrics/revenue.
- **Requirements**: `REQ-trips-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Trips                            [Plan trip]                            |
+ Planner panel: start | end | driver | vehicle | calculated dead km | submit      |
+ Trip list: status tabs planned/active/completed                                 |
+-----------------------------+------------------------------+-------------------+
| Route playback SVG map      | Metrics: duration/distance   | Revenue chart     |
| play/pause/scrubber         | completion rate              | bars/line         |
+-----------------------------+------------------------------+-------------------+
```
- **Key interactions**: submit route form, calculate dead kilometers before submit, select trip, play/pause route playback, scrub route timeline, filter by status.
- **States**: empty prompts first planned trip; loading skeleton; form errors for missing start/end; populated selected trip drives playback and analytics.
- **Responsive**: planner fields wrap; playback full width above metrics on mobile.

#### 6. Owner Fleet Status, Live Tracking, and Swap Assistant (`/owner/fleet`)
- **Purpose**: See current fleet operating categories, animated vehicle positions, and replacement recommendations.
- **Requirements**: `REQ-fleet-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Fleet                            status filters                          |
+ Status lanes: Occupied | Free | Deployed | Idle | Workshop                       |
+------------------------------+-----------------------------------------------+
| LiveFleetMap                 | Selected vehicle details                       |
| animated route lines/icons   | driver, vehicle #, speed, destination          |
+------------------------------+-----------------------------------------------+
| Swap assistant: workshop vehicle selector -> ranked replacements -> best badge   |
+--------------------------------------------------------------------------------+
```
- **Key interactions**: select moving vehicle, pause animations via reduced motion setting, filter by status, choose workshop-bound vehicle, accept/view replacement recommendation.
- **States**: empty no live vehicles; loading map shimmer; error if route data invalid; populated map keeps selected details visible during movement.
- **Responsive**: map aspect ratio `16:10` desktop and `4:3` mobile; details panel stacks below map on small screens.

#### 7. Owner Workshop (`/owner/workshop`)
- **Purpose**: Manage maintenance schedules, repair progress, bulletins, campaigns, calendar events, costs, and workshop performance.
- **Requirements**: `REQ-workshop-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Workshop                         tabs: Schedule | Repairs | Costs       |
+ Upcoming service timeline | Current repair Kanban | Calendar list              |
+ Bulletins and campaigns cards                                                   |
+-----------------------------+------------------------------+-------------------+
| Cost breakdown by vehicle   | Cost by workshop/brand       | Performance table |
+-----------------------------+------------------------------+-------------------+
```
- **Key interactions**: switch tabs, filter by vehicle/workshop, expand service event, compare workshop metrics.
- **States**: empty schedule prompts seed reset; loading timeline/table skeleton; populated with status badges; error recovery.
- **Responsive**: Kanban columns horizontally scroll on mobile with visible labels; cost charts stack.

#### 8. Owner Finance and City Performance (`/owner/profitability`)
- **Purpose**: Understand profitability, expense categories, and ranked city/area performance.
- **Requirements**: `REQ-owner-operations-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Profitability                    period selector                         |
+ KPI cards: revenue | expenses | profit | margin                                  |
+ Expense category chart: maintenance/insurance/fuel/tolls/penalties/workshop     |
+ City leaderboard: rank | city/area | revenue | expense | profit | utilization    |
+ Trend chart + insight cards                                                     |
```
- **Key interactions**: change period, hover/focus chart bars, sort city leaderboard, open city details.
- **States**: empty no financial records; loading charts; error recovery; populated rank ordering visible.
- **Responsive**: charts become horizontally scrollable SVG with accessible data table fallback.

#### 9. Owner Alerts, Access Control, Insurance and Accidents (`/owner/alerts`, `/owner/access-control`, `/owner/insurance`)
- **Purpose**: Prioritize operational warnings, inspect staff permissions/activity, and review insurance/accident risk records.
- **Requirements**: `REQ-owner-operations-001`, `REQ-access-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Alerts page: severity filter | alert cards | related entity links                |
+ Access page: role permission matrix | audit log | system events | user activity     |
+ Insurance page: policy cards | accident reports | plan-change timeline               |
```
- **Key interactions**: filter alerts by severity/type, mark reviewed in UI state, inspect permission matrix, search logs, open accident/insurance details.
- **States**: empty no pending alerts shows success state; loading tables; error recovery; populated with concrete pending/unusual conditions.
- **Responsive**: permission matrix scrolls horizontally with sticky first column; logs become cards on mobile.

#### 10. Driver Dashboard (`/driver`)
- **Purpose**: Give drivers a simplified home for field reporting, own trips, repair reports, assigned vehicle guidance, and assistant access.
- **Requirements**: `REQ-access-001`, `REQ-driver-field-001`, `REQ-trips-001`, `REQ-vehicles-001`, `REQ-driver-assistant-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Mobile-first header: Driver workspace | assigned vehicle | safety status        |
+ Quick actions: Log expense | Log trip | Report repair | Ask assistant          |
+ Assigned vehicle card: status, manual topics, FAQ shortcut                       |
+ My pending reimbursements | My recent trips | My open repair reports                 |
```
- **Key interactions**: tap quick action cards, view assigned vehicle, inspect own record statuses, navigate to assistant.
- **States**: empty recent lists show quick actions; loading skeleton cards; error storage recovery; populated own records only.
- **Responsive**: always mobile-friendly; desktop uses two-column content but no owner sidebar items.

#### 11. Driver Expenses and Reimbursements (`/driver/expenses`)
- **Purpose**: Submit persistent field expenses and track reimbursement status.
- **Requirements**: `REQ-driver-field-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Expenses                         [New expense]                          |
+ Expense form: amount | category | receipt upload metadata | notes | submit       |
+ Confirmation banner after accepted submit                                        |
+ Pending reimbursement list                  Reimbursed history                  |
| amount/category/receipt/status/time          amount/category/paid date/status   |
```
- **Key interactions**: validate amount/category, add receipt filename/preview indicator, submit persistent expense, filter by approval status.
- **States**: empty prompts first expense; loading list skeleton; validation errors inline; populated separates reimbursed from pending.
- **Responsive**: form appears before lists on mobile; two-column reimbursement layout on desktop.

#### 12. Driver Own Trips (`/driver/trips`)
- **Purpose**: Let drivers log their own basic trip without exposing fleet-wide analytics.
- **Requirements**: `REQ-trips-001`, `REQ-access-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: My Trips                                                              |
+ Basic trip form: start | end | calculated dead km | submit                    |
+ My trip cards: route, vehicle, status, dead km, created time                  |
+ Note: fleet analytics are owner-only and not rendered here                    |
```
- **Key interactions**: calculate dead kilometers, submit own trip, review own submitted trips after refresh.
- **States**: empty first-trip prompt; loading cards; error recovery; populated own trips only.
- **Responsive**: single-column mobile; cards in two columns tablet+.

#### 13. Driver Repairs and Assigned Vehicle (`/driver/repairs`, `/driver/vehicle`)
- **Purpose**: Report in-route issues and inspect assigned vehicle profile/guidance.
- **Requirements**: `REQ-driver-field-001`, `REQ-vehicles-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Repairs page: issue report form | photo indicators | open/closed reports       |
+ Vehicle page: identity | status | health | manual topics | FAQs | safe tips      |
```
- **Key interactions**: submit repair report with one or more photo names/previews, view open status and submitted time, expand vehicle manual topics.
- **States**: empty no reports; loading skeleton; validation errors; populated report list and assigned vehicle guidance.
- **Responsive**: repair form full width mobile; manual accordions use 44px row heights.

#### 14. Driver Vehicle Assistant (`/driver/assistant`)
- **Purpose**: Let drivers ask sample vehicle questions by typing or speaking and see/read sample responses.
- **Requirements**: `REQ-driver-assistant-001`, `REQ-vehicles-001`, `REQ-experience-001`.
- **Layout**:
```text
+ Header: Vehicle Assistant                  voice support status                 |
+ Suggested questions chips: warning light | noise | tyre | battery              |
+ Chat transcript: driver/user messages and sample assistant responses            |
+ Composer: editable recognized text | type input | mic button | send | read aloud |
+ Read-aloud indicator: speaking/paused/not supported                             |
```
- **Key interactions**: select suggested question, type and submit, start/stop speech recognition, edit recognized speech, submit voice question, trigger/cancel read-aloud.
- **States**: empty transcript with suggestions; listening state with live recognized text; unsupported voice notice; loading assistant response bubble; populated conversation persists for the session.
- **Responsive**: composer sticks to bottom on mobile; transcript uses accessible live regions.

### Primary User Flows
```text
Demo entry → Choose Owner → Owner Dashboard → Drivers → Add Driver → Confirmation → Driver appears in list → Refresh → Driver remains visible
```
Requirements: `REQ-access-001`, `REQ-drivers-001`, `REQ-experience-001`, `NFR-UX-1`, `NFR-DATA-1`.

```text
Demo entry → Choose Owner → Trips → Plan Trip → Calculated dead km shown → Trip list → Select completed trip → Playback → Analytics
```
Requirements: `REQ-trips-001`, `REQ-experience-001`.

```text
Demo entry → Choose Owner → Fleet → Live Tracking → Select moving vehicle → Details panel → Workshop-bound vehicle → Swap assistant recommendation
```
Requirements: `REQ-fleet-001`, `REQ-experience-001`.

```text
Demo entry → Choose Driver → Expenses → Submit expense with receipt indicator → Confirmation → Pending reimbursement → Refresh → Expense remains visible
```
Requirements: `REQ-access-001`, `REQ-driver-field-001`, `REQ-experience-001`, `NFR-UX-1`, `NFR-DATA-1`.

```text
Demo entry → Choose Driver → Assistant → Speak question → Recognized editable text → Submit → Sample answer → Read-aloud indicator
```
Requirements: `REQ-driver-assistant-001`, `REQ-experience-001`.

### Component Catalog
Component APIs are TypeScript contracts. Implementers may refine field imports from `lib/data/types.ts`, but props should keep these shapes and requirement traces.

#### Layout Components

##### `AppShell`
- **Path**: `components/layout/AppShell.tsx`
- **Requirements**: `REQ-access-001`, `REQ-experience-001`.
- **Props/API**:
```ts
type WorkspaceRole = 'owner' | 'driver';
interface AppShellProps {
  role: WorkspaceRole;
  navigation: NavigationItem[];
  children: React.ReactNode;
  activePath?: string;
  repositoryStatus?: 'loading' | 'ready' | 'recovered' | 'error';
}
```
- **State**: mobile navigation open/closed; reduced-motion detection; repository recovery notice visibility.
- **Interactions**: toggles sidebar/drawer, closes drawer on route selection, exposes skip-to-content link.
- **Accessibility**: `header`, `nav`, `main` landmarks; `aria-current="page"`; focus trap only while mobile drawer is open; Escape closes drawer.

##### `WorkspaceHeader`
- **Path**: `components/layout/WorkspaceHeader.tsx`
- **Requirements**: `REQ-access-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface WorkspaceHeaderProps {
  role: 'owner' | 'driver';
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: string;
}
```
- **State**: none.
- **Interactions**: renders action buttons, role badge, optional date/status text.
- **Accessibility**: one `h1` per page; action group uses `aria-label` when multiple icon-only actions exist.

##### `RoleAwareNavigation`
- **Path**: `components/layout/RoleAwareNavigation.tsx`
- **Requirements**: `REQ-access-001`, `REQ-experience-001`, `NFR-SEC-1`.
- **Props/API**:
```ts
interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
  serviceColor: keyof typeof serviceColorMap;
  description?: string;
  ownerOnly?: boolean;
  driverOnly?: boolean;
}
interface RoleAwareNavigationProps {
  role: 'owner' | 'driver';
  items: NavigationItem[];
  activePath: string;
  orientation?: 'sidebar' | 'bottom' | 'drawer';
}
```
- **State**: none; items must already be role scoped.
- **Interactions**: keyboard arrow navigation optional, Tab order follows visual order.
- **Accessibility**: nav has role-specific label (`Owner workspace navigation` or `Driver workspace navigation`); icon-only collapsed labels remain available to screen readers.

##### `PageSection`
- **Path**: `components/layout/PageSection.tsx`
- **Requirements**: `REQ-experience-001`.
- **Props/API**:
```ts
interface PageSectionProps {
  title: string;
  description?: string;
  requirements: string[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}
```
- **State**: none.
- **Interactions**: optional actions area.
- **Accessibility**: uses semantic `section` with `aria-labelledby`.

##### `ConfirmationBanner`
- **Path**: `components/layout/ConfirmationBanner.tsx`
- **Requirements**: `REQ-experience-001`, `REQ-drivers-001`, `REQ-driver-field-001`, `REQ-trips-001`.
- **Props/API**:
```ts
interface ConfirmationBannerProps {
  type: 'driver' | 'expense' | 'trip' | 'repair-report' | 'generic';
  recordLabel: string;
  visible: boolean;
  onDismiss?: () => void;
}
```
- **State**: auto-dismiss timer if `onDismiss` provided; do not auto-dismiss before 5 seconds.
- **Interactions**: dismiss by button/Escape when focused.
- **Accessibility**: `role="status"` for success; text names the submitted record type and label.

#### Feature Components

##### `RoleSelectionCards`
- **Path**: `components/cards/RoleSelectionCards.tsx`
- **Requirements**: `REQ-access-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface RoleSelectionCardsProps {
  onSelectRole?: (role: 'owner' | 'driver') => void;
  ownerHref: string;
  driverHref: string;
}
```
- **State**: hover/focus visual only.
- **Interactions**: click/Enter on owner or driver card navigates to role route.
- **Accessibility**: cards are links with clear text; no card relies on color alone to indicate role.

##### `ServiceCardGrid`
- **Path**: `components/cards/ServiceCardGrid.tsx`
- **Requirements**: `REQ-experience-001`, traces to all service-area REQ IDs represented by cards.
- **Props/API**:
```ts
interface ServiceCard {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: ServiceColorKey;
  metric?: string;
  requirements: string[];
}
interface ServiceCardGridProps { cards: ServiceCard[]; columns?: 2 | 3 | 4; }
```
- **State**: none.
- **Interactions**: cards link to pages; optional metric announced as part of link text.
- **Accessibility**: each card is a single focus target; icon is decorative unless it conveys unique status.

##### `MetricCard`
- **Path**: `components/cards/MetricCard.tsx`
- **Requirements**: `REQ-drivers-001`, `REQ-vehicles-001`, `REQ-trips-001`, `REQ-fleet-001`, `REQ-workshop-001`, `REQ-owner-operations-001`, `REQ-driver-field-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface MetricCardProps {
  label: string;
  value: string | number;
  trend?: { direction: 'up' | 'down' | 'flat'; label: string; tone?: 'good' | 'bad' | 'neutral' };
  icon?: LucideIcon;
  serviceColor?: ServiceColorKey;
}
```
- **State**: none.
- **Interactions**: optional click only when wrapped by a parent link.
- **Accessibility**: trends include text and icon; numbers use `tabular-nums`.

##### `DriverOnboardingForm`
- **Path**: `components/forms/DriverOnboardingForm.tsx`
- **Requirements**: `REQ-drivers-001`, `REQ-experience-001`, `NFR-DATA-1`.
- **Props/API**:
```ts
interface DriverOnboardingInput {
  name: string;
  contactNumber: string;
  licenseNumber: string;
  assignedVehicleId: string;
  joiningDate: string;
  photoName?: string;
}
interface DriverOnboardingFormProps {
  vehicles: Vehicle[];
  onSubmit: (input: DriverOnboardingInput) => Promise<Driver>;
  onSuccess?: (driver: Driver) => void;
}
```
- **State**: form values, field errors, submitting flag, photo filename/preview metadata.
- **Interactions**: validates required fields, disables duplicate submit while pending, calls repository, resets after success, triggers `ConfirmationBanner`.
- **Accessibility**: labels linked by `htmlFor`; error text referenced via `aria-describedby`; file input has accepted image types but stores metadata only.

##### `DriverLeaderboard`
- **Path**: `components/cards/DriverLeaderboard.tsx`
- **Requirements**: `REQ-drivers-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface RankedDriver {
  driver: Driver;
  score: number;
  rank: number;
  behaviorSummary: string;
}
interface DriverLeaderboardProps {
  drivers: RankedDriver[];
  onSelectDriver?: (driverId: string) => void;
}
```
- **State**: selected driver id if controlled by component.
- **Interactions**: click row to open profile; supports keyboard selection.
- **Accessibility**: rank and score are text; list/table has caption `Driver leaderboard ordered by score`.

##### `DriverProfilePanel`
- **Path**: `components/cards/DriverProfilePanel.tsx`
- **Requirements**: `REQ-drivers-001`.
- **Props/API**:
```ts
interface DriverProfilePanelProps {
  driver: Driver;
  score: number;
  rank?: number;
  history: DriverHistoryEvent[];
  assignedVehicle?: Vehicle;
}
```
- **State**: expanded history sections.
- **Interactions**: expand/collapse behavior, trip, and incident history.
- **Accessibility**: accordions use `button` controls with `aria-expanded`.

##### `VehicleProfilePanel`
- **Path**: `components/cards/VehicleProfilePanel.tsx`
- **Requirements**: `REQ-vehicles-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface VehicleProfilePanelProps {
  vehicle: Vehicle;
  assignedDriver?: Driver;
  manualTopics: VehicleManualTopic[];
  diagnostic?: DiagnosticReading;
  fuelEntries: FuelEntry[];
  recentTrips?: Trip[];
  repairs?: RepairJob[];
  viewerRole: 'owner' | 'driver';
}
```
- **State**: expanded manual topics and FAQ items.
- **Interactions**: filter manual topics by category, expand FAQ, display tamper/health status.
- **Accessibility**: health and tamper statuses include text labels; diagnostic values have units.

##### `TripPlannerForm`
- **Path**: `components/forms/TripPlannerForm.tsx`
- **Requirements**: `REQ-trips-001`, `REQ-experience-001`, `NFR-DATA-1`.
- **Props/API**:
```ts
interface TripPlannerInput {
  driverId?: string;
  vehicleId?: string;
  startLocation: string;
  endLocation: string;
  ownerVisible: boolean;
}
interface TripPlannerFormProps {
  role: 'owner' | 'driver';
  drivers?: Driver[];
  vehicles?: Vehicle[];
  calculateDeadKm: (start: string, end: string) => number;
  onSubmit: (input: TripPlannerInput) => Promise<Trip>;
}
```
- **State**: form values, calculated dead kilometers, submitting flag, validation errors.
- **Interactions**: recalculates dead kilometers when locations change, submits owner planned trip or driver own trip, hides owner-only driver/vehicle assignment when role is driver unless already assigned.
- **Accessibility**: calculated output uses `aria-live="polite"`.

##### `TripPlaybackPanel`
- **Path**: `components/maps/TripPlaybackPanel.tsx`
- **Requirements**: `REQ-trips-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface TripPlaybackPanelProps {
  trip: Trip;
  routePoints: RoutePoint[];
  autoPlay?: boolean;
  reducedMotion?: boolean;
}
```
- **State**: playing/paused, current segment index, scrubber value.
- **Interactions**: play, pause, restart, scrub; respects reduced motion by disabling autoplay.
- **Accessibility**: controls are buttons with labels; route summary text is available for screen readers.

##### `TripAnalyticsSummary`
- **Path**: `components/charts/TripAnalyticsSummary.tsx`
- **Requirements**: `REQ-trips-001`, `REQ-owner-operations-001` where revenue is shown.
- **Props/API**:
```ts
interface TripAnalyticsSummaryProps {
  trips: Trip[];
  averageDurationMinutes: number;
  averageDistanceKm: number;
  completionRate: number;
  revenueSeries: Array<{ label: string; value: number }>;
}
```
- **State**: focused chart datum.
- **Interactions**: hover/focus chart points/bars.
- **Accessibility**: chart includes `<title>`, `<desc>`, and data table fallback.

##### `FleetLiveMap`
- **Path**: `components/maps/FleetLiveMap.tsx`
- **Requirements**: `REQ-fleet-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface FleetLiveMapProps {
  vehicles: LiveVehicle[];
  vehicleLookup: Record<string, Vehicle>;
  driverLookup: Record<string, Driver>;
  selectedVehicleId?: string;
  onSelectVehicle: (vehicleId: string) => void;
  reducedMotion?: boolean;
}
```
- **State**: animation progress if not driven externally; focused vehicle marker.
- **Interactions**: select moving vehicle marker, keyboard navigate markers, pause motion under reduced motion.
- **Accessibility**: map panel has textual list alternative; markers are buttons with labels containing driver, vehicle number, speed, and destination.

##### `FleetStatusLanes`
- **Path**: `components/cards/FleetStatusLanes.tsx`
- **Requirements**: `REQ-fleet-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface FleetStatusLanesProps {
  vehiclesByStatus: Record<'occupied' | 'free' | 'deployed' | 'idle' | 'workshop', Vehicle[]>;
  onSelectVehicle?: (vehicleId: string) => void;
}
```
- **State**: active filter/status lane.
- **Interactions**: select status lane and vehicle card.
- **Accessibility**: lane counts announced in headings; status labels use text and icons.

##### `SwapAssistantPanel`
- **Path**: `components/cards/SwapAssistantPanel.tsx`
- **Requirements**: `REQ-fleet-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface SwapSuggestion {
  vehicle: Vehicle;
  score: number;
  reasons: string[];
  proximityLabel: string;
  recommendation: 'best' | 'good' | 'backup';
}
interface SwapAssistantPanelProps {
  workshopVehicle?: Vehicle;
  assignedDriver?: Driver;
  suggestions: SwapSuggestion[];
  onSelectWorkshopVehicle?: (vehicleId: string) => void;
}
```
- **State**: selected workshop vehicle id.
- **Interactions**: choose workshop-bound vehicle, reveal ranked replacements, mark best recommendation visually.
- **Accessibility**: recommendation rank and reasons are text; no color-only ranking.

##### `WorkshopOperationsPanel`
- **Path**: `components/cards/WorkshopOperationsPanel.tsx`
- **Requirements**: `REQ-workshop-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface WorkshopOperationsPanelProps {
  maintenanceEvents: MaintenanceEvent[];
  repairJobs: RepairJob[];
  bulletins: Bulletin[];
  campaigns: Campaign[];
  calendarEvents: MaintenanceEvent[];
}
```
- **State**: active tab (`schedule`, `repairs`, `bulletins`, `calendar`).
- **Interactions**: switch tab, expand event/job details, filter by status.
- **Accessibility**: tabs follow WAI-ARIA tabs pattern or use plain links/buttons with visible selected state.

##### `MaintenanceCostBreakdown`
- **Path**: `components/charts/MaintenanceCostBreakdown.tsx`
- **Requirements**: `REQ-workshop-001`, `REQ-owner-operations-001`.
- **Props/API**:
```ts
interface MaintenanceCostBreakdownProps {
  byVehicle: Array<{ vehicleId: string; label: string; cost: number }>;
  byWorkshop: Array<{ workshopName: string; cost: number }>;
  byBrand: Array<{ brand: string; cost: number }>;
}
```
- **State**: active breakdown dimension.
- **Interactions**: switch dimension, hover/focus bar.
- **Accessibility**: chart data table and currency formatting.

##### `WorkshopPerformanceTable`
- **Path**: `components/cards/WorkshopPerformanceTable.tsx`
- **Requirements**: `REQ-workshop-001`.
- **Props/API**:
```ts
interface WorkshopPerformanceTableProps {
  rows: Array<{
    workshopName: string;
    averageRepairTimeHours: number;
    averageCost: number;
    repeatRepairRate: number;
    onTimeDeliveryRate: number;
  }>;
}
```
- **State**: sort key/direction.
- **Interactions**: sort by each metric.
- **Accessibility**: table headers are buttons with `aria-sort`.

##### `ProfitabilityDashboard`
- **Path**: `components/charts/ProfitabilityDashboard.tsx`
- **Requirements**: `REQ-owner-operations-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface ProfitabilityDashboardProps {
  summary: ProfitabilitySummary;
  expenseCategories: ExpenseCategory[];
  cityPerformance: CityPerformance[];
  period: 'week' | 'month' | 'quarter';
  onPeriodChange: (period: 'week' | 'month' | 'quarter') => void;
}
```
- **State**: selected period, active chart segment.
- **Interactions**: period selector, city sort, chart focus.
- **Accessibility**: expense categories use labels and values; city leaderboard has visible rank numbers.

##### `OperationalAlertsList`
- **Path**: `components/cards/OperationalAlertsList.tsx`
- **Requirements**: `REQ-owner-operations-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface OperationalAlertsListProps {
  alerts: OperationalAlert[];
  onSelectAlert?: (alertId: string) => void;
  onMarkReviewed?: (alertId: string) => void;
}
```
- **State**: severity filter and reviewed filter.
- **Interactions**: filter by severity/type, open related entity, mark reviewed in UI state.
- **Accessibility**: severity text included; urgent alerts can use `role="status"` only when newly generated.

##### `AccessControlMatrix`
- **Path**: `components/cards/AccessControlMatrix.tsx`
- **Requirements**: `REQ-access-001`, `REQ-owner-operations-001`.
- **Props/API**:
```ts
interface AccessControlMatrixProps {
  roles: StaffRole[];
  permissions: Permission[];
  auditEntries: AuditEntry[];
  systemEvents: SystemEvent[];
  userActivity: UserActivity[];
}
```
- **State**: selected role, log search query.
- **Interactions**: select role, search/filter logs, inspect permission descriptions.
- **Accessibility**: matrix has sticky row/column headers; checkmarks include screen-reader text (`Allowed`, `Not allowed`).

##### `InsuranceAccidentPanel`
- **Path**: `components/cards/InsuranceAccidentPanel.tsx`
- **Requirements**: `REQ-owner-operations-001`.
- **Props/API**:
```ts
interface InsuranceAccidentPanelProps {
  insuranceRecords: InsuranceRecord[];
  accidentReports: AccidentReport[];
}
```
- **State**: selected record/report id.
- **Interactions**: open policy, open accident report, view related plan changes.
- **Accessibility**: dates and policy statuses are text; timeline is ordered list.

##### `DriverExpenseForm`
- **Path**: `components/forms/DriverExpenseForm.tsx`
- **Requirements**: `REQ-driver-field-001`, `REQ-experience-001`, `NFR-DATA-1`.
- **Props/API**:
```ts
interface DriverExpenseInput {
  amount: number;
  category: 'fuel' | 'toll' | 'parking' | 'repair' | 'food' | 'other';
  receiptName?: string;
  notes?: string;
}
interface DriverExpenseFormProps {
  onSubmit: (input: DriverExpenseInput) => Promise<DriverExpense>;
  onSuccess?: (expense: DriverExpense) => void;
}
```
- **State**: amount/category/receipt/notes, validation errors, submitting flag.
- **Interactions**: upload receipt metadata, submit, clear form, show pending approval status.
- **Accessibility**: numeric amount has inputmode decimal; errors announced with `aria-live="polite"`.

##### `ReimbursementStatusList`
- **Path**: `components/cards/ReimbursementStatusList.tsx`
- **Requirements**: `REQ-driver-field-001`.
- **Props/API**:
```ts
interface ReimbursementStatusListProps {
  expenses: DriverExpense[];
  mode: 'pending' | 'reimbursed' | 'all';
}
```
- **State**: selected approval-status filter.
- **Interactions**: filter pending/approved/rejected/reimbursed.
- **Accessibility**: status pills include text; lists use headings for pending and reimbursed groups.

##### `RepairReportForm`
- **Path**: `components/forms/RepairReportForm.tsx`
- **Requirements**: `REQ-driver-field-001`, `REQ-experience-001`, `NFR-DATA-1`.
- **Props/API**:
```ts
interface RepairReportInput {
  vehicleId: string;
  description: string;
  photoNames: string[];
}
interface RepairReportFormProps {
  assignedVehicle: Vehicle;
  onSubmit: (input: RepairReportInput) => Promise<RepairReport>;
  onSuccess?: (report: RepairReport) => void;
}
```
- **State**: description, photo metadata list, validation errors, submitting flag.
- **Interactions**: add/remove photo names/previews, submit open report, show confirmation.
- **Accessibility**: textarea label describes minimum useful detail; photo list removal buttons have names.

##### `RepairReportList`
- **Path**: `components/cards/RepairReportList.tsx`
- **Requirements**: `REQ-driver-field-001`.
- **Props/API**:
```ts
interface RepairReportListProps {
  reports: RepairReport[];
  vehiclesById: Record<string, Vehicle>;
}
```
- **State**: status filter.
- **Interactions**: filter open/closed reports, expand details.
- **Accessibility**: submitted time and status rendered as text; report cards are ordered by created time.

##### `DriverAssistantChat`
- **Path**: `components/assistant/DriverAssistantChat.tsx`
- **Requirements**: `REQ-driver-assistant-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface DriverAssistantChatProps {
  messages: AssistantMessage[];
  suggestedQuestions: string[];
  askAssistant: (question: string, source: 'typed' | 'spoken') => Promise<AssistantMessage>;
  speechSupported: boolean;
  speechSynthesisSupported: boolean;
}
```
- **State**: input text, recognized speech text, listening flag, response loading flag, read-aloud status (`idle`, `speaking`, `paused`, `unsupported`), local transcript.
- **Interactions**: submit typed question, select suggestion chip, start/stop microphone, edit recognized text, submit spoken question, start/cancel read-aloud.
- **Accessibility**: transcript uses `aria-live="polite"`; mic and read buttons expose pressed/busy states; unsupported speech notice is visible and non-blocking.

#### UI Primitives
Use custom primitives because no UI component library is part of the decided stack. These primitives must be minimal wrappers around semantic HTML with Tailwind variants.

##### `Button`
- **Requirements**: `REQ-experience-001` and all form/action requirements.
- **Props/API**:
```ts
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
}
```
- **Accessibility**: never render icon-only without `aria-label`; loading state uses `aria-busy` and preserves button width.

##### `Input`, `Select`, `Textarea`, `FileMetadataInput`
- **Requirements**: `REQ-drivers-001`, `REQ-driver-field-001`, `REQ-trips-001`, `REQ-experience-001`.
- **Props/API**:
```ts
interface FieldChromeProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}
```
- **Accessibility**: label, hint, and error ids wired to controls; errors visible without relying on color.

##### `Card`
- **Requirements**: `REQ-experience-001`.
- **Props/API**:
```ts
interface CardProps {
  children: React.ReactNode;
  tone?: 'default' | 'brand' | ServiceColorKey | 'success' | 'warning' | 'danger';
  interactive?: boolean;
  className?: string;
}
```
- **Accessibility**: use `article` only when standalone; use `div` for layout grouping; interactive cards must be links/buttons, not clickable divs.

##### `StatusBadge`
- **Requirements**: all domain status views (`REQ-vehicles-001`, `REQ-fleet-001`, `REQ-workshop-001`, `REQ-driver-field-001`, `REQ-owner-operations-001`).
- **Props/API**:
```ts
interface StatusBadgeProps {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  icon?: LucideIcon;
}
```
- **Accessibility**: visible text required; color is supplemental.

##### `DataTable`
- **Requirements**: `REQ-drivers-001`, `REQ-workshop-001`, `REQ-owner-operations-001`, `REQ-access-001`.
- **Props/API**:
```ts
interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
}
interface DataTableProps<T> {
  caption: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  onRowSelect?: (row: T) => void;
}
```
- **Accessibility**: table caption required; sortable headers set `aria-sort`; mobile card fallback keeps same labels.

##### `EmptyState`, `Skeleton`, `RecoveryNotice`
- **Requirements**: `REQ-experience-001`, `NFR-PERF-1`.
- **Props/API**:
```ts
interface EmptyStateProps { title: string; description: string; action?: React.ReactNode; icon?: LucideIcon; }
interface SkeletonProps { variant: 'card' | 'table' | 'chart' | 'map' | 'form'; rows?: number; }
interface RecoveryNoticeProps { title: string; description: string; actionLabel?: string; onAction?: () => void; }
```
- **Accessibility**: skeleton containers set `aria-hidden`; loading region sets `aria-busy` on parent; recovery notice uses `role="alert"` only for blocking failures.

### Responsive Strategy
- **Navigation**:
  - Desktop `lg+`: persistent left sidebar, 280px width, role badge at top, service groups below.
  - Tablet `sm-lg`: collapsible drawer triggered from header.
  - Mobile `<640px`: compact header plus bottom navigation for top 4 role-specific actions; overflow menu opens full drawer.
- **Dashboard grids**:
  - KPI cards: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`.
  - Service cards: `grid-cols-1 md:grid-cols-2 xl:grid-cols-4`.
  - Main/detail splits: single column mobile, `lg:grid-cols-[minmax(0,1fr)_360px]` desktop.
- **Forms**:
  - Use single-column fields on mobile; two-column field groups at `md+`.
  - Submit actions are sticky to the bottom of mobile drawers/sheets when forms are long.
- **Tables and charts**:
  - Tables convert to labeled cards on mobile unless a matrix requires horizontal scroll.
  - SVG charts keep data labels accessible and use horizontal scrolling when width is necessary for readability.
- **Map and playback**:
  - Live map uses aspect ratios instead of fixed heights: `aspect-[4/3]` mobile, `aspect-[16/10]` desktop.
  - Selected vehicle/trip detail panel stacks below the visualization on mobile.
- **Reduced motion**:
  - Respect `prefers-reduced-motion`; disable autoplay route playback and switch moving vehicle icons to step updates with clear status text.

### Accessibility
LetzRyd must meet WCAG 2.1 AA for the demo UI.

- **Keyboard navigation**: all controls, cards that navigate, map markers, playback controls, assistant controls, tabs, accordions, and table sorting controls are reachable by keyboard and show visible focus rings (`focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2`).
- **Semantic structure**: each page has one `h1`; sections use ordered heading levels; tables use captions and headers; nav/main/header landmarks are present.
- **Color contrast**: text on white or tinted surfaces must meet 4.5:1 for normal text and 3:1 for large text/icons. Service colors are accents; primary text remains `ink-900/950`.
- **No color-only status**: all health, tamper, reimbursement, alert, repair, vehicle, and recommendation statuses include visible labels and optional icons.
- **Live updates**: confirmation banners use `role="status"`; form validation summary or field errors use `aria-live="polite"`; chat transcript uses polite live region updates.
- **Motion safety**: live map motion and route playback respect `prefers-reduced-motion`; provide play/pause controls and avoid flashing effects.
- **Forms**: every input has a persistent label; required fields are indicated textually; errors are tied via `aria-describedby`; submit buttons indicate loading state.
- **Touch targets**: mobile actions, nav items, map markers, assistant buttons, and accordions use at least 44px target size.
- **Voice assistant fallback**: if speech recognition or synthesis is unsupported, the UI presents a visible notice and leaves typed chat fully functional (`REQ-driver-assistant-001`).
- **Role separation assurance**: driver workspace labels, links, and empty states must not mention owner-only analytics, profitability, all-driver ranking, access-control matrices, city comparison, or fleet-wide reports except the static note that those views are owner-only in implementation/test documentation.

## Architecture Decision Records (ADRs)
### ADR-001: Use Next.js App Router with Tailwind for the dashboard shell
- **Context**: LetzRyd needs a route-rich, premium interface with owner and driver workspaces, forms, cards, dashboards, maps, charts, and detail pages.
- **Options Considered**: Next.js App Router; Vite React SPA; Astro content-first app.
- **Decision**: Use Next.js App Router with TypeScript and Tailwind CSS.
- **Rationale**: Next.js provides strong route organization for two role workspaces and is a vetted scaffold target. Tailwind gives rapid, cohesive visual polish without introducing a component framework that may constrain custom dashboard layouts.
- **Consequences**: Client-heavy interactive widgets must be explicit client components, but routing, layouts, and build tooling remain simple.
- **Affected Requirements**: REQ-access-001, REQ-experience-001

### ADR-002: Persist dummy data in a local repository backed by localStorage
- **Context**: The user requires records added during a session, such as new drivers and expenses, to survive refresh or reopening while all data remains dummy for now.
- **Options Considered**: In-memory React state; localStorage-backed repository; immediate database/API integration.
- **Decision**: Use a typed repository backed by versioned localStorage.
- **Rationale**: localStorage is the simplest persistence mechanism for a UI-first demo and can be replaced by API calls behind the repository boundary later.
- **Consequences**: Data is per-browser and not multi-user, which is acceptable for dummy data. Repository versioning is required to recover safely from schema changes.
- **Affected Requirements**: REQ-drivers-001, REQ-driver-field-001, REQ-trips-001

### ADR-003: Use CSS/SVG-first charts and map-style visuals
- **Context**: LetzRyd needs revenue charts, analytics summaries, route playback, and live-map-style vehicle motion without requiring real map provider setup.
- **Options Considered**: Google Maps/Mapbox integration; chart/map libraries; custom CSS/SVG visualizations.
- **Decision**: Use custom SVG/CSS visualizations for the first build.
- **Rationale**: This avoids API keys and heavy dependencies while still delivering polished, animated visuals and deterministic dummy route behavior.
- **Consequences**: The map is visually similar to a live map but not geospatially accurate. A real provider can later replace the map component behind the same vehicle route data.
- **Affected Requirements**: REQ-fleet-001, REQ-trips-001, REQ-owner-operations-001, REQ-experience-001

### ADR-004: Enforce role separation through route and navigation boundaries
- **Context**: Drivers must not see owner-wide profitability, all-driver leaderboard, access control, city comparison, or full fleet analytics.
- **Options Considered**: Single dashboard with conditional panels; separate route namespaces; real authentication and authorization.
- **Decision**: Use separate `/owner/*` and `/driver/*` route namespaces with separate navigation definitions for the dummy-data build.
- **Rationale**: Route namespaces make the separation obvious, testable, and easy to replace with real auth guards later.
- **Consequences**: Simulated role switching is sufficient for this build, but production auth must later add server-side authorization.
- **Affected Requirements**: REQ-access-001, REQ-driver-field-001, REQ-driver-assistant-001

### ADR-005: Use progressive browser speech support for the assistant
- **Context**: Drivers should be able to speak a vehicle problem and hear the response read aloud, but real AI is out of scope.
- **Options Considered**: Web Speech API with fallback; third-party speech SDK; typed-only assistant.
- **Decision**: Use Web Speech API speech recognition and speech synthesis when available, with a typed fallback and visible unsupported-state notice.
- **Rationale**: Native browser APIs provide the requested interaction affordance without credentials or external integration.
- **Consequences**: Voice features vary by browser; typed chat remains the reliable baseline.
- **Affected Requirements**: REQ-driver-assistant-001

### ADR-006: Keep media uploads as local preview metadata in the first build
- **Context**: Driver photos, receipt photos, and repair photos are required in forms, but real storage is out of scope for dummy data.
- **Options Considered**: S3-backed upload route; base64 localStorage storage; filename/object URL metadata.
- **Decision**: Store local preview metadata and filenames, not binary uploads.
- **Rationale**: This preserves the form UX and data shape without risking oversized localStorage records or premature storage work.
- **Consequences**: Photos are represented by indicators/previews in the session; future S3 integration should replace this at the repository/media adapter boundary.
- **Affected Requirements**: REQ-drivers-001, REQ-driver-field-001
