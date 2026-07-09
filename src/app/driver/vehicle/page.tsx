import Link from "next/link";
import { ArrowLeft, CarFront, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { DriverVehicleProfile, VehicleNotFound, getAssignedDriverVehicleProfile } from "@/components/vehicles/VehicleProfilePanels";
import { getDemoState } from "@/lib/data/repository";
import { driverNavigation } from "@/lib/navigation";

export default function DriverVehiclePage() {
  const initialState = getDemoState();
  const profile = getAssignedDriverVehicleProfile(initialState, "drv-arjun");

  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver/vehicle">
      <WorkspaceHeader
        role="driver"
        title={profile ? `My assigned vehicle: ${profile.vehicle.registrationNumber}` : "My assigned vehicle"}
        description="Driver-scoped vehicle guidance with manual accordion cards, OBD diagnostics, fuel context, and health/service signals for the assigned vehicle only."
        badge="REQ-vehicles-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/driver">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Driver workspace
          </Link>
        }
      />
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
    </AppShell>
  );
}
