import { CarFront, MessageCircleQuestion, ReceiptText, Route, ShieldCheck, Wrench } from "lucide-react";
import { ServiceCardGrid } from "@/components/cards/ServiceCardGrid";
import { AppShell } from "@/components/layout/AppShell";
import { PageSection } from "@/components/layout/PageSection";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import {
  ActionButton,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  SelectInput,
  StatCard,
  TextArea,
  TextInput,
} from "@/components/ui/primitives";
import { driverNavigation, driverServiceCards, workspaceStats } from "@/lib/navigation";

const driverStatPrimitives = [
  { tone: "info", icon: CarFront, trend: "Driver scoped" },
  { tone: "brand", icon: Route, trend: "Driver scoped" },
  { tone: "warning", icon: ReceiptText, trend: "Driver scoped" },
  { tone: "success", icon: ShieldCheck, trend: "Driver scoped" },
] as const;

export default function DriverPage() {
  return (
    <AppShell role="driver" navigation={driverNavigation} activePath="/driver">
      <WorkspaceHeader
        role="driver"
        title="Driver field workspace"
        description="A mobile-first driver home for personal expenses, own trips, in-route repair reports, assigned vehicle guidance, and assistant access."
        actions={
          <>
            <a className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700" href="/driver/expenses">
              <ReceiptText className="size-4" aria-hidden="true" />
              Log expense
            </a>
            <a className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/driver/assistant">
              <MessageCircleQuestion className="size-4" aria-hidden="true" />
              Ask assistant
            </a>
          </>
        }
      />

      <ResponsiveGrid columns={4}>
        {workspaceStats.driver.map((stat, index) => {
          const primitive = driverStatPrimitives[index];
          return (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              tone={primitive.tone}
              icon={primitive.icon}
              trend={primitive.trend}
              helper={index === 0 ? "Scoped to the assigned driver vehicle" : undefined}
            />
          );
        })}
      </ResponsiveGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <PageSection
          title="Quick claim capture"
          description="Start common field records from one compact form before opening the dedicated expense, trip, or repair workflow."
          requirements={["REQ-experience-001", "NFR-UX-1"]}
          actions={<FeedbackToast message="Expense draft saved" detail="The record type and reference stay visible while the driver continues working." tone="success" />}
        >
          <form className="grid gap-4 sm:grid-cols-2" aria-label="Driver quick claim capture form">
            <FormField label="Record type" htmlFor="quick-record-type" required>
              <SelectInput id="quick-record-type" name="recordType" defaultValue="expense">
                <option value="expense">Driver expense</option>
                <option value="trip">Trip log</option>
                <option value="repair">Repair report</option>
              </SelectInput>
            </FormField>
            <FormField label="Reference" htmlFor="quick-reference" hint="Use a route, receipt, or repair note the owner can recognize.">
              <TextInput id="quick-reference" name="reference" defaultValue="Fuel receipt · MH 12 RT 4550" />
            </FormField>
            <FormField label="Notes" htmlFor="quick-notes" className="sm:col-span-2">
              <TextArea id="quick-notes" name="notes" defaultValue="Fuel refill completed at Wakad before the airport drop." />
            </FormField>
            <div className="sm:col-span-2">
              <ActionButton type="button">
                <Wrench className="size-4" aria-hidden="true" />
                Save quick draft
              </ActionButton>
            </div>
          </form>
        </PageSection>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <PageSection
          title="Quick field actions"
          description="Driver navigation exposes only personal field workflows; owner-only analytics, city ranking, and access-control pages are not rendered here."
          requirements={["REQ-access-001", "REQ-driver-field-001", "REQ-experience-001"]}
        >
          <ServiceCardGrid cards={driverServiceCards} columns={2} />
        </PageSection>

        <div className="grid gap-6">
          <PageSection
            title="Assigned vehicle"
            description="Current vehicle status, manual shortcuts, and safe-operating tips stay front-and-center for the driver."
            requirements={["REQ-vehicles-001", "REQ-experience-001"]}
            actions={
              <a className="inline-flex min-h-9 items-center gap-2 rounded-full border border-service-vehicles/20 bg-white px-3 py-1.5 text-xs font-bold text-service-vehicles transition hover:bg-service-vehicles/5" href="/driver/vehicle">
                Open vehicle page
              </a>
            }
          >
            <div className="rounded-card border border-service-vehicles/20 bg-service-vehicles/5 p-5">
              <div className="flex items-start gap-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-service-vehicles/10 text-service-vehicles ring-1 ring-service-vehicles/20" aria-hidden="true">
                  <CarFront className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-service-vehicles">Mahindra Bolero Neo</p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-ink-950">MH 12 RT 4550</h2>
                  <p className="mt-2 text-sm leading-6 text-ink-600">Health clear · Next service in 840 km · FAQ shortcuts ready for tyre pressure, battery, warning light, and noise checks.</p>
                </div>
              </div>
            </div>
          </PageSection>

          <PageSection
            title="My current queues"
            description="Personal pending work is shown without exposing fleet-wide owner views."
            requirements={["REQ-driver-field-001", "REQ-trips-001"]}
          >
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
              {["3 reimbursements pending", "2 trips logged today", "1 repair report open"].map((item) => (
                <div key={item} className="rounded-control border border-ink-100 bg-ink-50 p-4 text-sm font-bold text-ink-700">
                  <ShieldCheck className="mb-3 size-5 text-brand-600" aria-hidden="true" />
                  {item}
                </div>
              ))}
            </div>
          </PageSection>
        </div>
      </div>
    </AppShell>
  );
}
