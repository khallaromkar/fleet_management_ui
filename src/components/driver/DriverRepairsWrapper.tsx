"use client";

import { useDriverSession } from "@/lib/driver-session";
import type { LetzRydDemoState } from "@/lib/data/types";
import { DriverRepairsClient } from "./DriverRepairsClient";

export function DriverRepairsWrapper({ initialState }: { initialState: LetzRydDemoState }) {
  const { activeDriverId } = useDriverSession();
  return <DriverRepairsClient initialState={initialState} activeDriverId={activeDriverId} />;
}
