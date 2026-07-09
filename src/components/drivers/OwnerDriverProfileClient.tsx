"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Award, CalendarDays, CarFront, ClipboardList, IndianRupee, Phone, Route, ShieldAlert, Trophy, UserRound } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import { EmptyState, ResponsiveGrid, StatCard, StatusBadge } from "@/components/ui/primitives";
import { calculateDriverScore, rankDriversByScore } from "@/lib/data/calculations";
import { subscribeToDemoState } from "@/lib/data/repository";
import type { Driver, DriverHistoryEvent, LetzRydDemoState } from "@/lib/data/types";
import { formatCurrency, formatDate, formatDateTime, formatDuration, formatKilometers, formatNumber, titleCase } from "@/lib/format";
import { formatDriverStatus, getDriverBehaviorLabel } from "./OwnerDriversClient";

interface OwnerDriverProfileClientProps {
  driverId: string;
  initialState: LetzRydDemoState;
}

const eventTone: Record<DriverHistoryEvent["severity"], "info" | "warning" | "danger"> = {
  info: "info",
  warning: "warning",
  critical: "danger",
};

function scoreTone(score: number) {
  if (score >= 85) return "success" as const;
  if (score >= 70) return "brand" as const;
  if (score >= 55) return "warning" as const;
  return "danger" as const;
}

function behaviorFacts(driver: Driver) {
  return [
    { label: "Attendance", value: titleCase(driver.attendance), detail: "Current roster state" },
    { label: "Complaints", value: formatNumber(driver.complaints), detail: "Customer or dispatcher concerns" },
    { label: "Cancellations", value: formatNumber(driver.cancellations), detail: "Trip commitment misses" },
    { label: "Accidents", value: formatNumber(driver.accidents), detail: "Safety-impacting incidents" },
    { label: "Challans", value: formatNumber(driver.challans), detail: "Compliance penalties" },
    { label: "Idle hours", value: `${formatNumber(driver.idleHours)} hr`, detail: "Unproductive fleet time" },
  ];
}

export function OwnerDriverProfileClient({ driverId, initialState }: OwnerDriverProfileClientProps) {
  const [state, setState] = useState(initialState);

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  const driver = state.drivers.find((item) => item.id === driverId);
  const rankedDrivers = useMemo(() => rankDriversByScore(state.drivers), [state.drivers]);
  const rankedDriver = rankedDrivers.find((item) => item.id === driverId);
  const vehicle = driver?.assignedVehicleId ? state.vehicles.find((item) => item.id === driver.assignedVehicleId) : undefined;
  const score = driver ? calculateDriverScore(driver) : 0;
  const rank = rankedDriver?.rank ?? "—";
  const driverTrips = state.trips.filter((trip) => trip.driverId === driverId);
  const history = state.driverHistory.filter((event) => event.driverId === driverId);
  const expenses = state.driverExpenses.filter((expense) => expense.driverId === driverId);
  const repairReports = state.repairReports.filter((report) => report.driverId === driverId);

  if (!driver) {
    return (
      <EmptyState
        title="Driver profile not found"
        description="This driver may only exist in another browser session. Return to the driver list to choose an available profile."
        icon={UserRound}
        action={
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-glow" href="/owner/drivers">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to drivers
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-card border border-service-drivers/20 bg-white p-5 shadow-card lg:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-service-drivers/10 font-display text-xl font-black text-service-drivers ring-1 ring-service-drivers/20" aria-hidden="true">
              {driver.name
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={scoreTone(score)}>Score {score}/100</StatusBadge>
                <StatusBadge tone="info">Leaderboard rank #{rank}</StatusBadge>
                {driver.photoName ? <StatusBadge tone="neutral">Photo: {driver.photoName}</StatusBadge> : null}
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink-950">Driver profile · {driver.name}</h2>
              <p className="mt-2 text-sm font-semibold text-ink-600">{getDriverBehaviorLabel(driver)} · {formatDriverStatus(driver)}</p>
            </div>
          </div>
          <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 transition hover:border-brand-200 hover:text-brand-700" href="/owner/drivers">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to leaderboard
          </Link>
        </div>
      </div>

      <ResponsiveGrid columns={4}>
        <StatCard label="Behavior score" value={`${score}/100`} tone={scoreTone(score)} icon={Award} trend="Calculated" helper="Score blends revenue, trips, attendance, incidents, challans, and idle time." />
        <StatCard label="Trips completed" value={formatNumber(driver.tripsCompleted)} tone="info" icon={Route} trend={`${driverTrips.length} trip records`} />
        <StatCard label="Revenue generated" value={formatCurrency(driver.revenueGenerated)} tone="brand" icon={IndianRupee} trend="Owner-visible metric" />
        <StatCard label="Incident flags" value={formatNumber(driver.complaints + driver.cancellations + driver.accidents + driver.challans)} tone={score < 70 ? "warning" : "success"} icon={ShieldAlert} trend={`${driver.idleHours} idle hrs`} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <PageSection
          title="Profile details"
          description="Identity, assignment, contact, license, and onboarding details for the selected owner-managed driver."
          requirements={["REQ-drivers-001", "REQ-vehicles-001"]}
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Phone, label: "Contact number", value: driver.contactNumber },
              { icon: ClipboardList, label: "License number", value: driver.licenseNumber },
              { icon: CarFront, label: "Assigned vehicle", value: vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "Unassigned" },
              { icon: CalendarDays, label: "Joining date", value: formatDate(driver.joiningDate) },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
                    <Icon className="size-4 text-service-drivers" aria-hidden="true" />
                    {item.label}
                  </dt>
                  <dd className="mt-2 font-semibold text-ink-950">{item.value}</dd>
                </div>
              );
            })}
          </dl>
        </PageSection>

        <PageSection
          title="Behavior summary"
          description="Score-impacting factors are shown alongside the driver score so owners can coach or reward based on transparent inputs."
          requirements={["REQ-drivers-001", "ADR-002"]}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {behaviorFacts(driver).map((fact) => (
              <article key={fact.label} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{fact.label}</p>
                <p className="mt-2 font-display text-2xl font-black text-ink-950">{fact.value}</p>
                <p className="mt-1 text-xs leading-5 text-ink-600">{fact.detail}</p>
              </article>
            ))}
          </div>
        </PageSection>
      </div>

      <PageSection
        title="Trip and incident history"
        description="Completed routes, active trips, rewards, complaints, incidents, and field reports stay together for profile review."
        requirements={["REQ-drivers-001", "REQ-trips-001"]}
      >
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-ink-950">Trip activity</h3>
            {driverTrips.length ? driverTrips.map((trip) => (
              <article key={trip.id} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-ink-950">{trip.startLocation} → {trip.endLocation}</p>
                  <StatusBadge tone={trip.status === "completed" ? "success" : trip.status === "cancelled" ? "danger" : "info"}>{titleCase(trip.status)}</StatusBadge>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div><dt className="text-ink-500">Distance</dt><dd className="font-bold text-ink-900">{formatKilometers(trip.distanceKm)}</dd></div>
                  <div><dt className="text-ink-500">Dead km</dt><dd className="font-bold text-ink-900">{formatKilometers(trip.deadKilometers)}</dd></div>
                  <div><dt className="text-ink-500">Time</dt><dd className="font-bold text-ink-900">{formatDuration(trip.totalTimeMinutes)}</dd></div>
                  <div><dt className="text-ink-500">Revenue</dt><dd className="font-bold text-ink-900">{formatCurrency(trip.revenue)}</dd></div>
                </dl>
              </article>
            )) : <EmptyState title="No trips recorded" description="Trip records for this driver will appear here once route stories add more activity." icon={Route} />}
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-ink-950">Incidents, rewards, and field signals</h3>
            {history.map((event) => (
              <article key={event.id} className="rounded-control border border-ink-100 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={eventTone[event.severity]}>{titleCase(event.type)}</StatusBadge>
                  <span className="text-xs font-bold text-ink-500">{formatDate(event.date)}</span>
                </div>
                <h4 className="mt-3 font-bold text-ink-950">{event.title}</h4>
                <p className="mt-2 text-sm leading-6 text-ink-600">{event.description}</p>
              </article>
            ))}
            {repairReports.map((report) => (
              <article key={report.id} className="rounded-control border border-service-workshop/20 bg-service-workshop/5 p-4">
                <StatusBadge tone="warning">Repair report · {titleCase(report.status)}</StatusBadge>
                <h4 className="mt-3 font-bold text-ink-950">{report.description}</h4>
                <p className="mt-2 text-sm text-ink-600">{report.photoNames.length} photo indicator(s) · {formatDateTime(report.createdAt)}</p>
              </article>
            ))}
            {expenses.map((expense) => (
              <article key={expense.id} className="rounded-control border border-service-finance/20 bg-service-finance/5 p-4">
                <StatusBadge tone={expense.reimbursed ? "success" : expense.approvalStatus === "rejected" ? "danger" : "warning"}>{titleCase(expense.approvalStatus)} expense</StatusBadge>
                <h4 className="mt-3 font-bold text-ink-950">{formatCurrency(expense.amount)} · {titleCase(expense.category)}</h4>
                <p className="mt-2 text-sm text-ink-600">{expense.receiptName ? `Receipt: ${expense.receiptName}` : "No receipt indicator"} · {formatDateTime(expense.createdAt)}</p>
              </article>
            ))}
            {!history.length && !repairReports.length && !expenses.length ? (
              <EmptyState title="No behavior history yet" description="Incidents, rewards, expense signals, and repair reports for this driver will appear here." icon={Trophy} />
            ) : null}
          </div>
        </div>
      </PageSection>
    </div>
  );
}
