import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { OwnerProfitabilityDashboard } from "@/components/operations/OwnerOperationsPanels";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerProfitabilityPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/profitability">
      <WorkspaceHeader
        role="owner"
        title="Profitability, expenses, and city leaderboard"
        description="Review owner-visible revenue, driver expenses, repair exposure, margin trend, and city profitability rankings from the fleet operating cockpit."
        badge="REQ-owner-operations-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerProfitabilityDashboard initialState={initialState} />
    </AppShell>
  );
}
