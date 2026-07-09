import Link from "next/link";
import { BellRing, IndianRupee, MapPinned, Plus, Route, UsersRound } from "lucide-react";
import { ServiceCardGrid } from "@/components/cards/ServiceCardGrid";
import { AppShell } from "@/components/layout/AppShell";
import { PageSection } from "@/components/layout/PageSection";
import { WorkspaceHeader } from "@/components/layout/WorkspaceHeader";
import { ConfirmationBanner, ResponsiveGrid, StatCard } from "@/components/ui/primitives";
import { ownerNavigation, ownerServiceCards, workspaceStats } from "@/lib/navigation";

const ownerStatPrimitives = [
  { tone: "brand", icon: IndianRupee, trend: "Revenue pulse" },
  { tone: "success", icon: MapPinned, trend: "Live movement" },
  { tone: "info", icon: UsersRound, trend: "Driver coverage" },
  { tone: "danger", icon: BellRing, trend: "Priority watch" },
] as const;

export default function OwnerPage() {
  return (
    <AppShell role="owner" navigation={ownerNavigation} activePath="/owner">
      <WorkspaceHeader
        role="owner"
        title="Owner operating cockpit"
        description="A daily fleet command surface across drivers, vehicles, trips, live movement, workshop operations, profitability, alerts, access, and insurance."
        actions={
          <>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700" href="/owner/drivers">
              <Plus className="size-4" aria-hidden="true" />
              Quick add driver
            </Link>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner/trips">
              <Route className="size-4" aria-hidden="true" />
              Plan trip
            </Link>
          </>
        }
      />

      <ResponsiveGrid columns={4}>
        {workspaceStats.owner.map((stat, index) => {
          const primitive = ownerStatPrimitives[index];
          return (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              tone={primitive.tone}
              icon={primitive.icon}
              trend={primitive.trend}
              helper={index === 0 ? "Projected across demo trips and reimbursements" : undefined}
            />
          );
        })}
      </ResponsiveGrid>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_0.95fr]">
        <ConfirmationBanner
          title="Owner cockpit ready"
          description="The command surface highlights service areas, urgent alerts, and fleet activity so owners can start daily operations from one place."
          tone="success"
        />
        <ConfirmationBanner
          title="Driver-safe separation active"
          description="Owner dashboards and alert reviews remain in the owner cockpit while driver pages focus on personal trips, expenses, repairs, and assigned vehicle guidance."
          tone="info"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <PageSection
          title="Service command grid"
          description="Every owner service area is reachable through role-scoped navigation and premium cards using LetzRyd service color tokens."
          requirements={["REQ-access-001", "REQ-experience-001"]}
        >
          <ServiceCardGrid cards={ownerServiceCards} columns={4} />
        </PageSection>

        <div className="grid gap-6">
          <PageSection
            title="Live fleet mini-map"
            description="Live movement and city markers give owners a quick fleet pulse before opening the full tracking board."
            requirements={["REQ-fleet-001"]}
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-surface-inverse p-4 text-white">
              <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px)", backgroundSize: "38px 38px" }} />
              {["Mumbai", "Pune", "Nashik"].map((city, index) => (
                <div
                  key={city}
                  className="absolute rounded-full border border-white/30 bg-white/15 px-3 py-2 text-xs font-bold backdrop-blur"
                  style={{ left: `${18 + index * 23}%`, top: `${24 + index * 17}%` }}
                >
                  {city}
                </div>
              ))}
              <div className="absolute bottom-4 left-4 right-4 rounded-card bg-white/10 p-4 backdrop-blur">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-100">Fleet pulse</p>
                <p className="mt-2 text-sm leading-6 text-white/85">31 moving vehicles · 4 workshop-bound · 2 replacement suggestions ready</p>
              </div>
            </div>
          </PageSection>

          <PageSection
            title="Urgent alerts"
            description="Owner-only alert previews stay out of driver routes."
            requirements={["REQ-owner-operations-001", "REQ-access-001"]}
          >
            <div className="space-y-3">
              {["Insurance expiring for MH 12 PQ 7781", "Critical diagnostic on workshop-bound SUV", "Unusual access attempt blocked"].map((alert) => (
                <a key={alert} href="/owner/alerts" className="flex items-center gap-3 rounded-control border border-ink-100 bg-ink-50 p-3 text-sm font-semibold text-ink-700 transition hover:border-service-alerts/30 hover:bg-service-alerts/5">
                  <BellRing className="size-5 text-service-alerts" aria-hidden="true" />
                  {alert}
                </a>
              ))}
            </div>
          </PageSection>
        </div>
      </div>
    </AppShell>
  );
}
