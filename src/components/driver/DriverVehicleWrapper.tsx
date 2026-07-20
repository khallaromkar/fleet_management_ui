"use client";

import { useEffect, useState } from "react";
import { CarFront, ShieldCheck } from "lucide-react";
import { useDriverSession } from "@/lib/driver-session";
import { getDemoState, subscribeToDemoState } from "@/lib/data/repository";
import {
  DriverVehicleProfile,
  VehicleNotFound,
  getAssignedDriverVehicleProfile,
} from "@/components/vehicles/VehicleProfilePanels";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";
import { useJarvisContext } from "@/lib/hooks/useJarvisContext";

export function DriverVehicleWrapper() {
  const { activeDriverId } = useDriverSession();

  const [state, setState] = useState(() => getDemoState());
  useEffect(() => subscribeToDemoState(setState), []);

  // Universal context — answers any question from any page
  const { buildContext } = useJarvisContext(activeDriverId, state);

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
        pageId="driver"
        getContextData={buildContext}
        thinkingLabel="Searching your data…"
      />
    </>
  );
}
