import Link from "next/link";
import { ArrowLeft, Bot, CarFront } from "lucide-react";
import { DriverAssistantChat } from "@/components/assistant/DriverAssistantChat";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { getDemoState } from "@/lib/data/repository";
import { driverNavigation } from "@/lib/navigation";

const ACTIVE_DRIVER_ID = "drv-arjun";

export default function DriverAssistantPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver/assistant">
      <WorkspaceHeader
        role="driver"
        title="Driver vehicle assistant"
        description="Ask typed or spoken sample vehicle questions, review editable recognized text, and hear deterministic answers when browser speech synthesis is available."
        badge="REQ-driver-assistant-001"
        actions={
          <>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/driver">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Driver workspace
            </Link>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700" href="/driver/vehicle">
              <CarFront className="size-4" aria-hidden="true" />
              Vehicle guidance
            </Link>
          </>
        }
      />
      <DriverAssistantChat initialState={initialState} activeDriverId={ACTIVE_DRIVER_ID} />
      <div className="mt-6 rounded-card border border-service-assistant/20 bg-service-assistant/5 p-4 text-sm font-semibold leading-6 text-ink-700">
        <Bot className="mb-3 size-5 text-service-assistant" aria-hidden="true" />
        The assistant uses a local <code className="rounded bg-white px-1.5 py-0.5 text-xs text-service-assistant">askAssistant(question)</code> sample lookup only. It does not make real AI or network calls, and voice features are guarded by browser support detection.
      </div>
    </AppShell>
  );
}
