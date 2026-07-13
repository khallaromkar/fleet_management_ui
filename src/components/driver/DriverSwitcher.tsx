"use client";

import { ChevronDown, UserCircle2 } from "lucide-react";
import { DEMO_DRIVER_PROFILES, useDriverSession } from "@/lib/driver-session";

export function DriverSwitcher() {
  const { activeDriverId, activeDriver, setActiveDriverId } = useDriverSession();

  return (
    <div className="flex items-center gap-3 rounded-card border border-brand-100 bg-brand-50/70 px-4 py-3">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white"
        aria-hidden="true"
      >
        <UserCircle2 className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Active driver
        </p>
        <p className="mt-0.5 truncate font-display text-base font-extrabold text-ink-950">
          {activeDriver.name}
        </p>
      </div>

      <div className="relative shrink-0">
        <label htmlFor="driver-switcher-select" className="sr-only">
          Switch driver
        </label>
        <select
          id="driver-switcher-select"
          value={activeDriverId}
          onChange={(e) => setActiveDriverId(e.target.value)}
          className="appearance-none rounded-full border border-ink-200 bg-white py-1.5 pl-3 pr-8 text-sm font-bold text-ink-700 shadow-sm outline-none transition focus:border-brand-300 focus:ring-2 focus:ring-brand-100 hover:border-brand-200 hover:text-brand-700 cursor-pointer"
        >
          {DEMO_DRIVER_PROFILES.map((driver) => (
            <option key={driver.id} value={driver.id}>
              {driver.name}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
