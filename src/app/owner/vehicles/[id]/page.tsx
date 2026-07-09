import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { VehicleNotFound, VehicleProfilePanels, getVehicleProfileData } from "@/components/vehicles/VehicleProfilePanels";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

interface OwnerVehicleProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function OwnerVehicleProfilePage({ params }: OwnerVehicleProfilePageProps) {
  const { id } = await params;
  const initialState = getDemoState();
  const profile = getVehicleProfileData(initialState, id);

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/vehicles">
      <WorkspaceHeader
        role="owner"
        title={profile ? `Vehicle profile: ${profile.vehicle.registrationNumber}` : "Vehicle profile"}
        description="Open the shared vehicle profile with manual accordion cards, OBD diagnostics, fuel entries, and health/service history."
        badge="REQ-vehicles-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner/vehicles">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Vehicle readiness
          </Link>
        }
      />
      {profile ? <VehicleProfilePanels profile={profile} /> : <VehicleNotFound backHref="/owner/vehicles" backLabel="Back to vehicles" />}
    </AppShell>
  );
}
