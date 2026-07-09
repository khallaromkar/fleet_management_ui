"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRightLeft, CarFront, Gauge, HeartPulse, Route, ShieldCheck, Truck } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import { ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import { calculateFleetUtilization, calculateVehicleHealth, rankSwapSuggestions, summarizeFleetOperations } from "@/lib/data/calculations";
import type { Driver, LetzRydDemoState, LiveVehicle, Vehicle, VehicleHealthState, VehicleStatus } from "@/lib/data/types";
import { formatNumber, formatPercent, titleCase } from "@/lib/format";

interface OwnerFleetClientProps {
  initialState: LetzRydDemoState;
}

type StatusTone = "brand" | "success" | "warning" | "danger" | "neutral" | "info";

const fleetStatuses: VehicleStatus[] = ["occupied", "free", "deployed", "idle", "workshop"];

const statusTone: Record<VehicleStatus, StatusTone> = {
  occupied: "brand",
  free: "success",
  deployed: "info",
  idle: "neutral",
  workshop: "warning",
};

const healthTone: Record<VehicleHealthState, StatusTone> = {
  healthy: "success",
  attention: "warning",
  critical: "danger",
};

const routeNodes = [
  { label: "Nabha", x: 160, y: 148 },
  { label: "Patiala", x: 245, y: 156 },
  { label: "Ludhiana", x: 220, y: 64 },
  { label: "Pune", x: 138, y: 236 },
  { label: "Mumbai", x: 372, y: 220 },
  { label: "Nashik", x: 410, y: 112 },
];

function driverName(driversById: Map<string, Driver>, driverId?: string) {
  return driverId ? driversById.get(driverId)?.name ?? "Unassigned driver" : "Unassigned driver";
}

function vehicleLabel(vehicle?: Vehicle) {
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "Unknown vehicle";
}

function pointForLiveVehicle(liveVehicle: LiveVehicle, index: number) {
  const normalizedRoute = liveVehicle.routeName.toLowerCase();

  if (normalizedRoute.includes("nabha") || liveVehicle.destination.toLowerCase().includes("patiala")) {
    return { x: 160 + (245 - 160) * liveVehicle.progress, y: 148 + (156 - 148) * liveVehicle.progress };
  }

  if (normalizedRoute.includes("ludhiana") || liveVehicle.destination.toLowerCase().includes("ludhiana")) {
    return { x: 245 + (220 - 245) * liveVehicle.progress, y: 156 + (64 - 156) * liveVehicle.progress };
  }

  if (normalizedRoute.includes("nashik")) {
    return { x: 372 + (410 - 372) * liveVehicle.progress, y: 220 + (112 - 220) * liveVehicle.progress };
  }

  return { x: 138 + (372 - 138) * liveVehicle.progress, y: 236 + (220 - 236) * liveVehicle.progress + index * 4 };
}

function FleetLiveMap({
  liveVehicles,
  vehiclesById,
  driversById,
  selectedVehicleId,
  onSelectVehicle,
}: {
  liveVehicles: LiveVehicle[];
  vehiclesById: Map<string, Vehicle>;
  driversById: Map<string, Driver>;
  selectedVehicleId?: string;
  onSelectVehicle: (vehicleId: string) => void;
}) {
  const selectedLiveVehicle = liveVehicles.find((vehicle) => vehicle.vehicleId === selectedVehicleId) ?? liveVehicles[0];
  const selectedVehicle = selectedLiveVehicle ? vehiclesById.get(selectedLiveVehicle.vehicleId) : undefined;

  return (
    <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
      <div className="overflow-hidden rounded-card border border-service-fleet/20 bg-surface-inverse text-white shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-100">Animated live tracking</p>
            <h3 className="mt-2 font-display text-2xl font-extrabold">Nabha, Patiala, Ludhiana and metro routes</h3>
            <p className="mt-2 text-sm leading-6 text-white/70">CSS/SVG map with keyboard-selectable vehicle markers and route positions.</p>
          </div>
          <StatusBadge tone="success">{liveVehicles.length} live</StatusBadge>
        </div>

        <div className="relative aspect-[16/10] min-h-[320px] p-4">
          <div className="absolute inset-0 opacity-35" style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
          <svg className="relative z-10 h-full w-full" viewBox="0 0 500 300" role="img" aria-label="Live LetzRyd fleet map with animated vehicle locations">
            <defs>
              <linearGradient id="fleet-route-gradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="52%" stopColor="#08b8d8" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
              <filter id="fleet-marker-glow">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path className="route-playback-line" d="M160 148 L245 156 L220 64" fill="none" stroke="url(#fleet-route-gradient)" strokeLinecap="round" strokeWidth="7" />
            <path className="route-playback-line" d="M138 236 L372 220 L410 112" fill="none" stroke="rgba(255,255,255,.32)" strokeLinecap="round" strokeWidth="6" style={{ animationDelay: "-2s" }} />
            {routeNodes.map((node) => (
              <g key={node.label}>
                <circle cx={node.x} cy={node.y} fill="rgba(255,255,255,.12)" r="18" stroke="rgba(255,255,255,.2)" />
                <circle cx={node.x} cy={node.y} fill="#ffffff" r="5" />
                <text x={node.x + 12} y={node.y - 10} fill="white" fontSize="12" fontWeight="800">{node.label}</text>
              </g>
            ))}
          </svg>
          {liveVehicles.map((liveVehicle, index) => {
            const vehicle = vehiclesById.get(liveVehicle.vehicleId);
            const point = pointForLiveVehicle(liveVehicle, index);
            const isSelected = liveVehicle.vehicleId === selectedVehicleId;

            return (
              <button
                key={liveVehicle.vehicleId}
                type="button"
                onClick={() => onSelectVehicle(liveVehicle.vehicleId)}
                className="route-vehicle-marker absolute z-20 grid size-12 place-items-center rounded-full border-2 border-white bg-service-fleet text-white shadow-glow transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
                style={{ left: `calc(${(point.x / 500) * 100}% - 1.5rem)`, top: `calc(${(point.y / 300) * 100}% - 1.5rem)`, animationDelay: `${index * 0.25}s` }}
                aria-label={`${vehicleLabel(vehicle)} driven by ${driverName(driversById, liveVehicle.driverId)} at ${liveVehicle.currentSpeed} kilometers per hour toward ${liveVehicle.destination}`}
              >
                <Truck className="size-5" aria-hidden="true" />
                {isSelected ? <span className="absolute -right-1 -top-1 size-4 rounded-full bg-accent-amber ring-2 ring-white" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>

      <aside className="rounded-card border border-service-fleet/20 bg-white p-5 shadow-card">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-service-fleet">Selected vehicle details</p>
        {selectedLiveVehicle && selectedVehicle ? (
          <div className="mt-4 space-y-4">
            <div>
              <StatusBadge tone={statusTone[selectedVehicle.status]}>{titleCase(selectedVehicle.status)}</StatusBadge>
              <h3 className="mt-3 font-display text-2xl font-black text-ink-950">{selectedVehicle.registrationNumber}</h3>
              <p className="mt-1 text-sm font-semibold text-ink-600">{selectedVehicle.model} · {driverName(driversById, selectedLiveVehicle.driverId)}</p>
            </div>
            <dl className="grid gap-3 text-sm">
              <div className="rounded-control bg-ink-50 p-3">
                <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Route</dt>
                <dd className="mt-1 font-bold text-ink-950">{selectedLiveVehicle.routeName}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-control bg-service-fleet/5 p-3">
                  <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Speed</dt>
                  <dd className="mt-1 font-display text-xl font-black text-ink-950">{selectedLiveVehicle.currentSpeed} kph</dd>
                </div>
                <div className="rounded-control bg-service-fleet/5 p-3">
                  <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Progress</dt>
                  <dd className="mt-1 font-display text-xl font-black text-ink-950">{formatPercent(selectedLiveVehicle.progress)}</dd>
                </div>
              </div>
              <div className="rounded-control bg-ink-50 p-3">
                <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Destination</dt>
                <dd className="mt-1 font-bold text-ink-950">{selectedLiveVehicle.destination}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <p className="mt-4 text-sm leading-6 text-ink-600">No live vehicles are currently broadcasting positions.</p>
        )}
      </aside>
    </div>
  );
}

function FleetStatusLanes({ vehiclesByStatus, selectedStatus, onSelectStatus }: { vehiclesByStatus: Record<VehicleStatus, Vehicle[]>; selectedStatus: VehicleStatus; onSelectStatus: (status: VehicleStatus) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-5">
      {fleetStatuses.map((status) => {
        const vehicles = vehiclesByStatus[status];
        const isSelected = selectedStatus === status;

        return (
          <button
            key={status}
            type="button"
            onClick={() => onSelectStatus(status)}
            className={`rounded-card border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${isSelected ? "border-service-fleet/40 bg-service-fleet/10 shadow-card" : "border-ink-100 bg-white"}`}
            aria-pressed={isSelected}
          >
            <span className="flex items-center justify-between gap-2">
              <StatusBadge tone={statusTone[status]}>{titleCase(status)}</StatusBadge>
              <span className="font-display text-2xl font-black text-ink-950">{vehicles.length}</span>
            </span>
            <span className="mt-4 block space-y-2 text-sm font-semibold text-ink-600">
              {vehicles.slice(0, 3).map((vehicle) => (
                <span key={vehicle.id} className="block truncate">{vehicle.registrationNumber}</span>
              ))}
              {vehicles.length === 0 ? <span className="block text-ink-400">No vehicles</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FleetHealthPanel({ vehicles, state }: { vehicles: Vehicle[]; state: LetzRydDemoState }) {
  const healthCards = vehicles.map((vehicle) => ({
    vehicle,
    health: calculateVehicleHealth(vehicle, state.diagnosticReadings, state.fuelEntries, state.repairJobs),
    openRepairs: state.repairJobs.filter((job) => job.vehicleId === vehicle.id && job.status !== "resolved").length,
  }));

  return (
    <div className="space-y-3">
      {healthCards.map(({ vehicle, health, openRepairs }) => (
        <article key={vehicle.id} className="rounded-control border border-ink-100 bg-ink-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <StatusBadge tone={healthTone[health as keyof typeof healthTone]}>{titleCase(health)}</StatusBadge>
              <h3 className="mt-3 font-bold text-ink-950">{vehicle.registrationNumber}</h3>
              <p className="mt-1 text-sm font-semibold text-ink-600">{vehicle.model} · {vehicle.city}{vehicle.destination ? ` → ${vehicle.destination}` : ""}</p>
            </div>
            <StatusBadge tone={openRepairs ? "warning" : "success"}>{openRepairs ? `${openRepairs} repair job` : "No open job"}</StatusBadge>
          </div>
        </article>
      ))}
    </div>
  );
}

function UtilizationPanel({ vehicles, state }: { vehicles: Vehicle[]; state: LetzRydDemoState }) {
  const utilizationRows = vehicles.map((vehicle) => {
    const live = state.liveVehicles.find((item) => item.vehicleId === vehicle.id);
    const trips = state.trips.filter((trip) => trip.vehicleId === vehicle.id);
    const utilization = calculateFleetUtilization([vehicle], live ? [live] : [], trips);

    return { vehicle, utilization, live, trips };
  });

  return (
    <div className="space-y-4">
      {utilizationRows.map(({ vehicle, utilization, live, trips }) => (
        <article key={vehicle.id} className="rounded-control border border-ink-100 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-ink-950">{vehicle.registrationNumber}</h3>
              <p className="mt-1 text-sm font-semibold text-ink-600">{live ? live.routeName : `${trips.length} trip record(s)`}</p>
            </div>
            <p className="font-display text-2xl font-black text-service-fleet">{utilization}%</p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full bg-gradient-to-r from-service-fleet via-accent-cyan to-accent-violet" style={{ width: `${Math.max(utilization, 4)}%` }} />
          </div>
        </article>
      ))}
    </div>
  );
}

function SwapAssistantPanel({ state, selectedWorkshopVehicleId, onSelectWorkshopVehicle }: { state: LetzRydDemoState; selectedWorkshopVehicleId: string; onSelectWorkshopVehicle: (vehicleId: string) => void }) {
  const workshopVehicles = state.vehicles.filter((vehicle) => vehicle.status === "workshop" || vehicle.healthState === "critical");
  const workshopVehicle = state.vehicles.find((vehicle) => vehicle.id === selectedWorkshopVehicleId) ?? workshopVehicles[0];
  const assignedDriver = state.drivers.find((driver) => driver.id === workshopVehicle?.assignedDriverId);
  const suggestions = workshopVehicle ? rankSwapSuggestions(workshopVehicle, state.vehicles, state.diagnosticReadings, state.repairJobs) : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <div className="rounded-card border border-service-workshop/20 bg-service-workshop/5 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-service-workshop">Workshop vehicle selector</p>
        <select
          value={workshopVehicle?.id ?? ""}
          onChange={(event) => onSelectWorkshopVehicle(event.target.value)}
          className="mt-3 min-h-11 w-full rounded-control border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-800 shadow-sm outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100"
          aria-label="Choose workshop-bound vehicle for replacement ranking"
        >
          {workshopVehicles.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber} · {titleCase(vehicle.healthState)}</option>
          ))}
        </select>
        {workshopVehicle ? (
          <div className="mt-4 rounded-control bg-white p-4 text-sm leading-6 text-ink-700">
            <StatusBadge tone={healthTone[workshopVehicle.healthState]}>{titleCase(workshopVehicle.healthState)}</StatusBadge>
            <p className="mt-3 font-display text-xl font-black text-ink-950">{workshopVehicle.registrationNumber}</p>
            <p className="mt-1 font-semibold">{workshopVehicle.model} · {assignedDriver?.name ?? "Unassigned"}</p>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Current destination</p>
            <p className="font-semibold">{workshopVehicle.destination ?? "Workshop queue"}</p>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        {suggestions.map((suggestion, index) => (
          <article key={suggestion.vehicle.id} className={`rounded-card border p-4 shadow-sm ${suggestion.bestReplacement ? "border-service-fleet/30 bg-service-fleet/10" : "border-ink-100 bg-white"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={suggestion.bestReplacement ? "success" : "neutral"}>{suggestion.bestReplacement ? "Best replacement" : `Rank ${index + 1}`}</StatusBadge>
                  <StatusBadge tone={statusTone[suggestion.vehicle.status]}>{titleCase(suggestion.vehicle.status)}</StatusBadge>
                </div>
                <h3 className="mt-3 font-display text-xl font-black text-ink-950">{suggestion.vehicle.registrationNumber}</h3>
                <p className="mt-1 text-sm font-semibold text-ink-600">{suggestion.vehicle.model} · {suggestion.vehicle.city}</p>
              </div>
              <p className="font-display text-3xl font-black text-service-fleet">{suggestion.score}</p>
            </div>
            <p className="mt-3 text-sm font-semibold leading-6 text-ink-700">{suggestion.reasons.length ? suggestion.reasons.join(" · ") : "Backup vehicle for manual dispatcher review"}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function OwnerFleetClient({ initialState }: OwnerFleetClientProps) {
  const [selectedStatus, setSelectedStatus] = useState<VehicleStatus>("occupied");
  const [selectedLiveVehicleId, setSelectedLiveVehicleId] = useState(initialState.liveVehicles[0]?.vehicleId);
  const [selectedWorkshopVehicleId, setSelectedWorkshopVehicleId] = useState(initialState.vehicles.find((vehicle) => vehicle.status === "workshop")?.id ?? "");

  const vehiclesById = useMemo(() => new Map(initialState.vehicles.map((vehicle) => [vehicle.id, vehicle])), [initialState.vehicles]);
  const driversById = useMemo(() => new Map(initialState.drivers.map((driver) => [driver.id, driver])), [initialState.drivers]);
  const vehiclesByStatus = useMemo(
    () => fleetStatuses.reduce(
      (groups, status) => ({ ...groups, [status]: initialState.vehicles.filter((vehicle) => vehicle.status === status) }),
      {} as Record<VehicleStatus, Vehicle[]>,
    ),
    [initialState.vehicles],
  );
  const summary = useMemo(() => summarizeFleetOperations(initialState.vehicles, initialState.liveVehicles, initialState.trips), [initialState.liveVehicles, initialState.trips, initialState.vehicles]);
  const selectedStatusVehicles = vehiclesByStatus[selectedStatus];

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Fleet vehicles" value={formatNumber(summary.totalVehicles)} tone="brand" icon={CarFront} trend={`${summary.movingVehicles} live tracked`} helper="Status and movement view across every fleet vehicle." />
        <StatCard label="Availability" value={formatNumber(summary.availableVehicles)} tone="success" icon={ShieldCheck} trend="Free + idle" />
        <StatCard label="Utilization" value={`${summary.averageUtilization}%`} tone="info" icon={Gauge} trend="Live + trip mix" helper="Live progress and trip utilization are combined without external map dependencies." />
        <StatCard label="Health watch" value={formatNumber(summary.attentionVehicles + summary.criticalVehicles)} tone={summary.criticalVehicles ? "danger" : "warning"} icon={HeartPulse} trend={`${summary.workshopVehicles} workshop`} />
      </ResponsiveGrid>

      <PageSection
        title="Status groups"
        description="Filter occupied, free, deployed, idle, and workshop vehicles before drilling into live routes or swap readiness."
        requirements={["REQ-fleet-001", "REQ-experience-001"]}
      >
        <FleetStatusLanes vehiclesByStatus={vehiclesByStatus} selectedStatus={selectedStatus} onSelectStatus={setSelectedStatus} />
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {selectedStatusVehicles.map((vehicle) => (
            <article key={vehicle.id} className="rounded-control border border-ink-100 bg-ink-50/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-ink-950">{vehicle.registrationNumber}</h3>
                  <p className="mt-1 text-sm font-semibold text-ink-600">{vehicle.city}{vehicle.destination ? ` → ${vehicle.destination}` : ""}</p>
                </div>
                <StatusBadge tone={healthTone[vehicle.healthState]}>{titleCase(vehicle.healthState)}</StatusBadge>
              </div>
            </article>
          ))}
        </div>
      </PageSection>

      <PageSection
        title="Live tracking map"
        description="Animated SVG route lines and transform-based vehicle markers show the Nabha→Patiala staff transfer, Ludhiana-bound shuttle, and metro routes with selected vehicle details."
        requirements={["REQ-fleet-001", "ADR-003"]}
        actions={<Link href="/owner/trips" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700"><Route className="size-4" aria-hidden="true" />Open trips</Link>}
      >
        <FleetLiveMap liveVehicles={initialState.liveVehicles} vehiclesById={vehiclesById} driversById={driversById} selectedVehicleId={selectedLiveVehicleId} onSelectVehicle={setSelectedLiveVehicleId} />
      </PageSection>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <PageSection
          title="Fleet health"
          description="Diagnostic codes, repair jobs, fuel flags, and health states are summarized into owner-operational risk lanes."
          requirements={["REQ-fleet-001", "REQ-vehicles-001"]}
        >
          <FleetHealthPanel vehicles={initialState.vehicles} state={initialState} />
        </PageSection>

        <PageSection
          title="Utilization board"
          description="Route progress and trip dead-kilometer utilization make idle, workshop, and live vehicle capacity visible without an external charting package."
          requirements={["REQ-fleet-001", "REQ-trips-001", "ADR-003"]}
        >
          <UtilizationPanel vehicles={initialState.vehicles} state={initialState} />
        </PageSection>
      </div>

      <PageSection
        title="Swap assistant"
            description="Choose a workshop-bound vehicle and rank replacements by city, vehicle type, health, and availability."
        requirements={["REQ-fleet-001", "REQ-experience-001"]}
        actions={<StatusBadge tone="success"><ArrowRightLeft className="mr-1 size-3" aria-hidden="true" /> Ranked replacements</StatusBadge>}
      >
        <SwapAssistantPanel state={initialState} selectedWorkshopVehicleId={selectedWorkshopVehicleId} onSelectWorkshopVehicle={setSelectedWorkshopVehicleId} />
      </PageSection>
    </div>
  );
}
