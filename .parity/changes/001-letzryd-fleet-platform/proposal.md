# Proposal: 001-letzryd-fleet-platform

## Problem Statement

Fleet owners need a single operational cockpit for drivers, vehicles, trips, live fleet movement, workshop work, profitability, alerts, access activity, and insurance events, while drivers need a separate lightweight workspace for field reporting and vehicle help. Without this role separation and persistent demo data, the product cannot demonstrate daily fleet operations or preserve records created during a session.

## Epic Decomposition

### EPIC-1: Role-Separated Demo Foundation (Foundation)
- **Description**: Establishes the owner and driver workspace shell, role-specific navigation, durable demo record behavior, confirmation feedback, and the visual system used by every later service area.
- **Sequencing**: Must be first — it delivers a deployable vertical slice where an owner and driver can switch into separate workspaces and create at least one persistent demo record.
- **Requirements**: REQ-access-001, REQ-experience-001
- **Delivers**: A viewable LetzRyd product shell with role separation, premium service cards, adaptive navigation, and persistent session-created records.

### EPIC-2: Fleet Owner Operating Cockpit
- **Description**: Delivers the owner workspace for driver management, vehicle profiles, trip planning and analytics, fleet status and live tracking, workshop operations, financial oversight, alerts, access logs, and insurance or accident review.
- **Depends on**: EPIC-1
- **Requirements**: REQ-drivers-001, REQ-vehicles-001, REQ-trips-001, REQ-fleet-001, REQ-workshop-001, REQ-owner-operations-001
- **Delivers**: A fleet owner dashboard that can demonstrate daily operational review and decision support across the full dummy fleet.

### EPIC-3: Driver Field Workspace and Vehicle Help
- **Description**: Delivers the driver-only workspace for expenses, reimbursements, own trip logging, in-route repair reporting, assigned vehicle guidance, and typed or spoken assistant interactions.
- **Depends on**: EPIC-1, EPIC-2
- **Requirements**: REQ-driver-field-001, REQ-driver-assistant-001
- **Delivers**: A simplified driver app experience that supports field reporting and vehicle questions without exposing fleet-wide owner data.

## Non-Functional Requirements

- **NFR-PERF-1** (performance): The primary owner dashboard and primary driver dashboard should present initial meaningful content within 2 seconds using the planned dummy record set.
- **NFR-UX-1** (interaction): Every accepted form submission should show confirmation feedback and update the relevant list within 1 second.
- **NFR-SEC-1** (role separation): The driver workspace should expose 0 fleet-wide owner-only pages, including profitability, all-driver leaderboard, access control, city comparison, and full-fleet analytics.
- **NFR-DATA-1** (data integrity): Every session-created demo record should have a stable unique identifier, created timestamp, and enough structured fields to map to a later real response without changing the visible form fields.

## Tech Stack

### Decided (architect must honor these — non-negotiable)
- Browser-based web application: The build target is an interactive dashboard interface.
- Persistent dummy records: The request requires records added during a session, such as new drivers, to remain after refresh or reopening.
- Sample-only assistant responses: The request calls for dummy vehicle questions and answers that can later be replaced by a real response source.

### Open (architect decides via ADR in design.md)
- Client-side record persistence approach: Choose the simplest approach that preserves demo records across refresh while keeping replacement by real responses straightforward.
- Chart and map rendering approach: Choose an approach that supports polished cards, simple charts, animated route playback, and live-map-style vehicle movement without adding unnecessary operational complexity.
- Voice interaction fallback: Decide how the interface behaves when speech recognition or read-aloud behavior is not available in the user's browser.

## Domain Model

- **access**: Role-separated workspace visibility and staff oversight. Entities: Role, Permission, StaffRole, AuditEntry, SystemEvent, UserActivity.
- **drivers**: Driver identity, activity, score, behavior, rank, and history. Entities: Driver, DriverScore, DriverBehavior, DriverRank, DriverHistory.
- **vehicles**: Vehicle identity, assignment, operating readings, guidance, fuel, and health. Entities: Vehicle, VehicleManualTopic, DiagnosticReading, FuelEntry, HealthSummary.
- **trips**: Route planning, trip details, playback, revenue, and analytics. Entities: Trip, RoutePoint, PlaybackSegment, RevenueEntry, TripMetric.
- **fleet**: Fleet status, live vehicle movement, utilization, and replacement suggestions. Entities: FleetStatus, LiveVehicle, UtilizationRecord, SwapSuggestion.
- **workshop**: Maintenance, repairs, bulletins, campaigns, calendar events, costs, and workshop measures. Entities: MaintenanceEvent, RepairJob, Bulletin, Campaign, WorkshopMetric, CostBreakdown.
- **owner-operations**: Financial performance, expenses, city comparison, alerts, access logs, insurance, and accident oversight. Entities: ProfitabilitySummary, ExpenseCategory, CityPerformance, OperationalAlert, InsuranceRecord, AccidentReport.
- **driver-field**: Driver-submitted expenses, reimbursement states, trip logs, and road repair reports. Entities: DriverExpense, Reimbursement, RepairReport.
- **driver-assistant**: Typed questions, spoken input text, sample responses, and read-aloud status. Entities: AssistantMessage, SampleAnswer, VoiceInteraction.
- **experience**: Navigation, cards, colors, icons, confirmations, and animated feedback. Entities: NavigationItem, ServiceCard, ConfirmationState, VisualTheme.

## Success Criteria

- [ ] A fleet owner can add a driver with profile details and see that driver remain visible after refresh.
- [ ] The owner driver leaderboard orders drivers by visible 0-to-100 score and shows rank numbers.
- [ ] Each vehicle profile shows identity, assignment, manual topics, live-style readings, fuel metrics, tamper status, and health state.
- [ ] An owner can create and replay trips and review average duration, distance, completion rate, and revenue summaries.
- [ ] The fleet map shows moving selectable vehicle icons with driver, vehicle number, speed, and destination details.
- [ ] The swap assistant recommends a replacement vehicle when an assigned vehicle is marked for workshop service.
- [ ] Workshop views show maintenance schedules, repairs, bulletins, campaigns, calendar events, cost breakdowns, and workshop performance measures.
- [ ] Owner operations views show profitability, expense categories, city leaderboard, alerts, access logs, and insurance or accident records.
- [ ] A driver can submit expenses, trip logs, and in-route repair reports and see submitted records after refresh.
- [ ] The driver assistant accepts typed and spoken questions, shows sample conversational responses, and indicates read-aloud playback.

## Scope

### In Scope

- Role-separated fleet owner and driver workspaces
- Fleet owner dashboard sections for drivers, vehicles, trips, live fleet tracking, workshop operations, profitability, expenses, city comparison, alerts, access logs, and insurance or accident records
- Driver workspace sections for field expenses, reimbursements, own trip logging, in-route repairs, assigned vehicle guidance, and sample vehicle assistant interactions
- Persistent dummy records for session-added items such as drivers, expenses, trips, and repair reports
- Premium card-based visual system with section-specific iconography, color coding, animated live-map-style vehicle movement, and confirmation feedback
- Epic Decomposition: EPIC-1 Foundation workspace and persistent demo records delivers role-separated navigation plus durable session-created driver, trip, expense, and repair records (REQ-access-001, REQ-experience-001); EPIC-2 Owner operating cockpit delivers driver, vehicle, trip, fleet, workshop, profitability, alerts, access-log, and insurance views (REQ-drivers-001, REQ-vehicles-001, REQ-trips-001, REQ-fleet-001, REQ-workshop-001, REQ-owner-operations-001); EPIC-3 Driver field workspace delivers expense, reimbursement, own-trip, repair-report, vehicle guidance, and assistant flows (REQ-driver-field-001, REQ-driver-assistant-001).
- Non-Functional Requirements: NFR-PERF-1 primary dashboard route presents initial meaningful content within 2 seconds when loaded with the planned dummy record set; NFR-UX-1 every submitted demo record appears in its target list within 1 second and remains after refresh; NFR-SEC-1 driver workspace navigation exposes 0 fleet-wide owner-only pages; NFR-DATA-1 all session-created demo records carry stable unique identifiers and timestamps.
- Tech Stack: Decided — browser-based web application with persistent dummy records because the request requires UI-first demo data that survives refresh; Decided — sample-only assistant responses because real AI responses are out of scope for this build; Open — exact client-side state organization and chart/map rendering approach to be selected during planning.
- Domain Model: access covers Role, Permission, StaffRole, AuditEntry, SystemEvent, UserActivity; drivers covers Driver, DriverScore, DriverBehavior, DriverRank, DriverHistory; vehicles covers Vehicle, VehicleManualTopic, DiagnosticReading, FuelEntry, HealthSummary; trips covers Trip, RoutePoint, PlaybackSegment, RevenueEntry, TripMetric; fleet covers FleetStatus, LiveVehicle, UtilizationRecord, SwapSuggestion; workshop covers MaintenanceEvent, RepairJob, Bulletin, Campaign, WorkshopMetric, CostBreakdown; owner-operations covers ProfitabilitySummary, ExpenseCategory, CityPerformance, OperationalAlert, InsuranceRecord, AccidentReport; driver-field covers DriverExpense, Reimbursement, RepairReport; driver-assistant covers AssistantMessage, SampleAnswer, VoiceInteraction; experience covers NavigationItem, ServiceCard, ConfirmationState, VisualTheme.

### Out of Scope

- Real vehicle telematics feeds, real map provider integration, and real route optimization
- Real artificial intelligence responses beyond structured sample answers
- Production payment, insurance provider, workshop, or government compliance integrations
- Native mobile application packaging

## Affected Domains

- `access`
- `drivers`
- `vehicles`
- `trips`
- `fleet`
- `workshop`
- `owner-operations`
- `driver-field`
- `driver-assistant`
- `experience`

## Rollback Plan

This greenfield specification affects ten domains. If the resulting plan proves too large for one delivery slice, keep the role-separated navigation, persistent dummy data foundation, and owner/driver dashboard shell as the first release, then defer advanced analytics, workshop cost comparisons, access logs, and assistant voice behavior to later stories without changing the requirement set.

## Open Questions

- [ ] Whether future authentication will use real account credentials or a simulated role switch for this first build remains open.
- [ ] Whether receipt and issue photos should remain as local preview placeholders or be prepared for later file storage remains open.
- [ ] Exact scoring weights for driver score are not provided; this specification requires a 0-to-100 score using the named factors, with weights to be decided during planning.

