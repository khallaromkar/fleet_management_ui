import Link from "next/link";
import { ArrowLeft, CarFront, Sparkles } from "lucide-react";
import { DriverAssistantChat } from "@/components/assistant/DriverAssistantChat";
import { getDemoState } from "@/lib/data/repository";

const ACTIVE_DRIVER_ID = "drv-arjun";

export default function DriverAssistantPage() {
  const initialState = getDemoState();

  return (
    /*
     * Full-viewport shell — intentionally bypasses AppShell so the chat
     * fills the entire screen with no sidebar, no padding, no container.
     */
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">

      {/* ── Slim top bar ── */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-ink-100 bg-white/90 px-4 backdrop-blur sm:px-6">
        {/* Left: back + identity */}
        <div className="flex items-center gap-3">
          <Link
            href="/driver"
            className="grid size-8 place-items-center rounded-full border border-ink-200 text-ink-500 transition hover:border-brand-300 hover:text-brand-600"
            aria-label="Back to driver workspace"
          >
            <ArrowLeft className="size-3.5" />
          </Link>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full bg-service-assistant/10 px-2.5 py-0.5 text-xs font-bold text-service-assistant">
              <Sparkles className="size-3" aria-hidden="true" />
              Jarvis AI
            </span>
            <span className="hidden text-sm font-semibold text-ink-950 sm:inline">
              Vehicle assistant
            </span>
          </div>
        </div>

        {/* Right: vehicle guidance */}
        <Link
          href="/driver/vehicle"
          className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-3.5 py-1.5 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700"
        >
          <CarFront className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Vehicle guidance</span>
        </Link>
      </header>

      {/* ── Chat fills remaining height ── */}
      <div className="min-h-0 flex-1">
        <DriverAssistantChat initialState={initialState} activeDriverId={ACTIVE_DRIVER_ID} />
      </div>

    </div>
  );
}
