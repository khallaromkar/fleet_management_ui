import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { OwnerTripsClient } from "@/components/trips/OwnerTripsClient";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerTripsPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/trips">
      <WorkspaceHeader
        role="owner"
        title="Owner trip planning, playback, analytics, and revenue"
        description="Plan owner-visible routes, calculate dead kilometers from city-pair mapping, replay route movement, and review revenue analytics without exposing the owner queue to driver-only trip logging."
        badge="REQ-trips-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerTripsClient initialState={initialState} />
    </AppShell>
  );
}
