import Link from "next/link";
import { ArrowLeft, CarFront } from "lucide-react";
import { DriverRepairsWrapper } from "@/components/driver/DriverRepairsWrapper";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { driverNavigation } from "@/lib/navigation";

export default function DriverRepairsPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver/repairs">
      <WorkspaceHeader
        role="driver"
        title="In-route repair reporting"
        description="Report vehicle issues from the road, attach photo filenames as metadata, and review only the active driver's assigned-vehicle repair queue."
        badge="REQ-driver-field-001"
        actions={
          <>
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700"
              href="/driver"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Driver workspace
            </Link>
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700"
              href="/driver/vehicle"
            >
              <CarFront className="size-4" aria-hidden="true" />
              Vehicle guidance
            </Link>
          </>
        }
      />
      <DriverRepairsWrapper initialState={initialState} />
    </AppShell>
  );
}
