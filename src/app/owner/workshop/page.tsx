import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { OwnerWorkshopClient } from "@/components/workshop/OwnerWorkshopClient";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerWorkshopPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/workshop">
      <WorkspaceHeader
        role="owner"
        title="Workshop maintenance, repairs, calendar, costs, and performance"
        description="Schedule service, track repairs, review bulletins and campaigns, scan a workshop calendar, control repair costs, and rank workshop performance from one compact owner workspace."
        badge="REQ-workshop-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerWorkshopClient initialState={initialState} />
    </AppShell>
  );
}
