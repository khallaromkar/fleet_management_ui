import Link from "next/link";
import { AlertTriangle, BookOpen, CarFront, Droplets, Gauge, MapPinned, ShieldCheck, Thermometer, UserRound, Wrench } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import { EmptyState, ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import type { DiagnosticReading, FuelEntry, LetzRydDemoState, Vehicle, VehicleHealthState, VehicleManualTopic } from "@/lib/data/types";
import { formatDateTime, formatKilometers, formatNumber, titleCase } from "@/lib/format";

export interface VehicleProfileData {
  vehicle: Vehicle;
  driver?: LetzRydDemoState["drivers"][number];
  manualTopics: VehicleManualTopic[];
  diagnostic?: DiagnosticReading;
  fuelEntries: FuelEntry[];
  trips: LetzRydDemoState["trips"];
  maintenanceEvents: LetzRydDemoState["maintenanceEvents"];
  repairJobs: LetzRydDemoState["repairJobs"];
  repairReports: LetzRydDemoState["repairReports"];
}

const healthTone: Record<VehicleHealthState, "success" | "warning" | "danger"> = {
  healthy: "success",
  attention: "warning",
  critical: "danger",
};

function healthLabel(vehicle: Vehicle) {
  if (vehicle.healthState === "healthy") return "Health clear";
  if (vehicle.healthState === "attention") return "Needs attention";
  return "Critical health";
}

export function getVehicleProfileData(state: LetzRydDemoState, vehicleId: string): VehicleProfileData | undefined {
  const vehicle = state.vehicles.find((item) => item.id === vehicleId);
  if (!vehicle) return undefined;

  return {
    vehicle,
    driver: vehicle.assignedDriverId ? state.drivers.find((driver) => driver.id === vehicle.assignedDriverId) : undefined,
    manualTopics: state.vehicleManualTopics.filter((topic) => topic.vehicleId === vehicle.id),
    diagnostic: state.diagnosticReadings.find((reading) => reading.vehicleId === vehicle.id),
    fuelEntries: state.fuelEntries.filter((entry) => entry.vehicleId === vehicle.id),
    trips: state.trips.filter((trip) => trip.vehicleId === vehicle.id),
    maintenanceEvents: state.maintenanceEvents.filter((event) => event.vehicleId === vehicle.id),
    repairJobs: state.repairJobs.filter((job) => job.vehicleId === vehicle.id),
    repairReports: state.repairReports.filter((report) => report.vehicleId === vehicle.id),
  };
}

export function getAssignedDriverVehicleProfile(state: LetzRydDemoState, driverId = "drv-arjun"): VehicleProfileData | undefined {
  const driver = state.drivers.find((item) => item.id === driverId) ?? state.drivers.find((item) => item.assignedVehicleId);
  return driver?.assignedVehicleId ? getVehicleProfileData(state, driver.assignedVehicleId) : undefined;
}

export function getVehicleHealthScore(profile: VehicleProfileData): number {
  const base = profile.vehicle.healthState === "healthy" ? 96 : profile.vehicle.healthState === "attention" ? 74 : 46;
  const diagnosticPenalty = (profile.diagnostic?.diagnosticCodes.length ?? 0) * 8;
  const repairPenalty = profile.repairJobs.filter((job) => job.status !== "resolved").length * 7;
  const fuelPenalty = profile.fuelEntries.some((entry) => entry.tamperStatus === "suspicious") ? 9 : 0;
  return Math.max(30, Math.min(100, base - diagnosticPenalty - repairPenalty - fuelPenalty));
}

export function getVehicleFuelAverage(profile: VehicleProfileData): number {
  if (!profile.fuelEntries.length) return 0;
  return Math.round((profile.fuelEntries.reduce((total, entry) => total + entry.averageConsumption, 0) / profile.fuelEntries.length) * 10) / 10;
}

export function VehicleHero({ profile, ctaHref, ctaLabel }: { profile: VehicleProfileData; ctaHref?: string; ctaLabel?: string }) {
  const { vehicle, driver } = profile;
  const latestTrip = profile.trips[0];

  return (
    <div className="overflow-hidden rounded-card border border-service-vehicles/20 bg-white shadow-card">
      <div className="relative bg-surface-inverse p-5 text-white lg:p-6">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, rgba(8,145,178,.65), transparent 18rem), linear-gradient(135deg, rgba(255,255,255,.12) 1px, transparent 1px)", backgroundSize: "auto, 36px 36px" }} />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-white/10 text-service-vehicles ring-1 ring-white/20" aria-hidden="true">
              <CarFront className="size-8" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={healthTone[vehicle.healthState]}>{healthLabel(vehicle)}</StatusBadge>
                <StatusBadge tone="info">{titleCase(vehicle.status)}</StatusBadge>
                <StatusBadge tone="neutral">{titleCase(vehicle.type)}</StatusBadge>
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">{vehicle.registrationNumber}</h2>
              <p className="mt-2 text-base font-semibold text-white/85">{vehicle.model} · {vehicle.city}{vehicle.destination ? ` → ${vehicle.destination}` : ""}</p>
            </div>
          </div>
          {ctaHref && ctaLabel ? (
            <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink-950 shadow-sm transition hover:bg-brand-50" href={ctaHref}>
              {ctaLabel}
            </Link>
          ) : null}
        </div>
      </div>
      <div className="grid gap-3 p-5 md:grid-cols-3 lg:p-6">
        <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Assigned driver</p>
          <p className="mt-2 font-display text-xl font-black text-ink-950">{driver?.name ?? "Unassigned"}</p>
          <p className="mt-1 text-sm text-ink-600">{driver?.contactNumber ?? "Ready for owner assignment"}</p>
        </div>
        <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Odometer</p>
          <p className="mt-2 font-display text-xl font-black text-ink-950">{formatKilometers(vehicle.odometerKm)}</p>
          <p className="mt-1 text-sm text-ink-600">Service and fuel panels derive from this profile.</p>
        </div>
        <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Latest route</p>
          <p className="mt-2 font-display text-xl font-black text-ink-950">{latestTrip ? `${latestTrip.startLocation} → ${latestTrip.endLocation}` : "No trip yet"}</p>
          <p className="mt-1 text-sm text-ink-600">{latestTrip ? `${formatKilometers(latestTrip.distanceKm)} · ${titleCase(latestTrip.status)}` : "Trip history will appear here."}</p>
        </div>
      </div>
    </div>
  );
}

export function VehicleSummaryStats({ profile }: { profile: VehicleProfileData }) {
  const healthScore = getVehicleHealthScore(profile);
  const fuelAverage = getVehicleFuelAverage(profile);
  const activeRepairs = profile.repairJobs.filter((job) => job.status !== "resolved").length + profile.repairReports.filter((report) => report.status !== "closed").length;

  return (
    <ResponsiveGrid columns={4}>
      <StatCard label="Health score" value={`${healthScore}/100`} tone={healthTone[profile.vehicle.healthState]} icon={ShieldCheck} trend="Health rollup" helper="Blends health state, diagnostic codes, repairs, and fuel flags." />
      <StatCard label="OBD codes" value={formatNumber(profile.diagnostic?.diagnosticCodes.length ?? 0)} tone={(profile.diagnostic?.diagnosticCodes.length ?? 0) > 0 ? "warning" : "success"} icon={Gauge} trend="Diagnostic panel" />
      <StatCard label="Fuel average" value={fuelAverage ? `${fuelAverage} km/L` : "—"} tone={profile.fuelEntries.some((entry) => entry.tamperStatus === "suspicious") ? "warning" : "info"} icon={Droplets} trend="Fuel panel" />
      <StatCard label="Open service" value={formatNumber(activeRepairs)} tone={activeRepairs ? "warning" : "success"} icon={Wrench} trend="Health panel" />
    </ResponsiveGrid>
  );
}

export function ManualPanel({ topics }: { topics: VehicleManualTopic[] }) {
  return (
    <PageSection
      title="Browseable vehicle manual"
      description="Manual topics render as accessible accordion cards with category labels and FAQ prompts for the driver assistant handoff."
      requirements={["REQ-vehicles-001", "REQ-experience-001"]}
    >
      {topics.length ? (
        <div className="space-y-3">
          {topics.map((topic) => (
            <details key={topic.id} className="group rounded-control border border-ink-100 bg-ink-50 p-4 open:bg-service-vehicles/5 open:ring-1 open:ring-service-vehicles/20">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-ink-950">
                <span className="flex items-center gap-3">
                  <BookOpen className="size-5 text-service-vehicles" aria-hidden="true" />
                  {topic.title}
                </span>
                <StatusBadge tone="info">{titleCase(topic.category)}</StatusBadge>
              </summary>
              <p className="mt-3 text-sm leading-6 text-ink-600">{topic.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {topic.faq.map((item) => (
                  <StatusBadge key={item} tone="neutral">FAQ · {item}</StatusBadge>
                ))}
              </div>
            </details>
          ))}
        </div>
      ) : (
        <EmptyState title="Manual topics pending" description="This vehicle has no model-specific manual topics yet, but the shared manual panel is ready for them." icon={BookOpen} />
      )}
    </PageSection>
  );
}

export function DiagnosticPanel({ diagnostic }: { diagnostic?: DiagnosticReading }) {
  return (
    <PageSection
      title="OBD diagnostics"
      description="Vehicle telemetry is presented as an OBD-style panel for service review."
      requirements={["REQ-vehicles-001", "ADR-003"]}
    >
      {diagnostic ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: Gauge, label: "Speed", value: `${formatNumber(diagnostic.speedKph)} kph`, helper: "Current sampled speed" },
            { icon: Gauge, label: "RPM", value: formatNumber(diagnostic.rpm), helper: "Engine revolutions" },
            { icon: Thermometer, label: "Engine temp", value: `${diagnostic.engineTempCelsius}°C`, helper: "Cooling status" },
            { icon: AlertTriangle, label: "Battery", value: `${diagnostic.batteryVoltage}V`, helper: "Electrical health" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.label} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                <Icon className="size-5 text-service-vehicles" aria-hidden="true" />
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{item.label}</p>
                <p className="mt-2 font-display text-2xl font-black text-ink-950">{item.value}</p>
                <p className="mt-1 text-xs leading-5 text-ink-600">{item.helper}</p>
              </article>
            );
          })}
          <div className="rounded-control border border-ink-100 bg-white p-4 sm:col-span-2 xl:col-span-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={diagnostic.diagnosticCodes.length ? "warning" : "success"}>{diagnostic.diagnosticCodes.length ? "Codes present" : "No active codes"}</StatusBadge>
              <span className="text-xs font-bold text-ink-500">Updated {formatDateTime(diagnostic.updatedAt)}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-ink-600">
              {diagnostic.diagnosticCodes.length ? diagnostic.diagnosticCodes.join(" · ") : "OBD scan is clear for this reading."}
            </p>
          </div>
        </div>
      ) : (
        <EmptyState title="No OBD reading" description="Diagnostics will populate here when readings are available for this vehicle." icon={Gauge} />
      )}
    </PageSection>
  );
}

export function FuelPanel({ entries }: { entries: FuelEntry[] }) {
  return (
    <PageSection
      title="Fuel and tamper panel"
      description="Fuel usage, average consumption, and suspicious tamper signals are derived from fuel entries."
      requirements={["REQ-vehicles-001", "Data Architecture Vehicle entities"]}
    >
      {entries.length ? (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-control border border-ink-100 bg-ink-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Droplets className="size-5 text-service-vehicles" aria-hidden="true" />
                  <h3 className="font-bold text-ink-950">{entry.fuelUsedLiters} L used · {entry.averageConsumption} km/L</h3>
                </div>
                <StatusBadge tone={entry.tamperStatus === "suspicious" ? "warning" : "success"}>{titleCase(entry.tamperStatus)} fuel signal</StatusBadge>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-600">Trip reference {entry.tripId ?? "not linked"} · {formatDateTime(entry.createdAt)}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No fuel entries" description="Fuel average and tamper cards will appear once trip fuel records exist for this vehicle." icon={Droplets} />
      )}
    </PageSection>
  );
}

export function HealthPanel({ profile, audience = "owner" }: { profile: VehicleProfileData; audience?: "owner" | "driver" }) {
  const openMaintenance = profile.maintenanceEvents.filter((event) => event.status !== "completed");
  const activeRepairs = profile.repairJobs.filter((job) => job.status !== "resolved");
  const fieldReports = profile.repairReports.filter((report) => report.status !== "closed");
  const isDriverMode = audience === "driver";

  return (
    <PageSection
      title="Vehicle health and service"
      description={isDriverMode
        ? "Driver-safe service guidance shows assigned-vehicle health, due work, and field reports without owner workshop costs or fleet-wide analytics."
        : "The health panel groups maintenance, workshop jobs, and driver field reports so owners and drivers see the same vehicle truth at different scopes."
      }
      requirements={["REQ-vehicles-001", "REQ-workshop-001", "REQ-access-001"]}
    >
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          {[...openMaintenance, ...activeRepairs].length ? (
            <>
              {openMaintenance.map((event) => (
                <article key={event.id} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                  <StatusBadge tone={event.status === "overdue" ? "danger" : "warning"}>{titleCase(event.status)} {titleCase(event.type)}</StatusBadge>
                  <h3 className="mt-3 font-bold text-ink-950">{isDriverMode ? `${titleCase(event.type)} guidance` : event.workshopName}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-600">
                    {isDriverMode
                      ? `Due ${event.dueDate}. Continue only if the vehicle feels safe, then report symptoms from the repair page.`
                      : `Due ${event.dueDate} · Estimated ₹${formatNumber(event.costEstimate)}`}
                  </p>
                </article>
              ))}
              {activeRepairs.map((job) => (
                <article key={job.id} className="rounded-control border border-service-workshop/20 bg-service-workshop/5 p-4">
                  <StatusBadge tone="warning">{titleCase(job.status)} repair</StatusBadge>
                  <h3 className="mt-3 font-bold text-ink-950">{job.issueSummary}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-600">
                    {isDriverMode
                      ? `Opened ${formatDateTime(job.openedAt)}. Follow dispatcher guidance and avoid adding owner-only workshop cost details from the driver workspace.`
                      : `${job.workshopName} · Opened ${formatDateTime(job.openedAt)} · Cost ₹${formatNumber(job.cost)}`}
                  </p>
                </article>
              ))}
            </>
          ) : (
            <EmptyState title="No service blockers" description="Maintenance and repair queues are clear for this vehicle." icon={ShieldCheck} />
          )}
        </div>
        <div className="rounded-card border border-service-vehicles/20 bg-service-vehicles/5 p-4">
          <div className="flex items-center gap-3">
            <MapPinned className="size-5 text-service-vehicles" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-ink-950">Field reports</h3>
          </div>
          <div className="mt-4 space-y-3">
            {fieldReports.length ? fieldReports.map((report) => (
              <article key={report.id} className="rounded-control bg-white p-3 shadow-sm">
                <StatusBadge tone="warning">{titleCase(report.status)}</StatusBadge>
                <p className="mt-2 text-sm font-semibold leading-6 text-ink-800">{report.description}</p>
                <p className="mt-1 text-xs text-ink-500">{report.photoNames.length} photo metadata item(s) · {formatDateTime(report.createdAt)}</p>
              </article>
            )) : <p className="text-sm leading-6 text-ink-600">No open driver field reports for this vehicle.</p>}
            {isDriverMode ? (
              <Link className="inline-flex min-h-9 items-center justify-center rounded-full bg-brand-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700" href="/driver/repairs">
                Report a new issue
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </PageSection>
  );
}

export function VehicleProfilePanels({ profile }: { profile: VehicleProfileData }) {
  return (
    <div className="space-y-6">
      <VehicleHero profile={profile} />
      <VehicleSummaryStats profile={profile} />
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <ManualPanel topics={profile.manualTopics} />
        <DiagnosticPanel diagnostic={profile.diagnostic} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <FuelPanel entries={profile.fuelEntries} />
        <HealthPanel profile={profile} />
      </div>
    </div>
  );
}

export function DriverVehicleProfile({ profile }: { profile: VehicleProfileData }) {
  return (
    <div className="space-y-6">
      <VehicleHero profile={profile} ctaHref="/driver/repairs" ctaLabel="Report vehicle issue" />
      <VehicleSummaryStats profile={profile} />
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <ManualPanel topics={profile.manualTopics} />
        <DiagnosticPanel diagnostic={profile.diagnostic} />
      </div>
      <FuelPanel entries={profile.fuelEntries} />
      <HealthPanel profile={profile} audience="driver" />
    </div>
  );
}

export function VehicleNotFound({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <EmptyState
      title="Vehicle profile not found"
      description="This vehicle may only exist in another browser session. Return to the vehicle list to choose an available profile."
      icon={CarFront}
      action={
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow" href={backHref}>
          <UserRound className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
      }
    />
  );
}
