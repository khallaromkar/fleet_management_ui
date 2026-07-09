import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OwnerDriverProfileClient } from "@/components/drivers/OwnerDriverProfileClient";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

interface OwnerDriverProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function OwnerDriverProfilePage({ params }: OwnerDriverProfilePageProps) {
  const { id } = await params;
  const initialState = getDemoState();
  const driver = initialState.drivers.find((item) => item.id === id);

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/drivers">
      <WorkspaceHeader
        role="owner"
        title={driver ? `Driver profile: ${driver.name}` : "Driver profile"}
        description="Review score, behavior summary, assignment, trip and incident history for an owner-managed driver profile."
        badge="REQ-drivers-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner/drivers">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Driver leaderboard
          </Link>
        }
      />
      <OwnerDriverProfileClient driverId={id} initialState={initialState} />
    </AppShell>
  );
}
