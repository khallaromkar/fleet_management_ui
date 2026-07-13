import { AppShell } from "@/components/layout/AppShell";
import { DriverHomeContent } from "@/components/driver/DriverHomeContent";
import { getDemoState } from "@/lib/data/repository";
import { driverNavigation } from "@/lib/navigation";

export default function DriverPage() {
  const initialState = getDemoState();

  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver">
      <DriverHomeContent initialState={initialState} />
    </AppShell>
  );
}
