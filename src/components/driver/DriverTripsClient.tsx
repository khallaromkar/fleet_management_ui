"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gauge, MapPinned, Plus, Route, ShieldCheck, Timer } from "lucide-react";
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
import { calculateTripPlan, calculateTripUtilization } from "@/lib/data/calculations";
import { createTrip, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { Driver, LetzRydDemoState, Trip, Vehicle } from "@/lib/data/types";
import { formatCurrency, formatDateTime, formatDuration, formatKilometers, formatPercent, titleCase } from "@/lib/format";
import { AssistantProvider } from "@/lib/context/AssistantContext";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";

interface DriverTripsClientProps {
  initialState: LetzRydDemoState;
  activeDriverId: string;
}

const tripStatusOptions = ["planned", "in-progress", "completed"] as const;

const statusTone = {
  planned: "brand",
  "in-progress": "info",
  completed: "success",
  cancelled: "danger",
} as const;

function getDriver(state: LetzRydDemoState, driverId: string): Driver | undefined {
  return state.drivers.find((driver) => driver.id === driverId);
}

function getAssignedVehicle(state: LetzRydDemoState, driver: Driver | undefined): Vehicle | undefined {
  return driver?.assignedVehicleId ? state.vehicles.find((vehicle) => vehicle.id === driver.assignedVehicleId) : undefined;
}

function TripRow({ trip, vehicle }: { trip: Trip; vehicle: Vehicle | undefined }) {
  return (
    <article className="rounded-control border border-ink-100 bg-ink-50/70 p-4 transition hover:border-service-trips/25 hover:bg-service-trips/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={statusTone[trip.status]}>{titleCase(trip.status)}</StatusBadge>
            <StatusBadge tone={trip.ownerVisible ? "neutral" : "info"}>{trip.ownerVisible ? "Dispatch assigned" : "Driver logged"}</StatusBadge>
            <StatusBadge tone="neutral">{formatDateTime(trip.createdAt)}</StatusBadge>
          </div>
          <h3 className="mt-3 font-display text-lg font-extrabold text-ink-950">{trip.startLocation} → {trip.endLocation}</h3>
          <p className="mt-1 text-sm font-semibold text-ink-600">{vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "Assigned vehicle"}</p>
        </div>
        <p className="font-display text-xl font-black text-service-trips">{formatKilometers(trip.distanceKm)}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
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
        <div className="rounded-control bg-white p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Revenue</dt>
          <dd className="mt-1 font-black text-ink-950">{formatCurrency(trip.revenue)}</dd>
        </div>
      </dl>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Inner component — has access to AssistantContext via useAssistant()
// ---------------------------------------------------------------------------

function DriverTripsClientInner({ initialState, activeDriverId }: DriverTripsClientProps) {
  const [state, setState] = useState(initialState);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startLocation, setStartLocation] = useState("Hinjewadi");
  const [endLocation, setEndLocation] = useState("Koregaon Park");
  const [recoveryReason] = useState(() => getRepositoryRecoveryReason());
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  // Keep a ref to state so the getter always reads the latest value
  // without needing to re-register on every state change.
  const stateRef = useRef(initialState);
  useEffect(() => { stateRef.current = state; }, [state]);

  // ── Build driver context snapshot — called by Jarvis just before each request ──
  // Uses stateRef so it always reflects the latest state without re-registering.
  const buildDriverContext = useCallback(() => {
    const s       = stateRef.current;
    const driver  = s.drivers.find((d) => d.id === activeDriverId);
    const vehicle = driver?.assignedVehicleId
      ? s.vehicles.find((v) => v.id === driver.assignedVehicleId)
      : undefined;
    const trips    = s.trips.filter((t) => t.driverId === activeDriverId);
    const expenses = s.driverExpenses.filter((e) => e.driverId === activeDriverId);
    const repairs  = s.repairReports.filter((r) => r.driverId === activeDriverId);
    const history  = s.driverHistory?.filter((h) => h.driverId === activeDriverId) ?? [];

    return {
      driver:  driver  ?? null,
      vehicle: vehicle ?? null,
      trips: trips.map((t) => ({
        id:               t.id,
        startLocation:    t.startLocation,
        endLocation:      t.endLocation,
        status:           t.status,
        distanceKm:       t.distanceKm,
        deadKilometers:   t.deadKilometers,
        totalTimeMinutes: t.totalTimeMinutes,
        revenue:          t.revenue,
        ownerVisible:     t.ownerVisible,
        createdAt:        t.createdAt,
      })),
      expenses,
      repairs,
      history,
      summary: {
        totalTrips:      trips.length,
        completedTrips:  trips.filter((t) => t.status === "completed").length,
        inProgressTrips: trips.filter((t) => t.status === "in-progress").length,
        plannedTrips:    trips.filter((t) => t.status === "planned").length,
        totalDistanceKm: trips.reduce((sum, t) => sum + t.distanceKm, 0),
        totalDeadKm:     trips.reduce((sum, t) => sum + t.deadKilometers, 0),
        totalRevenue:    trips.reduce((sum, t) => sum + t.revenue, 0),
        totalExpenses:   expenses.reduce((sum, e) => sum + e.amount, 0),
        openRepairs:     repairs.filter((r) => r.status === "open").length,
      },
    };
  }, [activeDriverId]);

  const activeDriver = useMemo(() => getDriver(state, activeDriverId), [activeDriverId, state]);
  const assignedVehicle = useMemo(() => getAssignedVehicle(state, activeDriver), [activeDriver, state]);
  const activeDriverTrips = useMemo(
    () => state.trips.filter((trip) => trip.driverId === activeDriverId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [activeDriverId, state.trips],
  );
  const driverLoggedTrips = activeDriverTrips.filter((trip) => !trip.ownerVisible);
  const completedTrips = activeDriverTrips.filter((trip) => trip.status === "completed");
  const routeDistance = activeDriverTrips.reduce((total, trip) => total + trip.distanceKm, 0);
  const deadKilometers = activeDriverTrips.reduce((total, trip) => total + trip.deadKilometers, 0);
  const tripPlan = useMemo(() => calculateTripPlan(startLocation, endLocation), [startLocation, endLocation]);

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const formStartLocation = String(formData.get("startLocation") ?? "").trim();
    const formEndLocation = String(formData.get("endLocation") ?? "").trim();
    const status = String(formData.get("status") ?? "completed");

    try {
      if (!activeDriver || !assignedVehicle) {
        setConfirmation("No active driver or assigned vehicle was found for this trip log.");
        return;
      }

      if (!formStartLocation || !formEndLocation || !tripStatusOptions.includes(status as (typeof tripStatusOptions)[number])) {
        setConfirmation("Add a start, destination, and valid trip status before saving the driver trip.");
        return;
      }

      const plan = calculateTripPlan(formStartLocation, formEndLocation);
      const created = await createTrip({
        driverId: activeDriver.id,
        vehicleId: assignedVehicle.id,
        startLocation: formStartLocation,
        endLocation: formEndLocation,
        ownerVisible: false,
        status: status as Trip["status"],
        distanceKm: plan.distanceKm,
        totalTimeMinutes: plan.totalTimeMinutes,
        revenue: 0,
      });
      setConfirmation(`Driver trip saved from ${created.startLocation} to ${created.endLocation} with ${formatKilometers(created.deadKilometers)} dead kilometers. It appears only in ${activeDriver.name}'s workspace.`);
      formRef.current?.reset();
      setStartLocation("Hinjewadi");
      setEndLocation("Koregaon Park");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "Trip log needs attention" : "Driver trip saved"} detail={confirmation} tone={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Active driver" value={activeDriver?.name.split(" ")[0] ?? "Unknown"} tone="info" icon={ShieldCheck} trend="Driver scoped" helper="Trip selectors stay locked to the signed-in driver." />
        <StatCard label="My trips" value={String(activeDriverTrips.length)} tone="brand" icon={Route} trend={`${driverLoggedTrips.length} driver logged`} />
        <StatCard label="Route distance" value={formatKilometers(routeDistance)} tone="success" icon={MapPinned} trend={`${completedTrips.length} completed`} />
        <StatCard label="Dead kilometers" value={formatKilometers(deadKilometers)} tone="warning" icon={Gauge} trend="Calculated" />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <PageSection
          title="Log my trip"
          description="Record a route for the active driver and assigned vehicle. Driver-created logs are stored with owner visibility off, keeping personal route capture separate from dispatch planning."
          requirements={["REQ-trips-001", "REQ-driver-field-001", "NFR-DATA-1"]}
        >
          <form ref={formRef} action={handleSubmit} className="grid gap-4 sm:grid-cols-2" aria-label="Driver own trip logging form">
            <FormField label="Driver" htmlFor="driver-trip-driver" required hint="Only the active driver can save from this workspace.">
              <SelectInput id="driver-trip-driver" name="driverId" defaultValue={activeDriverId} disabled>
                <option value={activeDriverId}>{activeDriver?.name ?? "Arjun Mehta"}</option>
              </SelectInput>
            </FormField>
            <FormField label="Assigned vehicle" htmlFor="driver-trip-vehicle" required>
              <SelectInput id="driver-trip-vehicle" name="vehicleId" defaultValue={assignedVehicle?.id ?? ""} disabled>
                <option value={assignedVehicle?.id ?? ""}>{assignedVehicle ? `${assignedVehicle.registrationNumber} · ${assignedVehicle.model}` : "No assigned vehicle"}</option>
              </SelectInput>
            </FormField>
            <FormField label="Start location" htmlFor="driver-trip-start" required hint="Known routes give deterministic dead-km and route timing previews.">
              <TextInput id="driver-trip-start" name="startLocation" value={startLocation} onChange={(event) => setStartLocation(event.target.value)} placeholder="Hinjewadi" />
            </FormField>
            <FormField label="Destination" htmlFor="driver-trip-end" required>
              <TextInput id="driver-trip-end" name="endLocation" value={endLocation} onChange={(event) => setEndLocation(event.target.value)} placeholder="Koregaon Park" />
            </FormField>
            <FormField label="Trip status" htmlFor="driver-trip-status">
              <SelectInput id="driver-trip-status" name="status" defaultValue="completed">
                <option value="completed">Completed</option>
                <option value="in-progress">In progress</option>
                <option value="planned">Planned</option>
              </SelectInput>
            </FormField>
            <div className="rounded-control border border-service-trips/20 bg-service-trips/5 p-4 text-sm font-semibold text-ink-700">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-service-trips">Route preview</p>
              <p className="mt-2 font-display text-3xl font-black text-ink-950">{formatKilometers(tripPlan.deadKilometers)}</p>
              <p className="mt-1 text-xs leading-5 text-ink-600">{formatKilometers(tripPlan.distanceKm)} route · {formatDuration(tripPlan.totalTimeMinutes)} · {formatPercent(calculateTripUtilization(tripPlan))} utilization</p>
            </div>
            <div className="sm:col-span-2">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Plus className="size-4" aria-hidden="true" />
                {isSubmitting ? "Saving trip" : "Save my trip log"}
              </ActionButton>
            </div>
          </form>
        </PageSection>

        <PageSection
          title="My route log"
          description="My route log shows dispatch trips and driver-created logs that belong to the active driver."
          requirements={["REQ-trips-001", "REQ-access-001"]}
          actions={<StatusBadge tone="info">{driverLoggedTrips.length} own logs</StatusBadge>}
        >
          {activeDriverTrips.length ? (
            <div className="space-y-3">
              {activeDriverTrips.map((trip) => (
                <TripRow key={trip.id} trip={trip} vehicle={state.vehicles.find((vehicle) => vehicle.id === trip.vehicleId)} />
              ))}
            </div>
          ) : (
            <EmptyState title="No trips for this driver" description="Save a driver trip to create a persistent route log for the active driver." icon={Timer} />
          )}
        </PageSection>
      </div>

      {/* ── Jarvis floating assistant — fixed position, renders outside page flow ── */}
      <JarvisOverlay
        activeDriverId={activeDriverId}
        pageId="driver-trips"
        getContextData={buildDriverContext}
        thinkingLabel="Searching your trips data…"
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Public export — wraps the inner component with AssistantProvider so
// useAssistant() is available throughout the trips page subtree.
// ---------------------------------------------------------------------------

export function DriverTripsClient({ initialState, activeDriverId }: DriverTripsClientProps) {
  return (
    <AssistantProvider>
      <DriverTripsClientInner initialState={initialState} activeDriverId={activeDriverId} />
    </AssistantProvider>
  );
}
