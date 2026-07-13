"use client";

import { useDriverSession } from "@/lib/driver-session";
import type { LetzRydDemoState } from "@/lib/data/types";
import { DriverExpensesClient } from "./DriverExpensesClient";

export function DriverExpensesWrapper({ initialState }: { initialState: LetzRydDemoState }) {
  const { activeDriverId } = useDriverSession();
  return <DriverExpensesClient initialState={initialState} activeDriverId={activeDriverId} />;
}
