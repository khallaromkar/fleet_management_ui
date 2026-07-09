import Link from "next/link";
import { ArrowLeft, FileHeart } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { OwnerInsuranceDashboard } from "@/components/operations/OwnerOperationsPanels";
import { getDemoState } from "@/lib/data/repository";
import { ownerNavigation } from "@/lib/navigation";

export default function OwnerInsurancePage() {
  const initialState = getDemoState();

  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner/insurance">
      <WorkspaceHeader
        role="owner"
        title="Insurance policies, renewals, and claim risk"
        description="Track commercial policy coverage, renewal urgency, filed claims, accident-risk alerts, and statutory maintenance links before assigning vehicles."
        badge="REQ-insurance-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Owner cockpit
          </Link>
        }
      />
      <OwnerInsuranceDashboard initialState={initialState} />
      <div className="mt-6 rounded-card border border-service-insurance/20 bg-service-insurance/5 p-4 text-sm font-semibold leading-6 text-ink-700">
        <FileHeart className="mb-3 size-5 text-service-insurance" aria-hidden="true" />
        Insurance coverage, renewal, and claim data remains in owner operations and is not rendered inside the driver workspace.
      </div>
    </AppShell>
  );
}
