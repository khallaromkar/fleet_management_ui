"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Gauge,
  IndianRupee,
  Megaphone,
  ReceiptText,
  Wrench,
} from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import { ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import {
  buildMaintenanceSchedule,
  buildRepairTrackingQueue,
  buildWorkshopCalendar,
  rankWorkshopPerformance,
  summarizeWorkshopCosts,
  summarizeWorkshopMetrics,
} from "@/lib/data/calculations";
import type { LetzRydDemoState, MaintenanceEvent, RepairJob, Vehicle } from "@/lib/data/types";
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatPercent, titleCase } from "@/lib/format";

interface OwnerWorkshopClientProps {
  initialState: LetzRydDemoState;
}

type StatusTone = "brand" | "success" | "warning" | "danger" | "neutral" | "info";
type WorkshopTab = "schedule" | "repairs" | "campaigns" | "calendar" | "costs" | "performance";

const maintenanceTone: Record<MaintenanceEvent["status"], StatusTone> = {
  upcoming: "warning",
  overdue: "danger",
  completed: "success",
};

const repairTone: Record<RepairJob["status"], StatusTone> = {
  open: "danger",
  assigned: "warning",
  "in-workshop": "info",
  resolved: "success",
};

const tabs: Array<{ id: WorkshopTab; label: string; icon: typeof Wrench; summary: string }> = [
  { id: "schedule", label: "Schedule", icon: ClipboardCheck, summary: "Maintenance due dates" },
  { id: "repairs", label: "Repairs", icon: Wrench, summary: "Repair tracking" },
  { id: "campaigns", label: "Campaigns", icon: Megaphone, summary: "Bulletins and recalls" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, summary: "Daily workshop plan" },
  { id: "costs", label: "Costs", icon: ReceiptText, summary: "Spend breakdowns" },
  { id: "performance", label: "Performance", icon: BarChart3, summary: "Workshop scorecards" },
];

const serviceCampaigns = [
  {
    id: "campaign-monsoon-brake",
    title: "Monsoon brake inspection campaign",
    scope: "All Pune and Mumbai vehicles above 60,000 km",
    dueDate: "2026-07-18",
    completion: 0.62,
    tone: "warning" as StatusTone,
    ownerAction: "Prioritize MH 14 DZ 2290 and MH 12 RT 4550 before airport blocks.",
  },
  {
    id: "campaign-p0420-sensor",
    title: "P0420 catalyst efficiency bulletin",
    scope: "Ertiga and Dzire diagnostics with amber engine warnings",
    dueDate: "2026-07-12",
    completion: 0.35,
    tone: "danger" as StatusTone,
    ownerAction: "Westline Motors must confirm sensor inventory before vehicle intake.",
  },
  {
    id: "campaign-renewal-desk",
    title: "Insurance and pollution renewal desk",
    scope: "Commercial vehicles with July statutory deadlines",
    dueDate: "2026-07-15",
    completion: 0.78,
    tone: "info" as StatusTone,
    ownerAction: "Link policy desk renewals with scheduled service appointments.",
  },
];

function vehicleLabel(vehicle?: Pick<Vehicle, "registrationNumber" | "model" | "city">) {
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model} · ${vehicle.city}` : "Unassigned vehicle";
}

function shortVehicleLabel(vehiclesById: Map<string, Vehicle>, vehicleId: string) {
  const vehicle = vehiclesById.get(vehicleId);
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "Vehicle not found";
}

function ProgressBar({ value, tone = "brand" }: { value: number; tone?: StatusTone }) {
  const colorClass = {
    brand: "from-brand-600 to-accent-cyan",
    success: "from-status-success to-accent-emerald",
    warning: "from-status-warning to-accent-amber",
    danger: "from-status-danger to-accent-rose",
    neutral: "from-ink-400 to-ink-600",
    info: "from-status-info to-accent-cyan",
  }[tone];

  return (
    <div className="h-3 overflow-hidden rounded-full bg-ink-100" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <div className={`h-full rounded-full bg-gradient-to-r ${colorClass}`} style={{ width: `${Math.max(Math.min(value, 100), 4)}%` }} />
    </div>
  );
}

function SchedulePanel({ state }: { state: LetzRydDemoState }) {
  const schedule = buildMaintenanceSchedule(state.maintenanceEvents, state.vehicles);

  return (
    <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-3">
        {schedule.map((event) => (
          <article key={event.id} className="rounded-card border border-ink-100 bg-ink-50/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={maintenanceTone[event.status]}>{titleCase(event.status)}</StatusBadge>
                  <StatusBadge tone={event.priority === "critical" ? "danger" : event.priority === "warning" ? "warning" : "neutral"}>
                    {event.daysUntilDue < 0 ? `${Math.abs(event.daysUntilDue)} days overdue` : `${event.daysUntilDue} days left`}
                  </StatusBadge>
                </div>
                <h3 className="mt-3 font-display text-lg font-extrabold text-ink-950">{titleCase(event.type)} appointment</h3>
                <p className="mt-1 text-sm font-semibold text-ink-600">{vehicleLabel(event.vehicle)}</p>
              </div>
              <p className="font-display text-xl font-black text-service-workshop">{formatCurrency(event.costEstimate)}</p>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div className="rounded-control bg-white p-3">
                <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Due date</dt>
                <dd className="mt-1 font-black text-ink-950">{formatDate(event.dueDate)}</dd>
              </div>
              <div className="rounded-control bg-white p-3">
                <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Workshop</dt>
                <dd className="mt-1 font-black text-ink-950">{event.workshopName}</dd>
              </div>
              <div className="rounded-control bg-white p-3">
                <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Owner action</dt>
                <dd className="mt-1 font-black text-ink-950">{event.status === "overdue" ? "Approve bay now" : "Confirm slot"}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
      <aside className="rounded-card border border-service-workshop/20 bg-service-workshop/5 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-service-workshop">Schedule triage</p>
        <h3 className="mt-2 font-display text-2xl font-black text-ink-950">Compact service desk</h3>
        <p className="mt-2 text-sm leading-6 text-ink-700">Service, insurance, pollution, brake, and renewal deadlines stay in one owner workflow so workshop decisions do not split across routes.</p>
        <div className="mt-5 grid gap-3">
          {schedule.slice(0, 3).map((event) => (
            <div key={`triage-${event.id}`} className="rounded-control bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-black text-ink-950">{shortVehicleLabel(new Map(state.vehicles.map((vehicle) => [vehicle.id, vehicle])), event.vehicleId)}</span>
                <StatusBadge tone={maintenanceTone[event.status]}>{titleCase(event.status)}</StatusBadge>
              </div>
              <p className="mt-2 text-sm font-semibold text-ink-600">{event.workshopName} · {formatDate(event.dueDate)}</p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function RepairsPanel({ state }: { state: LetzRydDemoState }) {
  const queue = buildRepairTrackingQueue(state.repairJobs, state.vehicles);

  return (
    <div className="space-y-4">
      {queue.map((job) => (
        <article key={job.id} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={repairTone[job.status]}>{titleCase(job.status)}</StatusBadge>
                <StatusBadge tone={job.ageDays >= 3 ? "warning" : "neutral"}>{job.ageDays} day(s) open</StatusBadge>
              </div>
              <h3 className="mt-3 font-display text-xl font-black text-ink-950">{vehicleLabel(job.vehicle)}</h3>
              <p className="mt-1 text-sm font-semibold leading-6 text-ink-600">{job.issueSummary}</p>
            </div>
            <p className="font-display text-2xl font-black text-service-workshop">{formatCurrency(job.cost)}</p>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.65fr]">
            <div>
              <div className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
                <span>Repair progress</span>
                <span>{job.progressPercent}%</span>
              </div>
              <div className="mt-2">
                <ProgressBar value={job.progressPercent} tone={repairTone[job.status]} />
              </div>
            </div>
            <div className="rounded-control bg-ink-50 p-3 text-sm leading-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Next step</p>
              <p className="mt-1 font-bold text-ink-950">{job.nextStep}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function CampaignsPanel() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {serviceCampaigns.map((campaign) => (
        <article key={campaign.id} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-service-workshop/10 text-service-workshop ring-1 ring-service-workshop/20">
              <Megaphone className="size-5" aria-hidden="true" />
            </span>
            <StatusBadge tone={campaign.tone}>{formatPercent(campaign.completion)} complete</StatusBadge>
          </div>
          <h3 className="mt-4 font-display text-xl font-black text-ink-950">{campaign.title}</h3>
          <p className="mt-2 text-sm font-semibold leading-6 text-ink-600">{campaign.scope}</p>
          <div className="mt-4">
            <ProgressBar value={campaign.completion * 100} tone={campaign.tone} />
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="rounded-control bg-ink-50 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Target date</dt>
              <dd className="mt-1 font-black text-ink-950">{formatDate(campaign.dueDate)}</dd>
            </div>
            <div className="rounded-control bg-service-workshop/5 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Owner action</dt>
              <dd className="mt-1 font-bold text-ink-950">{campaign.ownerAction}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}

function CalendarPanel({ state }: { state: LetzRydDemoState }) {
  const vehiclesById = useMemo(() => new Map(state.vehicles.map((vehicle) => [vehicle.id, vehicle])), [state.vehicles]);
  const calendarRows = buildWorkshopCalendar(state.maintenanceEvents, state.repairJobs);

  return (
    <div className="overflow-hidden rounded-card border border-ink-100 bg-white shadow-sm">
      <div className="grid grid-cols-[0.6fr_1.2fr_0.85fr_0.7fr] gap-3 border-b border-ink-100 bg-ink-50 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
        <span>Date</span>
        <span>Vehicle and work</span>
        <span>Workshop</span>
        <span>Status</span>
      </div>
      {calendarRows.map((row) => (
        <article key={`${row.type}-${row.id}`} className="grid grid-cols-[0.6fr_1.2fr_0.85fr_0.7fr] gap-3 border-b border-ink-100 px-4 py-4 last:border-b-0">
          <div>
            <p className="font-black text-ink-950">{formatDate(row.date)}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{titleCase(row.type)}</p>
          </div>
          <div>
            <h3 className="font-bold text-ink-950">{row.title}</h3>
            <p className="mt-1 text-sm font-semibold text-ink-600">{shortVehicleLabel(vehiclesById, row.vehicleId)}</p>
          </div>
          <p className="text-sm font-bold text-ink-700">{row.workshopName}</p>
          <StatusBadge tone={row.type === "repair" ? repairTone[row.status as RepairJob["status"]] : maintenanceTone[row.status as MaintenanceEvent["status"]]}>{titleCase(row.status)}</StatusBadge>
        </article>
      ))}
    </div>
  );
}

function CostsPanel({ state }: { state: LetzRydDemoState }) {
  const costs = summarizeWorkshopCosts(state.repairJobs, state.maintenanceEvents);
  const maxCost = Math.max(...costs.byWorkshop.map((row) => row.total), 1);

  return (
    <div className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
      <div className="rounded-card border border-service-workshop/20 bg-service-workshop/5 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-service-workshop">Cost exposure</p>
        <p className="mt-3 font-display text-4xl font-black text-ink-950">{formatCurrency(costs.totalExposure)}</p>
        <p className="mt-2 text-sm font-semibold leading-6 text-ink-700">Open repairs plus scheduled service estimates before invoice approval.</p>
        <dl className="mt-5 grid gap-3 text-sm">
          <div className="rounded-control bg-white p-3">
            <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Open repair jobs</dt>
            <dd className="mt-1 font-black text-ink-950">{formatCurrency(costs.openRepairCost)}</dd>
          </div>
          <div className="rounded-control bg-white p-3">
            <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Scheduled maintenance</dt>
            <dd className="mt-1 font-black text-ink-950">{formatCurrency(costs.scheduledMaintenanceCost)}</dd>
          </div>
        </dl>
      </div>
      <div className="space-y-4">
        {costs.byWorkshop.map((row) => (
          <article key={row.workshopName} className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-black text-ink-950">{row.workshopName}</h3>
                <p className="mt-1 text-sm font-semibold text-ink-600">Repairs {formatCurrency(row.repairCost)} · Schedule {formatCurrency(row.scheduledCost)}</p>
              </div>
              <p className="font-display text-2xl font-black text-service-workshop">{formatCurrency(row.total)}</p>
            </div>
            <div className="mt-4">
              <ProgressBar value={(row.total / maxCost) * 100} tone="warning" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function PerformancePanel({ state }: { state: LetzRydDemoState }) {
  const performanceRows = rankWorkshopPerformance(state.workshopPerformance);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {performanceRows.map((workshop, index) => (
        <article key={workshop.workshopName} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <StatusBadge tone={index === 0 ? "success" : "info"}>{index === 0 ? "Top workshop" : `Rank ${index + 1}`}</StatusBadge>
              <h3 className="mt-3 font-display text-2xl font-black text-ink-950">{workshop.workshopName}</h3>
              <p className="mt-1 text-sm font-semibold text-ink-600">Composite score from delivery, repeat repair, and average repair hours.</p>
            </div>
            <p className="font-display text-4xl font-black text-service-workshop">{workshop.score}</p>
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-control bg-ink-50 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Avg repair hours</dt>
              <dd className="mt-1 font-black text-ink-950">{workshop.averageRepairHours} hr</dd>
            </div>
            <div className="rounded-control bg-ink-50 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Avg cost</dt>
              <dd className="mt-1 font-black text-ink-950">{formatCurrency(workshop.averageCost)}</dd>
            </div>
            <div className="rounded-control bg-ink-50 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Repeat repairs</dt>
              <dd className="mt-1 font-black text-ink-950">{formatPercent(workshop.repeatRepairRate)}</dd>
            </div>
            <div className="rounded-control bg-ink-50 p-3">
              <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">On-time delivery</dt>
              <dd className="mt-1 font-black text-ink-950">{formatPercent(workshop.onTimeDeliveryRate)}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}

function ActiveTabPanel({ activeTab, state }: { activeTab: WorkshopTab; state: LetzRydDemoState }) {
  if (activeTab === "schedule") return <SchedulePanel state={state} />;
  if (activeTab === "repairs") return <RepairsPanel state={state} />;
  if (activeTab === "campaigns") return <CampaignsPanel />;
  if (activeTab === "calendar") return <CalendarPanel state={state} />;
  if (activeTab === "costs") return <CostsPanel state={state} />;
  return <PerformancePanel state={state} />;
}

export function OwnerWorkshopClient({ initialState }: OwnerWorkshopClientProps) {
  const [activeTab, setActiveTab] = useState<WorkshopTab>("schedule");
  const metrics = useMemo(() => summarizeWorkshopMetrics(initialState.repairJobs, initialState.maintenanceEvents), [initialState.maintenanceEvents, initialState.repairJobs]);
  const costs = useMemo(() => summarizeWorkshopCosts(initialState.repairJobs, initialState.maintenanceEvents), [initialState.maintenanceEvents, initialState.repairJobs]);
  const topWorkshop = useMemo(() => rankWorkshopPerformance(initialState.workshopPerformance)[0], [initialState.workshopPerformance]);
  const latestRepairReport = initialState.repairReports[0];

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Open repair jobs" value={formatNumber(metrics.openJobs)} tone={metrics.openJobs ? "warning" : "success"} icon={Wrench} trend="Repair desk" helper="Assigned and in-workshop jobs that still need owner follow-up." />
        <StatCard label="Overdue service" value={formatNumber(metrics.overdueEvents)} tone={metrics.overdueEvents ? "danger" : "success"} icon={AlertTriangle} trend={`${metrics.upcomingEvents} upcoming`} />
        <StatCard label="Cost exposure" value={formatCurrency(costs.totalExposure)} tone="warning" icon={IndianRupee} trend="Open + scheduled" helper="Repair estimates and maintenance appointments before final invoices." />
        <StatCard label="Top workshop" value={topWorkshop?.score ? `${topWorkshop.score}` : "—"} tone="info" icon={Gauge} trend={topWorkshop?.workshopName ?? "No score"} />
      </ResponsiveGrid>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <PageSection
          title="Workshop command center"
          description="Compact owner tabs combine maintenance schedules, active repairs, service campaigns, calendar, costs, and workshop performance without route sprawl."
          requirements={["REQ-workshop-001", "REQ-owner-operations-001"]}
        >
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6" role="tablist" aria-label="Workshop views">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-card border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${isActive ? "border-service-workshop/40 bg-service-workshop/10 shadow-card" : "border-ink-100 bg-white"}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="workshop-tab-panel"
                >
                  <span className="flex items-center gap-2 font-bold text-ink-950">
                    <Icon className="size-4 text-service-workshop" aria-hidden="true" />
                    {tab.label}
                  </span>
                  <span className="mt-2 block text-xs font-semibold leading-5 text-ink-500">{tab.summary}</span>
                </button>
              );
            })}
          </div>
          <div id="workshop-tab-panel" className="mt-5" role="tabpanel">
            <ActiveTabPanel activeTab={activeTab} state={initialState} />
          </div>
        </PageSection>

        <div className="grid gap-6">
          <PageSection
            title="Driver repair intake"
            description="Driver-reported defects appear beside workshop jobs so owner triage can convert reports into repair work."
            requirements={["REQ-workshop-001", "REQ-driver-workspace-001"]}
          >
            {latestRepairReport ? (
              <article className="rounded-card border border-service-workshop/20 bg-service-workshop/5 p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-2xl bg-white text-service-workshop ring-1 ring-service-workshop/20">
                    <FileWarning className="size-5" aria-hidden="true" />
                  </span>
                  <StatusBadge tone="warning">{titleCase(latestRepairReport.status)}</StatusBadge>
                </div>
                <h3 className="mt-4 font-display text-xl font-black text-ink-950">{shortVehicleLabel(new Map(initialState.vehicles.map((vehicle) => [vehicle.id, vehicle])), latestRepairReport.vehicleId)}</h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-ink-700">{latestRepairReport.description}</p>
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Reported {formatDateTime(latestRepairReport.createdAt)}</p>
                <p className="mt-2 text-sm font-semibold text-ink-600">Photos: {latestRepairReport.photoNames.length ? latestRepairReport.photoNames.join(", ") : "No photo attached"}</p>
              </article>
            ) : (
              <div className="rounded-card border border-dashed border-ink-200 bg-ink-50 p-5 text-sm font-semibold text-ink-600">No open driver repair intake reports.</div>
            )}
          </PageSection>

          <PageSection
            title="Workshop alerts"
            description="Operational warnings connected to repair frequency and statutory renewals remain visible while planning maintenance work."
            requirements={["REQ-alerts-001", "REQ-workshop-001"]}
          >
            <div className="space-y-3">
              {initialState.operationalAlerts
                .filter((alert) => ["repair-frequency", "insurance"].includes(alert.type))
                .map((alert) => (
                  <Link key={alert.id} href="/owner/alerts" className="flex items-start gap-3 rounded-control border border-ink-100 bg-ink-50 p-3 text-sm font-semibold text-ink-700 transition hover:border-service-alerts/30 hover:bg-service-alerts/5">
                    {alert.severity === "critical" ? <AlertTriangle className="mt-0.5 size-5 text-status-danger" aria-hidden="true" /> : <BellRing className="mt-0.5 size-5 text-service-alerts" aria-hidden="true" />}
                    <span>
                      <span className="block font-black text-ink-950">{alert.title}</span>
                      <span className="mt-1 block leading-6">{alert.description}</span>
                    </span>
                  </Link>
                ))}
            </div>
          </PageSection>
        </div>
      </div>

      <div className="rounded-card border border-service-workshop/20 bg-service-workshop/5 p-4 text-sm font-semibold leading-6 text-ink-700">
        <CheckCircle2 className="mb-3 size-5 text-service-workshop" aria-hidden="true" />
        Workshop workspace covers maintenance schedule, repairs, repair tracking, bulletins/campaigns, a calendar, cost breakdowns, and performance panels at <strong>/owner/workshop</strong>. Use the tabs to switch views without leaving the owner cockpit.
      </div>
    </div>
  );
}
