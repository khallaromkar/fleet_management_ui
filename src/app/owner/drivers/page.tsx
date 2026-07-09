import { ArrowLeft, UserPlus } from "lucide-react";
import Link from "next/link";
import { OwnerDriversClient } from "@/components/drivers/OwnerDriversClient";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerDriversPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/drivers">
      <WorkspaceHeader
        role="owner"
        title="Owner driver onboarding, profiles, scoring, and leaderboard"
        description="Onboard persistent drivers, compare scores from trip and incident activity, and open detailed driver profiles without exposing this fleet-wide leaderboard to driver routes."
        badge="REQ-drivers-001"
        actions={
          <>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Owner cockpit
            </Link>
            <a className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700" href="#driver-name">
              <UserPlus className="size-4" aria-hidden="true" />
              Driver onboarding
            </a>
          </>
        }
      />
      <OwnerDriversClient initialState={initialState} />
    </AppShell>
  );
}
