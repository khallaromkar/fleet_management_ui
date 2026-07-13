"use client";

import { useDriverSession } from "@/lib/driver-session";
import type { LetzRydDemoState } from "@/lib/data/types";
import { DriverTripsClient } from "./DriverTripsClient";

export function DriverTripsWrapper({ initialState }: { initialState: LetzRydDemoState }) {
  const { activeDriverId } = useDriverSession();
  return <DriverTripsClient initialState={initialState} activeDriverId={activeDriverId} />;
}
