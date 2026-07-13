"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CarFront, ShieldCheck } from "lucide-react";
import { useDriverSession } from "@/lib/driver-session";
import { getDemoState, subscribeToDemoState } from "@/lib/data/repository";
import {
  DriverVehicleProfile,
  VehicleNotFound,
  getAssignedDriverVehicleProfile,
} from "@/components/vehicles/VehicleProfilePanels";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";

export function DriverVehicleWrapper() {
  const { activeDriverId } = useDriverSession();

  // Subscribe so profile re-renders when state changes (e.g. vehicle reassigned).
  const [state, setState] = useState(() => getDemoState());
  useEffect(() => subscribeToDemoState(setState), []);

  // stateRef so the Jarvis getter always reads the latest state.
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  const buildVehicleContext = useCallback(() => {
    const s       = stateRef.current;
    const driver  = s.drivers.find((d) => d.id === activeDriverId);
    const vehicle = driver?.assignedVehicleId
      ? s.vehicles.find((v) => v.id === driver.assignedVehicleId)
      : undefined;
    const diagnostic = vehicle
      ? s.diagnosticReadings?.find((d) => d.vehicleId === vehicle.id)
      : undefined;
    const fuelEntries = vehicle
      ? (s.fuelEntries ?? []).filter((f) => f.vehicleId === vehicle.id).slice(-5)
      : [];
    const maintenance = vehicle
      ? (s.maintenanceEvents ?? []).filter((m) => m.vehicleId === vehicle.id)
      : [];
    const repairs = s.repairReports.filter((r) => r.driverId === activeDriverId);
    return {
      driver:  driver  ?? null,
      vehicle: vehicle ?? null,
      diagnostic: diagnostic ?? null,
      fuelEntries,
      maintenance,
      repairs,
      summary: {
        healthState:   vehicle?.healthState ?? null,
        status:        vehicle?.status ?? null,
        odometerKm:    vehicle?.odometerKm ?? null,
        openRepairs:   repairs.filter((r) => r.status === "open").length,
        upcomingMaint: maintenance.filter((m) => m.status === "upcoming").length,
        overdueMaint:  maintenance.filter((m) => m.status === "overdue").length,
      },
    };
  }, [activeDriverId]);

  const profile = getAssignedDriverVehicleProfile(state, activeDriverId);

  return (
    <>
      {profile ? <DriverVehicleProfile profile={profile} /> : <VehicleNotFound backHref="/driver" backLabel="Back to driver home" />}
      {profile ? (
        <div className="mt-6 rounded-card border border-service-vehicles/20 bg-service-vehicles/5 p-4 text-sm font-semibold leading-6 text-ink-700">
          <CarFront className="mb-3 size-5 text-service-vehicles" aria-hidden="true" />
          Driver access is scoped to the assigned vehicle. Fleet-wide vehicle lists, owner risk lanes, and other driver assignments stay in the owner cockpit.
          <div className="mt-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
            <ShieldCheck className="size-4 text-service-vehicles" aria-hidden="true" />
            Assigned vehicle guidance only
          </div>
        </div>
      ) : null}

      {/* ── Jarvis floating assistant ── */}
      <JarvisOverlay
        activeDriverId={activeDriverId}
        pageId="driver-vehicle"
        getContextData={buildVehicleContext}
        thinkingLabel="Searching your vehicle data…"
      />
    </>
  );
}
