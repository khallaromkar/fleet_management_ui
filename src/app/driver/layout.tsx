import type { ReactNode } from "react";
import { DriverSessionProvider } from "@/lib/driver-session";

export default function DriverLayout({ children }: { children: ReactNode }) {
  return <DriverSessionProvider>{children}</DriverSessionProvider>;
}
