import {
  AlertTriangle,
  BellRing,
  ClipboardList,
  Eye,
  FileHeart,
  Gauge,
  IndianRupee,
  LockKeyhole,
  PieChart,
  ReceiptText,
  ShieldCheck,
  TrendingUp,
  UserCog,
} from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import { ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import {
  buildAccessControlMatrix,
  buildOwnerExpenseBreakdown,
  rankCityFinancials,
  summarizeInsuranceRecords,
  summarizeOperationalAlerts,
  summarizeOwnerProfitability,
} from "@/lib/data/calculations";
import type { AlertSeverity, LetzRydDemoState, OperationalAlert, ServiceArea } from "@/lib/data/types";
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatPercent, titleCase } from "@/lib/format";

type StatusTone = "brand" | "success" | "warning" | "danger" | "neutral" | "info";

const severityTone: Record<AlertSeverity, StatusTone> = {
  critical: "danger",
  warning: "warning",
  info: "info",
};

const serviceLabels: Record<ServiceArea, string> = {
  drivers: "Drivers",
  vehicles: "Vehicles",
  trips: "Trips",
  fleet: "Fleet",
  workshop: "Workshop",
  finance: "Finance",
  alerts: "Alerts",
  access: "Access",
  insurance: "Insurance",
  assistant: "Assistant",
};

const alertTypeLabels: Record<OperationalAlert["type"], string> = {
  "idle-vehicle": "Idle vehicle",
  unassigned: "Unassigned asset",
  "repair-frequency": "Repair frequency",
  payment: "Payment",
  access: "Access",
  insurance: "Insurance",
};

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

function vehicleLabel(state: LetzRydDemoState, vehicleId?: string) {
  const vehicle = vehicleId ? state.vehicles.find((item) => item.id === vehicleId) : undefined;
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "No linked vehicle";
}

export function OwnerProfitabilityDashboard({ initialState }: { initialState: LetzRydDemoState }) {
  const profitability = summarizeOwnerProfitability(
    initialState.trips,
    initialState.driverExpenses,
    initialState.repairJobs,
    initialState.maintenanceEvents,
    initialState.cityFinancials,
  );
  const expenseBreakdown = buildOwnerExpenseBreakdown(initialState.driverExpenses, initialState.repairJobs, initialState.maintenanceEvents);
  const cityRows = rankCityFinancials(initialState.cityFinancials);
  const maxCityProfit = Math.max(...cityRows.map((row) => row.profit), 1);
  const maxExpense = Math.max(...expenseBreakdown.map((row) => row.amount), 1);

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Revenue" value={formatCurrency(profitability.revenue)} tone="brand" icon={IndianRupee} trend="Owner-visible" helper="Higher of trip records or city finance rollup to keep the owner board commercially realistic." />
        <StatCard label="Operating profit" value={formatCurrency(profitability.profit)} tone="success" icon={TrendingUp} trend={`${profitability.margin}% margin`} />
        <StatCard label="Expenses" value={formatCurrency(profitability.expenses)} tone="warning" icon={ReceiptText} trend="Driver + workshop" helper="Approved field expenses, open repairs, statutory renewals, and city baselines are consolidated." />
        <StatCard label="Route utilization" value={`${profitability.utilization}%`} tone="info" icon={Gauge} trend="Dead-km adjusted" />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <PageSection
          title="Revenue and expense command"
          description="Chart cards summarize margins, average trip revenue, driver expenses, workshop exposure, and scheduled statutory costs for the owner cockpit."
          requirements={["REQ-owner-operations-001", "ADR-003"]}
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {[
              { label: "Average completed trip", value: profitability.averageTripRevenue, tone: "brand" as StatusTone },
              { label: "Approved driver expenses", value: profitability.approvedDriverExpenses, tone: "warning" as StatusTone },
              { label: "Open repair exposure", value: profitability.repairExposure, tone: "danger" as StatusTone },
              { label: "Scheduled maintenance", value: profitability.scheduledMaintenance, tone: "info" as StatusTone },
            ].map((metric) => (
              <article key={metric.label} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{metric.label}</p>
                    <p className="mt-3 font-display text-3xl font-black text-ink-950">{formatCurrency(metric.value)}</p>
                  </div>
                  <StatusBadge tone={metric.tone}>{metric.label.includes("repair") ? "Watch" : "Live"}</StatusBadge>
                </div>
                <div className="mt-5">
                  <ProgressBar value={(metric.value / Math.max(profitability.revenue, 1)) * 100} tone={metric.tone} />
                </div>
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Expense breakdown"
          description="Ranked table of the cost pools that currently affect owner margin."
          requirements={["REQ-owner-operations-001"]}
        >
          <div className="space-y-4">
            {expenseBreakdown.map((row) => (
              <article key={row.label} className="rounded-card border border-ink-100 bg-ink-50/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={row.source === "driver" ? "brand" : row.source === "statutory" ? "info" : "warning"}>Rank {row.rank}</StatusBadge>
                      <StatusBadge tone="neutral">{row.count} record(s)</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-black text-ink-950">{row.label}</h3>
                    <p className="mt-1 text-sm font-semibold text-ink-600">{row.share}% of tracked expense exposure</p>
                  </div>
                  <p className="font-display text-xl font-black text-service-finance">{formatCurrency(row.amount)}</p>
                </div>
                <div className="mt-4">
                  <ProgressBar value={(row.amount / maxExpense) * 100} tone={row.source === "driver" ? "brand" : row.source === "statutory" ? "info" : "warning"} />
                </div>
              </article>
            ))}
          </div>
        </PageSection>
      </div>

      <PageSection
        title="City leaderboard"
        description="Cities are ranked by profit after local expense baselines, with utilization shown beside the financial outcome."
        requirements={["REQ-owner-operations-001", "REQ-experience-001"]}
      >
        <div className="overflow-hidden rounded-card border border-ink-100 bg-white shadow-sm">
          <div className="grid grid-cols-[0.45fr_1fr_1fr_1fr_1fr] gap-3 border-b border-ink-100 bg-ink-50 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
            <span>Rank</span>
            <span>City</span>
            <span>Revenue</span>
            <span>Profit</span>
            <span>Utilization</span>
          </div>
          {cityRows.map((city) => (
            <article key={city.city} className="grid grid-cols-[0.45fr_1fr_1fr_1fr_1fr] gap-3 border-b border-ink-100 px-4 py-4 last:border-b-0">
              <StatusBadge tone={city.rank === 1 ? "success" : "neutral"}>#{city.rank}</StatusBadge>
              <div>
                <h3 className="font-display text-lg font-black text-ink-950">{city.city}</h3>
                <ProgressBar value={(city.profit / maxCityProfit) * 100} tone={city.rank === 1 ? "success" : "brand"} />
              </div>
              <p className="font-bold text-ink-800">{formatCurrency(city.revenue)}</p>
              <p className="font-bold text-service-finance">{formatCurrency(city.profit)}</p>
              <p className="font-bold text-ink-800">{formatPercent(city.utilization)}</p>
            </article>
          ))}
        </div>
      </PageSection>
    </div>
  );
}

export function OwnerAlertsDashboard({ initialState }: { initialState: LetzRydDemoState }) {
  const summary = summarizeOperationalAlerts(initialState.operationalAlerts);
  const sortedAlerts = [...initialState.operationalAlerts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Open alerts" value={formatNumber(summary.total)} tone="brand" icon={BellRing} trend="Operations" />
        <StatCard label="Critical" value={formatNumber(summary.critical)} tone={summary.critical ? "danger" : "success"} icon={AlertTriangle} trend="Owner review" />
        <StatCard label="Warnings" value={formatNumber(summary.warning)} tone="warning" icon={ClipboardList} trend="Dispatch queue" />
        <StatCard label="Latest" value={summary.latest ? formatDateTime(summary.latest.createdAt) : "—"} tone="info" icon={Eye} trend={summary.latest ? titleCase(summary.latest.type) : "No alert"} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.7fr]">
        <PageSection
          title="Alert queue"
          description="Operational warnings, access events, insurance renewals, payment risks, and repair-frequency incidents are triaged in one owner alert surface."
          requirements={["REQ-owner-operations-001", "REQ-access-001"]}
        >
          <div className="space-y-4">
            {sortedAlerts.map((alert) => (
              <article key={alert.id} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={severityTone[alert.severity]}>{titleCase(alert.severity)}</StatusBadge>
                      <StatusBadge tone="neutral">{alertTypeLabels[alert.type]}</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-black text-ink-950">{alert.title}</h3>
                    <p className="mt-2 text-sm font-semibold leading-6 text-ink-700">{alert.description}</p>
                  </div>
                  <p className="text-sm font-bold text-ink-500">{formatDateTime(alert.createdAt)}</p>
                </div>
                <div className="mt-4 rounded-control bg-ink-50 p-3 text-sm font-semibold text-ink-700">
                  Related: {vehicleLabel(initialState, alert.relatedEntityId)}
                </div>
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Severity and type mix"
          description="Severity and alert-type charts show where owner attention is needed most."
          requirements={["REQ-owner-operations-001", "ADR-003"]}
        >
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Critical", value: summary.critical, tone: "danger" as StatusTone },
                { label: "Warning", value: summary.warning, tone: "warning" as StatusTone },
                { label: "Info", value: summary.info, tone: "info" as StatusTone },
              ].map((item) => (
                <div key={item.label} className="rounded-control bg-ink-50 p-3 text-center">
                  <p className="font-display text-2xl font-black text-ink-950">{item.value}</p>
                  <StatusBadge tone={item.tone} className="mt-2">{item.label}</StatusBadge>
                </div>
              ))}
            </div>
            {summary.byType.map((row) => (
              <div key={row.type}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm font-bold text-ink-700">
                  <span>{alertTypeLabels[row.type]}</span>
                  <span>{row.count}</span>
                </div>
                <ProgressBar value={(row.count / Math.max(summary.total, 1)) * 100} tone={row.type === "access" ? "info" : row.type === "insurance" ? "warning" : "danger"} />
              </div>
            ))}
            <div className="rounded-card border border-service-alerts/20 bg-service-alerts/5 p-4 text-sm font-semibold leading-6 text-ink-700">
              Fleet-wide risk stays in the owner alert center so drivers can stay focused on assigned work.
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}

export function OwnerAccessControlDashboard({ initialState }: { initialState: LetzRydDemoState }) {
  const matrix = buildAccessControlMatrix(initialState.accessRoles, initialState.auditLogs);
  const totalPermissions = matrix.reduce((total, role) => total + role.permissionCount, 0);
  const latestAudit = [...initialState.auditLogs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Roles" value={formatNumber(matrix.length)} tone="brand" icon={UserCog} trend="Role matrix" />
        <StatCard label="Permissions" value={formatNumber(totalPermissions)} tone="info" icon={ShieldCheck} trend="Role matrix" />
        <StatCard label="Access admins" value={formatNumber(matrix.filter((role) => role.canManageAccess).length)} tone="success" icon={LockKeyhole} trend="Owner only" />
        <StatCard label="Audit entries" value={formatNumber(initialState.auditLogs.length)} tone="warning" icon={ClipboardList} trend={latestAudit ? serviceLabels[latestAudit.serviceArea] : "No logs"} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <PageSection
          title="Access matrix"
          description="Role permissions show which owner, dispatcher, accountant, and driver workspaces can view or manage each fleet area."
          requirements={["REQ-access-001", "ADR-004"]}
        >
          <div className="space-y-4">
            {matrix.map((role) => (
              <article key={role.id} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={role.canManageAccess ? "success" : role.role === "driver" ? "neutral" : "brand"}>{titleCase(role.role)}</StatusBadge>
                      <StatusBadge tone="neutral">{role.permissionCount} permission(s)</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-black text-ink-950">{role.canManageAccess ? "Owner administration" : `${titleCase(role.role)} workspace`}</h3>
                  </div>
                  <StatusBadge tone={role.canManageAccess ? "danger" : "info"}>{role.canManageAccess ? "Can manage access" : "Scoped"}</StatusBadge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {role.permissions.map((permission) => (
                    <span key={permission} className="rounded-full bg-ink-50 px-3 py-1 text-xs font-bold text-ink-700 ring-1 ring-ink-100">
                      {permission}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-sm font-semibold text-ink-600">
                  Last activity: {role.lastActivity ? `${role.lastActivity.action} · ${formatDateTime(role.lastActivity.createdAt)}` : "No activity yet"}
                </p>
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Activity trail"
          description="Recent operational activity gives owners a compact history for access review."
          requirements={["REQ-owner-operations-001", "REQ-access-001"]}
        >
          <div className="space-y-4">
            {initialState.auditLogs.map((log) => (
              <article key={log.id} className="rounded-card border border-service-access/20 bg-service-access/5 p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-service-access ring-1 ring-service-access/20">
                    <Eye className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <StatusBadge tone="info">{serviceLabels[log.serviceArea]}</StatusBadge>
                    <h3 className="mt-3 font-display text-lg font-black text-ink-950">{log.actor}</h3>
                    <p className="mt-1 text-sm font-semibold leading-6 text-ink-700">{log.action}</p>
                    <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{formatDateTime(log.createdAt)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </PageSection>
      </div>
    </div>
  );
}

export function OwnerInsuranceDashboard({ initialState }: { initialState: LetzRydDemoState }) {
  const insurance = summarizeInsuranceRecords(initialState.insuranceRecords, initialState.vehicles, initialState.maintenanceEvents);
  const statusTone: Record<(typeof insurance.rows)[number]["status"], StatusTone> = {
    expired: "danger",
    expiring: "warning",
    covered: "success",
  };

  return (
    <div className="space-y-6">
      <ResponsiveGrid columns={4}>
        <StatCard label="Policies" value={formatNumber(insurance.totalPolicies)} tone="brand" icon={FileHeart} trend="Commercial cover" />
        <StatCard label="Coverage" value={`${insurance.coveragePercent}%`} tone="info" icon={PieChart} trend="Fleet vehicles" />
        <StatCard label="Expiring soon" value={formatNumber(insurance.expiringSoon)} tone={insurance.expiringSoon ? "warning" : "success"} icon={AlertTriangle} trend="15-day window" />
        <StatCard label="Filed claims" value={formatNumber(insurance.filedClaims)} tone={insurance.filedClaims ? "danger" : "success"} icon={ClipboardList} trend="Claim desk" />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.72fr]">
        <PageSection
          title="Insurance policy board"
          description="Commercial policy numbers, expiry windows, claim status, and renewal appointments are ranked for owner follow-up."
          requirements={["REQ-owner-operations-001", "REQ-insurance-001"]}
        >
          <div className="space-y-4">
            {insurance.rows.map((record) => (
              <article key={record.id} className="rounded-card border border-ink-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={statusTone[record.status]}>{record.status === "expiring" ? `${record.daysUntilExpiry} days left` : titleCase(record.status)}</StatusBadge>
                      <StatusBadge tone={record.claimStatus && record.claimStatus !== "none" ? "warning" : "success"}>Claim {record.claimStatus ?? "none"}</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-black text-ink-950">{record.provider}</h3>
                    <p className="mt-1 text-sm font-semibold text-ink-600">{record.policyNumber} · {record.vehicle ? `${record.vehicle.registrationNumber} · ${record.vehicle.model}` : "Vehicle missing"}</p>
                  </div>
                  <p className="font-display text-xl font-black text-service-insurance">{formatDate(record.expiresAt)}</p>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-control bg-ink-50 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Renewal event</p>
                    <p className="mt-1 font-bold text-ink-950">{record.renewalEvent ? `${record.renewalEvent.workshopName} · ${formatDate(record.renewalEvent.dueDate)}` : "No appointment"}</p>
                  </div>
                  <div className="rounded-control bg-ink-50 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Vehicle city</p>
                    <p className="mt-1 font-bold text-ink-950">{record.vehicle?.city ?? "Unknown"}</p>
                  </div>
                  <div className="rounded-control bg-service-insurance/5 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Owner action</p>
                    <p className="mt-1 font-bold text-ink-950">{record.status === "expiring" ? "Approve renewal" : record.claimStatus && record.claimStatus !== "none" ? "Track claim" : "Monitor"}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Renewal and accident risk"
          description="Insurance alerts and maintenance renewal events are tied back to vehicles so the owner can plan coverage before assignment."
          requirements={["REQ-owner-operations-001", "REQ-alerts-001"]}
        >
          <div className="space-y-4">
            {initialState.operationalAlerts
              .filter((alert) => alert.type === "insurance")
              .map((alert) => (
                <article key={alert.id} className="rounded-card border border-service-insurance/20 bg-service-insurance/5 p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-service-insurance ring-1 ring-service-insurance/20">
                      <FileHeart className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <StatusBadge tone={severityTone[alert.severity]}>{titleCase(alert.severity)}</StatusBadge>
                      <h3 className="mt-3 font-display text-lg font-black text-ink-950">{alert.title}</h3>
                      <p className="mt-1 text-sm font-semibold leading-6 text-ink-700">{alert.description}</p>
                      <p className="mt-3 text-sm font-bold text-ink-600">{vehicleLabel(initialState, alert.relatedEntityId)}</p>
                    </div>
                  </div>
                </article>
              ))}
            {initialState.maintenanceEvents
              .filter((event) => event.type === "insurance")
              .map((event) => (
                <article key={event.id} className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <StatusBadge tone={event.status === "overdue" ? "danger" : "warning"}>{titleCase(event.status)}</StatusBadge>
                      <h3 className="mt-3 font-display text-lg font-black text-ink-950">Policy desk renewal</h3>
                      <p className="mt-1 text-sm font-semibold text-ink-600">{vehicleLabel(initialState, event.vehicleId)}</p>
                    </div>
                    <p className="font-display text-xl font-black text-service-insurance">{formatCurrency(event.costEstimate)}</p>
                  </div>
                </article>
              ))}
            <div className="rounded-card border border-service-insurance/20 bg-service-insurance/5 p-4 text-sm font-semibold leading-6 text-ink-700">
              Insurance records intentionally remain owner-only and do not appear in the driver workspace navigation.
            </div>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
