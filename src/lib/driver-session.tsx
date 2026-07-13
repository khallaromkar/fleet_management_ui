"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface DriverProfile {
  id: string;
  name: string;
}

/** The three demo driver accounts exposed in the driver workspace. */
export const DEMO_DRIVER_PROFILES: DriverProfile[] = [
  { id: "drv-john", name: "Rohan Verma" },
  { id: "drv-anna", name: "Priya Nair" },
  { id: "drv-emma", name: "Sneha Joshi" },
];

const DEFAULT_DRIVER_ID = DEMO_DRIVER_PROFILES[0].id;
const STORAGE_KEY = "letzryd.active-driver.v3";

interface DriverSessionContextValue {
  activeDriverId: string;
  activeDriver: DriverProfile;
  setActiveDriverId: (id: string) => void;
}

const DriverSessionContext = createContext<DriverSessionContextValue | null>(null);

export function DriverSessionProvider({ children }: { children: ReactNode }) {
  const [activeDriverId, setActiveDriverIdState] = useState<string>(DEFAULT_DRIVER_ID);

  // Hydrate from localStorage after mount to avoid SSR mismatch.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && DEMO_DRIVER_PROFILES.some((d) => d.id === stored)) {
        setActiveDriverIdState(stored);
      }
    } catch {
      // localStorage unavailable — silently fall back to default.
    }
  }, []);

  const setActiveDriverId = useCallback((id: string) => {
    setActiveDriverIdState(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // ignore write failures
    }
  }, []);

  const activeDriver =
    DEMO_DRIVER_PROFILES.find((d) => d.id === activeDriverId) ?? DEMO_DRIVER_PROFILES[0];

  return (
    <DriverSessionContext.Provider value={{ activeDriverId, activeDriver, setActiveDriverId }}>
      {children}
    </DriverSessionContext.Provider>
  );
}

export function useDriverSession(): DriverSessionContextValue {
  const ctx = useContext(DriverSessionContext);
  if (!ctx) {
    throw new Error("useDriverSession must be used inside <DriverSessionProvider>");
  }
  return ctx;
}
