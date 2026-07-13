"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CarFront,
  MessageCircleQuestion,
  ReceiptText,
  Route,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { ServiceCardGrid } from "@/components/cards/ServiceCardGrid";
import { PageSection } from "@/components/layout/PageSection";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import {
  ActionButton,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  SelectInput,
  StatCard,
  TextArea,
  TextInput,
} from "@/components/ui/primitives";
import { subscribeToDemoState } from "@/lib/data/repository";
import type { LetzRydDemoState } from "@/lib/data/types";
import { useDriverSession } from "@/lib/driver-session";
import { driverServiceCards } from "@/lib/navigation";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";
import { DriverSwitcher } from "./DriverSwitcher";

interface DriverHomeContentProps {
  initialState: LetzRydDemoState;
}

export function DriverHomeContent({ initialState }: DriverHomeContentProps) {
  const [state, setState] = useState(initialState);
  const { activeDriverId, activeDriver } = useDriverSession();

  useEffect(() => {
    return subscribeToDemoState(setState);
  }, []);

  // stateRef so the Jarvis getter always reads live data without re-registering
  const stateRef = useRef(initialState);
  useEffect(() => { stateRef.current = state; }, [state]);

  const buildHomeContext = useCallback(() => {
    const s       = stateRef.current;
    const driver  = s.drivers.find((d) => d.id === activeDriverId);
    const vehicle = driver?.assignedVehicleId
      ? s.vehicles.find((v) => v.id === driver.assignedVehicleId)
      : undefined;
    const trips    = s.trips.filter((t) => t.driverId === activeDriverId);
    const expenses = s.driverExpenses.filter((e) => e.driverId === activeDriverId);
    const repairs  = s.repairReports.filter((r) => r.driverId === activeDriverId);
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      driver:  driver  ?? null,
      vehicle: vehicle ?? null,
      summary: {
        tripsTotal:      trips.length,
        tripsToday:      trips.filter((t) => t.createdAt.startsWith(todayStr)).length,
        pendingExpenses: expenses.filter((e) => e.approvalStatus === "pending").length,
        totalExpenseAmt: expenses.reduce((s, e) => s + e.amount, 0),
        openRepairs:     repairs.filter((r) => r.status !== "closed").length,
        attendance:      driver?.attendance ?? null,
      },
    };
  }, [activeDriverId]);

  // --- Derived data scoped to the active driver ---
  const driver = useMemo(
    () => state.drivers.find((d) => d.id === activeDriverId),
    [activeDriverId, state.drivers],
  );

  const vehicle = useMemo(
    () =>
      driver?.assignedVehicleId
        ? state.vehicles.find((v) => v.id === driver.assignedVehicleId)
        : undefined,
    [driver, state.vehicles],
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  const myTrips = useMemo(
    () => state.trips.filter((t) => t.driverId === activeDriverId),
    [activeDriverId, state.trips],
  );

  const tripsToday = useMemo(
    () => myTrips.filter((t) => t.createdAt.startsWith(todayStr)).length,
    [myTrips, todayStr],
  );

  const pendingExpenses = useMemo(
    () =>
      state.driverExpenses.filter(
        (e) => e.driverId === activeDriverId && e.approvalStatus === "pending",
      ).length,
    [activeDriverId, state.driverExpenses],
  );

  const openRepairs = useMemo(
    () =>
      state.repairReports.filter(
        (r) => r.driverId === activeDriverId && r.status !== "closed",
      ).length,
    [activeDriverId, state.repairReports],
  );

  const vehicleHealthLabel =
    vehicle?.healthState === "healthy"
      ? "Health clear"
      : vehicle?.healthState === "attention"
        ? "Needs attention"
        : vehicle?.healthState === "critical"
          ? "Critical health"
          : "No vehicle assigned";

  // Quick-claim reference placeholder dynamically reflects the active vehicle
  const vehicleRef = vehicle
    ? `Fuel receipt · ${vehicle.registrationNumber}`
    : "Fuel receipt · no vehicle";

  return (
    <>
      <WorkspaceHeader
        role="driver"
        title={`${activeDriver.name}'s field workspace`}
        description="A mobile-first driver home for personal expenses, own trips, in-route repair reports, assigned vehicle guidance, and assistant access."
        actions={
          <>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700"
              href="/driver/expenses"
            >
              <ReceiptText className="size-4" aria-hidden="true" />
              Log expense
            </a>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700"
              href="/driver/assistant"
            >
              <MessageCircleQuestion className="size-4" aria-hidden="true" />
              Ask assistant
            </a>
          </>
        }
      />

      {/* Driver switcher */}
      <div className="mb-6">
        <DriverSwitcher />
      </div>

      {/* Stats row — all live from active driver */}
      <ResponsiveGrid columns={4}>
        <StatCard
          label="Assigned vehicle"
          value={vehicle?.registrationNumber ?? "Unassigned"}
          tone="info"
          icon={CarFront}
          trend="Driver scoped"
          helper="Scoped to the assigned driver vehicle"
        />
        <StatCard
          label="Trips today"
          value={String(tripsToday)}
          tone="brand"
          icon={Route}
          trend="Driver scoped"
        />
        <StatCard
          label="Pending claims"
          value={String(pendingExpenses)}
          tone="warning"
          icon={ReceiptText}
          trend="Driver scoped"
        />
        <StatCard
          label="Safety status"
          value={driver ? "Clear" : "—"}
          tone="success"
          icon={ShieldCheck}
          trend="Driver scoped"
        />
      </ResponsiveGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <PageSection
          title="Quick claim capture"
          description="Start common field records from one compact form before opening the dedicated expense, trip, or repair workflow."
          requirements={["REQ-experience-001", "NFR-UX-1"]}
          actions={
            <FeedbackToast
              message="Expense draft saved"
              detail="The record type and reference stay visible while the driver continues working."
              tone="success"
            />
          }
        >
          <form
            className="grid gap-4 sm:grid-cols-2"
            aria-label="Driver quick claim capture form"
          >
            <FormField label="Record type" htmlFor="quick-record-type" required>
              <SelectInput
                id="quick-record-type"
                name="recordType"
                defaultValue="expense"
              >
                <option value="expense">Driver expense</option>
                <option value="trip">Trip log</option>
                <option value="repair">Repair report</option>
              </SelectInput>
            </FormField>
            <FormField
              label="Reference"
              htmlFor="quick-reference"
              hint="Use a route, receipt, or repair note the owner can recognize."
            >
              <TextInput
                id="quick-reference"
                name="reference"
                key={vehicleRef}
                defaultValue={vehicleRef}
              />
            </FormField>
            <FormField
              label="Notes"
              htmlFor="quick-notes"
              className="sm:col-span-2"
            >
              <TextArea
                id="quick-notes"
                name="notes"
                defaultValue={
                  vehicle
                    ? `Field note for ${vehicle.model} · ${vehicle.registrationNumber}.`
                    : "Field note for assigned vehicle."
                }
              />
            </FormField>
            <div className="sm:col-span-2">
              <ActionButton type="button">
                <Wrench className="size-4" aria-hidden="true" />
                Save quick draft
              </ActionButton>
            </div>
          </form>
        </PageSection>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <PageSection
          title="Quick field actions"
          description="Driver navigation exposes only personal field workflows; owner-only analytics, city ranking, and access-control pages are not rendered here."
          requirements={["REQ-access-001", "REQ-driver-field-001", "REQ-experience-001"]}
        >
          <ServiceCardGrid cards={driverServiceCards} columns={2} />
        </PageSection>

        <div className="grid gap-6">
          {/* Assigned vehicle card — live data */}
          <PageSection
            title="Assigned vehicle"
            description="Current vehicle status, manual shortcuts, and safe-operating tips stay front-and-center for the driver."
            requirements={["REQ-vehicles-001", "REQ-experience-001"]}
            actions={
              <a
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-service-vehicles/20 bg-white px-3 py-1.5 text-xs font-bold text-service-vehicles transition hover:bg-service-vehicles/5"
                href="/driver/vehicle"
              >
                Open vehicle page
              </a>
            }
          >
            {vehicle ? (
              <div className="rounded-card border border-service-vehicles/20 bg-service-vehicles/5 p-5">
                <div className="flex items-start gap-4">
                  <span
                    className="grid size-12 place-items-center rounded-2xl bg-service-vehicles/10 text-service-vehicles ring-1 ring-service-vehicles/20"
                    aria-hidden="true"
                  >
                    <CarFront className="size-6" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-service-vehicles">
                      {vehicle.model}
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-extrabold text-ink-950">
                      {vehicle.registrationNumber}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-ink-600">
                      {vehicleHealthLabel} · {vehicle.city}
                      {vehicle.destination ? ` → ${vehicle.destination}` : ""} ·{" "}
                      {vehicle.odometerKm.toLocaleString()} km odometer
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-card border border-dashed border-ink-200 bg-ink-50/70 p-5 text-sm font-semibold text-ink-500">
                <CarFront className="mb-3 size-5 text-ink-400" aria-hidden="true" />
                No vehicle is currently assigned to {activeDriver.name}.
              </div>
            )}
          </PageSection>

          {/* Queue counts — live from active driver */}
          <PageSection
            title="My current queues"
            description="Personal pending work is shown without exposing fleet-wide owner views."
            requirements={["REQ-driver-field-001", "REQ-trips-001"]}
          >
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
              {[
                `${pendingExpenses} reimbursement${pendingExpenses !== 1 ? "s" : ""} pending`,
                `${tripsToday} trip${tripsToday !== 1 ? "s" : ""} logged today`,
                `${openRepairs} repair report${openRepairs !== 1 ? "s" : ""} open`,
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-control border border-ink-100 bg-ink-50 p-4 text-sm font-bold text-ink-700"
                >
                  <ShieldCheck
                    className="mb-3 size-5 text-brand-600"
                    aria-hidden="true"
                  />
                  {item}
                </div>
              ))}
            </div>
          </PageSection>
        </div>
      </div>

      {/* ── Jarvis floating assistant ── */}
      <JarvisOverlay
        activeDriverId={activeDriverId}
        pageId="driver-home"
        getContextData={buildHomeContext}
        thinkingLabel="Searching your dashboard data…"
      />
    </>
  );
}
