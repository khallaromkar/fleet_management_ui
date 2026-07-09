import Link from "next/link";
import { ArrowLeft, CarFront, Gauge, Plus, ShieldCheck, Wrench } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageSection } from "@/components/layout/PageSection";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import { getVehicleFuelAverage, getVehicleHealthScore, getVehicleProfileData } from "@/components/vehicles/VehicleProfilePanels";
import { getDemoState } from "@/lib/data/repository";
import type { LetzRydDemoState, Vehicle } from "@/lib/data/types";
import { formatKilometers, formatNumber, titleCase } from "@/lib/format";
import { ownerNavigation } from "@/lib/navigation";

const healthTone = {
  healthy: "success",
  attention: "warning",
  critical: "danger",
} as const;

function assignedDriverName(state: LetzRydDemoState, vehicle: Vehicle) {
  return vehicle.assignedDriverId ? state.drivers.find((driver) => driver.id === vehicle.assignedDriverId)?.name ?? "Assigned driver" : "Unassigned";
}

function VehicleReadinessCard({ state, vehicle }: { state: LetzRydDemoState; vehicle: Vehicle }) {
  const profile = getVehicleProfileData(state, vehicle.id);
  const healthScore = profile ? getVehicleHealthScore(profile) : 0;
  const fuelAverage = profile ? getVehicleFuelAverage(profile) : 0;
  const diagnosticCodes = profile?.diagnostic?.diagnosticCodes.length ?? 0;

  return (
    <Link href={`/owner/vehicles/${vehicle.id}`} className="group block rounded-card border border-ink-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-service-vehicles/25 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
      <div className="flex items-start gap-4">
        <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-service-vehicles/10 text-service-vehicles ring-1 ring-service-vehicles/20" aria-hidden="true">
          <CarFront className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={healthTone[vehicle.healthState]}>{titleCase(vehicle.healthState)}</StatusBadge>
            <StatusBadge tone="info">{titleCase(vehicle.status)}</StatusBadge>
          </div>
          <h3 className="mt-3 font-display text-xl font-extrabold text-ink-950 group-hover:text-service-vehicles">{vehicle.registrationNumber}</h3>
          <p className="mt-1 text-sm font-semibold text-ink-600">{vehicle.model} · {assignedDriverName(state, vehicle)}</p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{vehicle.city}{vehicle.destination ? ` → ${vehicle.destination}` : ""}</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Health</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{healthScore}/100</dd>
        </div>
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Fuel</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{fuelAverage ? `${fuelAverage}` : "—"}</dd>
        </div>
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Codes</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{diagnosticCodes}</dd>
        </div>
      </dl>
    </Link>
  );
}

export default function OwnerVehiclesPage() {
  const state = getDemoState();
  const profiles = state.vehicles
    .map((vehicle) => getVehicleProfileData(state, vehicle.id))
    .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile));
  const totalVehicles = state.vehicles.length;
  const healthyVehicles = state.vehicles.filter((vehicle) => vehicle.healthState === "healthy").length;
  const attentionVehicles = state.vehicles.filter((vehicle) => vehicle.healthState !== "healthy").length;
  const averageHealth = Math.round(profiles.reduce((total, profile) => total + getVehicleHealthScore(profile), 0) / Math.max(profiles.length, 1));
  const totalOdometer = state.vehicles.reduce((total, vehicle) => total + vehicle.odometerKm, 0);

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/vehicles">
      <WorkspaceHeader
        role="owner"
        title="Owner vehicle profiles, manuals, diagnostics, fuel, and health"
        description="Review every fleet vehicle, open shared profile pages, browse manual cards, and inspect OBD, fuel, and service health panels."
        badge="REQ-vehicles-001"
        actions={
          <>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Owner cockpit
            </Link>
            <a className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700" href="#vehicle-readiness">
              <Plus className="size-4" aria-hidden="true" />
              Review readiness
            </a>
          </>
        }
      />

      <ResponsiveGrid columns={4}>
        <StatCard label="Fleet vehicles" value={formatNumber(totalVehicles)} tone="info" icon={CarFront} trend="Owner managed" helper="Every fleet vehicle opens into a reusable profile page." />
        <StatCard label="Healthy vehicles" value={formatNumber(healthyVehicles)} tone="success" icon={ShieldCheck} trend={`${attentionVehicles} need attention`} />
        <StatCard label="Avg health score" value={`${averageHealth}/100`} tone={averageHealth >= 80 ? "success" : "warning"} icon={Gauge} trend="Fleet health" helper="Derived from health state, OBD codes, repair jobs, and fuel flags." />
        <StatCard label="Fleet odometer" value={formatKilometers(totalOdometer)} tone="brand" icon={Wrench} trend="Service context" />
      </ResponsiveGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <PageSection
          title="Vehicle readiness board"
          description="Owners can scan assignment, status, city, health, fuel, and OBD indicators before opening a complete profile."
          requirements={["REQ-vehicles-001", "REQ-access-001", "REQ-experience-001"]}
        >
          <div id="vehicle-readiness" className="grid gap-4 xl:grid-cols-2">
            {state.vehicles.map((vehicle) => (
              <VehicleReadinessCard key={vehicle.id} state={state} vehicle={vehicle} />
            ))}
          </div>
        </PageSection>

        <div className="grid gap-6">
          <PageSection
            title="Service risk lanes"
            description="Health categories group vehicles by readiness so the owner can prioritize diagnostics, workshop follow-up, and driver guidance."
            requirements={["REQ-vehicles-001", "REQ-workshop-001"]}
          >
            <div className="space-y-3">
              {["critical", "attention", "healthy"].map((health) => {
                const vehicles = state.vehicles.filter((vehicle) => vehicle.healthState === health);
                return (
                  <div key={health} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold text-ink-950">{titleCase(health)}</h3>
                      <StatusBadge tone={health === "healthy" ? "success" : health === "attention" ? "warning" : "danger"}>{vehicles.length} vehicle(s)</StatusBadge>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-ink-600">
                      {vehicles.length ? vehicles.map((vehicle) => vehicle.registrationNumber).join(" · ") : "No vehicles in this lane."}
                    </p>
                  </div>
                );
              })}
            </div>
          </PageSection>
        </div>
      </div>
    </AppShell>
  );
}
