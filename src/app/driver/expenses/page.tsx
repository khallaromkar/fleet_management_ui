import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DriverExpensesClient } from "@/components/driver/DriverExpensesClient";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { driverNavigation } from "@/lib/navigation";

const ACTIVE_DRIVER_ID = "drv-arjun";

export default function DriverExpensesPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver/expenses">
      <WorkspaceHeader
        role="driver"
        title="Driver expenses and reimbursements"
        description="Log field spend, attach receipt names, and review reimbursement status for the active driver without exposing other drivers' claims."
        badge="REQ-driver-field-001"
        actions={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/driver">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Driver workspace
          </Link>
        }
      />
      <DriverExpensesClient initialState={initialState} activeDriverId={ACTIVE_DRIVER_ID} />
    </AppShell>
  );
}
