"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useDriverSession } from "@/lib/driver-session";
import { getDemoState } from "@/lib/data/repository";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getAssignedDriverVehicleProfile } from "@/components/vehicles/VehicleProfilePanels";

export function DriverVehicleHeader() {
  const { activeDriverId } = useDriverSession();
  const state = getDemoState();
  const profile = getAssignedDriverVehicleProfile(state, activeDriverId);

  return (
    <WorkspaceHeader
      role="driver"
      title={profile ? `My assigned vehicle: ${profile.vehicle.registrationNumber}` : "My assigned vehicle"}
      description="Driver-scoped vehicle guidance with manual accordion cards, OBD diagnostics, fuel context, and health/service signals for the assigned vehicle only."
      badge="REQ-vehicles-001"
      actions={
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700"
          href="/driver"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Driver workspace
        </Link>
      }
    />
  );
}
