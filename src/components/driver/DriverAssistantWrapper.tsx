"use client";

import { useDriverSession } from "@/lib/driver-session";
import type { LetzRydDemoState } from "@/lib/data/types";
import { DriverAssistantChat } from "@/components/assistant/DriverAssistantChat";

export function DriverAssistantWrapper({ initialState }: { initialState: LetzRydDemoState }) {
  const { activeDriverId } = useDriverSession();
  return <DriverAssistantChat initialState={initialState} activeDriverId={activeDriverId} />;
}
