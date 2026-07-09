import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { OwnerAccessControlDashboard } from "@/components/operations/OwnerOperationsPanels";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerAccessControlPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/access-control">
      <WorkspaceHeader
        role="owner"
        title="Access control matrix and activity logs"
        description="Review owner, dispatcher, accountant, and driver permission scopes with activity records for access review."
        badge="REQ-access-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerAccessControlDashboard initialState={initialState} />
    </AppShell>
  );
}
