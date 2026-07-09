"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, Gauge, IndianRupee, MapPinned, PlayCircle, Plus, Route, Timer, Truck } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import {
  ActionButton,
  ConfirmationBanner,
  EmptyState,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  SelectInput,
  StatCard,
  StatusBadge,
  TextInput,
} from "@/components/ui/primitives";
import { calculateTripPlan, calculateTripUtilization, summarizeTripAnalytics } from "@/lib/data/calculations";
import { createTrip, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { Driver, LetzRydDemoState, RoutePoint, Trip, Vehicle } from "@/lib/data/types";
import { formatCurrency, formatDateTime, formatDuration, formatKilometers, formatNumber, formatPercent, titleCase } from "@/lib/format";

interface OwnerTripsClientProps {
  initialState: LetzRydDemoState;
}

const statusTone = {
  planned: "brand",
  "in-progress": "info",
  completed: "success",
  cancelled: "danger",
} as const;

function driverName(driversById: Map<string, Driver>, driverId: string) {
  return driversById.get(driverId)?.name ?? "Unassigned driver";
}

function vehicleLabel(vehiclesById: Map<string, Vehicle>, vehicleId: string) {
  const vehicle = vehiclesById.get(vehicleId);
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "Unassigned vehicle";
}

function pointToSvg(point: RoutePoint, bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }) {
  const lngRange = Math.max(bounds.maxLng - bounds.minLng, 0.01);
  const latRange = Math.max(bounds.maxLat - bounds.minLat, 0.01);
  return {
    x: 46 + ((point.lng - bounds.minLng) / lngRange) * 408,
    y: 238 - ((point.lat - bounds.minLat) / latRange) * 176,
  };
}

function PlaybackMapPanel({ trip }: { trip: Trip }) {
  const routePoints = trip.routePoints.length ? trip.routePoints : calculateTripPlan(trip.startLocation, trip.endLocation).routePoints;
  const bounds = routePoints.reduce(
    (currentBounds, point) => ({
      minLat: Math.min(currentBounds.minLat, point.lat),
      maxLat: Math.max(currentBounds.maxLat, point.lat),
      minLng: Math.min(currentBounds.minLng, point.lng),
      maxLng: Math.max(currentBounds.maxLng, point.lng),
    }),
    { minLat: routePoints[0]?.lat ?? 18, maxLat: routePoints[0]?.lat ?? 19, minLng: routePoints[0]?.lng ?? 72, maxLng: routePoints[0]?.lng ?? 74 },
  );
  const svgPoints = routePoints.map((point) => ({ ...point, ...pointToSvg(point, bounds) }));
  const path = svgPoints.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const activePoint = svgPoints[Math.max(svgPoints.length - 2, 0)];
  const utilization = calculateTripUtilization(trip);

  return (
    <div className="overflow-hidden rounded-card border border-service-trips/20 bg-surface-inverse text-white shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-100">Route playback</p>
          <h3 className="mt-2 font-display text-2xl font-extrabold">{trip.startLocation} → {trip.endLocation}</h3>
          <p className="mt-2 text-sm leading-6 text-white/70">CSS/SVG replay with waypoint timings and dead-kilometer context.</p>
        </div>
        <StatusBadge tone={statusTone[trip.status]}>{titleCase(trip.status)}</StatusBadge>
      </div>

      <div className="relative aspect-[16/10] min-h-[320px] p-4">
        <div className="absolute inset-0 opacity-35" style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
        <svg className="relative z-10 h-full w-full" viewBox="0 0 500 300" role="img" aria-label={`Playback route from ${trip.startLocation} to ${trip.endLocation}`}>
          <defs>
            <linearGradient id={`route-gradient-${trip.id}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="55%" stopColor="#08b8d8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <filter id={`route-glow-${trip.id}`}>
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path d={path} fill="none" stroke="rgba(255,255,255,.18)" strokeLinecap="round" strokeWidth="20" />
          <path className="route-playback-line" d={path} fill="none" filter={`url(#route-glow-${trip.id})`} stroke={`url(#route-gradient-${trip.id})`} strokeLinecap="round" strokeWidth="8" />
          {svgPoints.map((point, index) => (
            <g key={`${point.label}-${point.elapsedMinutes}`}>
              <circle cx={point.x} cy={point.y} fill={index === 0 ? "#8b5cf6" : index === svgPoints.length - 1 ? "#10b981" : "#08b8d8"} r="8" />
              <circle className="route-waypoint-pulse" cx={point.x} cy={point.y} fill="transparent" r="13" stroke="rgba(255,255,255,.45)" />
              <text x={point.x + 12} y={point.y - 12} fill="white" fontSize="12" fontWeight="800">{point.label}</text>
              <text x={point.x + 12} y={point.y + 4} fill="rgba(255,255,255,.68)" fontSize="10" fontWeight="700">T+{formatDuration(point.elapsedMinutes)}</text>
            </g>
          ))}
          {activePoint ? (
            <g className="route-vehicle-marker" style={{ transformOrigin: `${activePoint.x}px ${activePoint.y}px` }}>
              <circle cx={activePoint.x} cy={activePoint.y} fill="#ffffff" r="14" />
              <foreignObject height="24" width="24" x={activePoint.x - 12} y={activePoint.y - 12}>
                <Truck className="size-6 text-service-trips" aria-hidden="true" />
              </foreignObject>
            </g>
          ) : null}
        </svg>
      </div>

      <dl className="grid gap-3 border-t border-white/10 p-5 text-sm sm:grid-cols-4">
        <div className="rounded-control bg-white/10 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Distance</dt>
          <dd className="mt-1 font-display text-xl font-black">{formatKilometers(trip.distanceKm)}</dd>
        </div>
        <div className="rounded-control bg-white/10 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Dead km</dt>
          <dd className="mt-1 font-display text-xl font-black">{formatKilometers(trip.deadKilometers)}</dd>
        </div>
        <div className="rounded-control bg-white/10 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Duration</dt>
          <dd className="mt-1 font-display text-xl font-black">{formatDuration(trip.totalTimeMinutes)}</dd>
        </div>
        <div className="rounded-control bg-white/10 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Utilization</dt>
          <dd className="mt-1 font-display text-xl font-black">{formatPercent(utilization)}</dd>
        </div>
      </dl>
    </div>
  );
}

function RevenueChart({ trips }: { trips: Trip[] }) {
  const chartTrips = [...trips].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).slice(-6);
  const maxRevenue = Math.max(...chartTrips.map((trip) => trip.revenue), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink-950">Revenue by recent owner trips</h3>
          <p className="mt-1 text-sm leading-6 text-ink-600">Native CSS bars keep the analytics lightweight and deterministic.</p>
        </div>
        <StatusBadge tone="brand">SVG/CSS chart</StatusBadge>
      </div>
      <div className="flex h-72 items-end gap-3 rounded-card border border-ink-100 bg-ink-50 p-4">
        {chartTrips.length ? chartTrips.map((trip) => {
          const height = Math.max((trip.revenue / maxRevenue) * 100, 8);
          return (
            <div key={trip.id} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
              <div className="flex flex-1 items-end rounded-full bg-white p-1 shadow-inner">
                <div className="w-full rounded-full bg-gradient-to-t from-service-trips via-accent-violet to-accent-cyan shadow-glow" style={{ height: `${height}%` }} title={`${trip.startLocation} to ${trip.endLocation}: ${formatCurrency(trip.revenue)}`} />
              </div>
              <div className="min-h-14 text-center">
                <p className="truncate text-xs font-black text-ink-950">{formatCurrency(trip.revenue)}</p>
                <p className="mt-1 truncate text-[11px] font-semibold text-ink-500">{trip.startLocation.split(" ")[0]}→{trip.endLocation.split(" ")[0]}</p>
              </div>
            </div>
          );
        }) : <EmptyState title="No revenue yet" description="Create an owner-visible trip to populate the chart." icon={BarChart3} className="w-full" />}
      </div>
    </div>
  );
}

function TripRow({ trip, driversById, vehiclesById }: { trip: Trip; driversById: Map<string, Driver>; vehiclesById: Map<string, Vehicle> }) {
  return (
    <article className="rounded-control border border-ink-100 bg-ink-50/70 p-4 transition hover:border-service-trips/25 hover:bg-service-trips/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={statusTone[trip.status]}>{titleCase(trip.status)}</StatusBadge>
            <StatusBadge tone="neutral">{formatDateTime(trip.createdAt)}</StatusBadge>
          </div>
          <h3 className="mt-3 font-display text-lg font-extrabold text-ink-950">{trip.startLocation} → {trip.endLocation}</h3>
          <p className="mt-1 text-sm font-semibold text-ink-600">{driverName(driversById, trip.driverId)} · {vehicleLabel(vehiclesById, trip.vehicleId)}</p>
        </div>
        <p className="font-display text-xl font-black text-service-trips">{formatCurrency(trip.revenue)}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        <div className="rounded-control bg-white p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Distance</dt>
          <dd className="mt-1 font-black text-ink-950">{formatKilometers(trip.distanceKm)}</dd>
        </div>
        <div className="rounded-control bg-white p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Dead km</dt>
          <dd className="mt-1 font-black text-ink-950">{formatKilometers(trip.deadKilometers)}</dd>
        </div>
        <div className="rounded-control bg-white p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Duration</dt>
          <dd className="mt-1 font-black text-ink-950">{formatDuration(trip.totalTimeMinutes)}</dd>
        </div>
        <div className="rounded-control bg-white p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Utilization</dt>
          <dd className="mt-1 font-black text-ink-950">{formatPercent(calculateTripUtilization(trip))}</dd>
        </div>
      </dl>
    </article>
  );
}

export function OwnerTripsClient({ initialState }: OwnerTripsClientProps) {
  const [state, setState] = useState(initialState);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startLocation, setStartLocation] = useState("Pune Station");
  const [endLocation, setEndLocation] = useState("Mumbai Airport");
  const [recoveryReason] = useState(() => getRepositoryRecoveryReason());

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  const ownerTrips = useMemo(() => state.trips.filter((trip) => trip.ownerVisible), [state.trips]);
  const analytics = useMemo(() => summarizeTripAnalytics(ownerTrips), [ownerTrips]);
  const driversById = useMemo(() => new Map(state.drivers.map((driver) => [driver.id, driver])), [state.drivers]);
  const vehiclesById = useMemo(() => new Map(state.vehicles.map((vehicle) => [vehicle.id, vehicle])), [state.vehicles]);
  const tripPlan = useMemo(() => calculateTripPlan(startLocation, endLocation), [startLocation, endLocation]);
  const featuredTrip = ownerTrips.find((trip) => trip.status === "in-progress") ?? ownerTrips[0];

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const driverId = String(formData.get("driverId") ?? "").trim();
    const vehicleId = String(formData.get("vehicleId") ?? "").trim();
    const formStartLocation = String(formData.get("startLocation") ?? "").trim();
    const formEndLocation = String(formData.get("endLocation") ?? "").trim();
    const status = String(formData.get("status") ?? "planned") as Trip["status"];

    try {
      if (!driverId || !vehicleId || !formStartLocation || !formEndLocation) {
        setConfirmation("Add driver, vehicle, start, and destination before planning the owner trip.");
        return;
      }

      const plan = calculateTripPlan(formStartLocation, formEndLocation);
      const created = await createTrip({
        driverId,
        vehicleId,
        startLocation: formStartLocation,
        endLocation: formEndLocation,
        ownerVisible: true,
        status,
        distanceKm: plan.distanceKm,
        totalTimeMinutes: plan.totalTimeMinutes,
        revenue: plan.estimatedRevenue,
      });
      setConfirmation(`Owner trip planned from ${created.startLocation} to ${created.endLocation} with ${created.deadKilometers} dead km and ${formatCurrency(created.revenue)} projected revenue.`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message={confirmation.startsWith("Add") ? "Trip planning needs details" : "Owner trip saved"} detail={confirmation} tone={confirmation.startsWith("Add") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Owner trips" value={formatNumber(ownerTrips.length)} tone="info" icon={Route} trend={`${analytics.inProgressTrips} active now`} helper="Driver-only trip logs stay out of this owner operations surface." />
        <StatCard label="Trip revenue" value={formatCurrency(analytics.revenue)} tone="brand" icon={IndianRupee} trend="Owner visible" />
        <StatCard label="Dead kilometers" value={formatKilometers(analytics.deadKilometers)} tone="warning" icon={Gauge} trend={`${formatPercent(analytics.utilization)} utilization`} helper="Known city pairs use deterministic dead-kilometer mapping with fallback estimates." />
        <StatCard label="Avg duration" value={formatDuration(analytics.averageDuration)} tone="success" icon={Timer} trend={`${analytics.completionRate}% complete`} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <PageSection
          title="Owner route planner"
          description="Plan an owner-visible trip, preview the dead-kilometer calculation, and save the route for dispatch planning. Driver trip logging remains in the driver workspace."
          requirements={["REQ-trips-001", "NFR-DATA-1", "ADR-003"]}
        >
          <form action={handleSubmit} className="grid gap-4 sm:grid-cols-2" aria-label="Owner trip route planner">
            <FormField label="Driver" htmlFor="trip-driver" required>
              <SelectInput id="trip-driver" name="driverId" defaultValue={state.drivers[0]?.id ?? ""}>
                {state.drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>{driver.name}</option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Vehicle" htmlFor="trip-vehicle" required>
              <SelectInput id="trip-vehicle" name="vehicleId" defaultValue={state.vehicles[0]?.id ?? ""}>
                {state.vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber} · {vehicle.model}</option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Start location" htmlFor="trip-start" required hint="Known pairs include Pune Station, Mumbai Central, Mumbai Airport, Nashik Road, Hinjewadi, and Koregaon Park.">
              <TextInput id="trip-start" name="startLocation" value={startLocation} onChange={(event) => setStartLocation(event.target.value)} placeholder="Pune Station" />
            </FormField>
            <FormField label="Destination" htmlFor="trip-end" required>
              <TextInput id="trip-end" name="endLocation" value={endLocation} onChange={(event) => setEndLocation(event.target.value)} placeholder="Mumbai Airport" />
            </FormField>
            <FormField label="Trip status" htmlFor="trip-status">
              <SelectInput id="trip-status" name="status" defaultValue="planned">
                <option value="planned">Planned</option>
                <option value="in-progress">In progress</option>
                <option value="completed">Completed</option>
              </SelectInput>
            </FormField>
            <div className="rounded-control border border-service-trips/20 bg-service-trips/5 p-4 text-sm font-semibold text-ink-700">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-service-trips">Dead-km preview</p>
              <p className="mt-2 font-display text-3xl font-black text-ink-950">{formatKilometers(tripPlan.deadKilometers)}</p>
              <p className="mt-1 text-xs leading-5 text-ink-600">{formatKilometers(tripPlan.distanceKm)} route · {formatDuration(tripPlan.totalTimeMinutes)} · {formatCurrency(tripPlan.estimatedRevenue)} projected revenue</p>
            </div>
            <div className="sm:col-span-2">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Plus className="size-4" aria-hidden="true" />
                {isSubmitting ? "Saving trip" : "Save owner trip plan"}
              </ActionButton>
            </div>
          </form>
        </PageSection>

        {featuredTrip ? (
          <PlaybackMapPanel trip={featuredTrip} />
        ) : (
          <PageSection title="Route playback" description="Create a trip plan to render the playback map." requirements={["REQ-trips-001", "ADR-003"]}>
            <EmptyState title="No owner trips yet" description="The playback panel appears after the first owner trip is created." icon={MapPinned} />
          </PageSection>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <PageSection
          title="Trip operations queue"
          description="Owner-visible trips show driver, vehicle, status, timing, route distance, dead kilometers, utilization, and revenue."
          requirements={["REQ-trips-001", "REQ-access-001"]}
          actions={<Link href="/owner" className="text-sm font-bold text-service-trips hover:text-brand-700">Owner cockpit</Link>}
        >
          {ownerTrips.length ? (
            <div className="space-y-3">
              {ownerTrips.map((trip) => (
                <TripRow key={trip.id} trip={trip} driversById={driversById} vehiclesById={vehiclesById} />
              ))}
            </div>
          ) : (
            <EmptyState title="No owner-visible trips" description="Use the planner to create a route planning record with route playback and revenue analytics." icon={Route} />
          )}
        </PageSection>

        <PageSection
          title="Revenue analytics"
          description="Revenue, distance, and utilization are derived from the typed trip records."
          requirements={["REQ-trips-001", "REQ-owner-operations-001", "ADR-003"]}
        >
          <RevenueChart trips={ownerTrips} />
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
              <PlayCircle className="size-5 text-service-trips" aria-hidden="true" />
              <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Playback</p>
              <p className="mt-1 font-display text-xl font-black text-ink-950">{featuredTrip?.routePoints.length ?? 0} stops</p>
            </div>
            <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
              <MapPinned className="size-5 text-service-fleet" aria-hidden="true" />
              <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Distance</p>
              <p className="mt-1 font-display text-xl font-black text-ink-950">{formatKilometers(analytics.distanceKm)}</p>
            </div>
            <div className="rounded-control border border-ink-100 bg-ink-50 p-4">
              <BarChart3 className="size-5 text-service-finance" aria-hidden="true" />
              <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Avg trip</p>
              <p className="mt-1 font-display text-xl font-black text-ink-950">{formatKilometers(analytics.averageDistance)}</p>
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
