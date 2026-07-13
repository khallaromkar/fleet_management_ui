import { AppShell } from "@/components/layout/AppShell";
import { DriverVehicleHeader } from "@/components/driver/DriverVehicleHeader";
import { DriverVehicleWrapper } from "@/components/driver/DriverVehicleWrapper";
import { driverNavigation } from "@/lib/navigation";

export default function DriverVehiclePage() {
  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver/vehicle">
      <DriverVehicleHeader />
      <DriverVehicleWrapper />
    </AppShell>
  );
}
