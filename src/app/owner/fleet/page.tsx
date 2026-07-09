import Link from "next/link";
import { ArrowLeft, MapPinned } from "lucide-react";
import { OwnerFleetClient } from "@/components/fleet/OwnerFleetClient";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerFleetPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/fleet">
      <WorkspaceHeader
        role="owner"
        title="Fleet status, live tracking, utilization, and swap assistant"
        description="Group vehicles by operating status, watch animated route movement across Nabha, Patiala, Ludhiana, and metro corridors, and rank replacement vehicles for workshop disruptions."
        badge="REQ-fleet-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerFleetClient initialState={initialState} />
      <div className="mt-6 rounded-card border border-service-fleet/20 bg-service-fleet/5 p-4 text-sm font-semibold leading-6 text-ink-700">
        <MapPinned className="mb-3 size-5 text-service-fleet" aria-hidden="true" />
        The fleet board uses live-style route animation and city markers to show owner operating coverage across active corridors.
      </div>
    </AppShell>
  );
}
