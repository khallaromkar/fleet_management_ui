"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Award, CalendarDays, Camera, ClipboardCheck, Medal, Plus, ShieldAlert, Sparkles, Trophy, UserRound } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import {
  ActionButton,
  ConfirmationBanner,
  EmptyState,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  SelectInput,
  StatCard,
  StatusBadge,
  TextInput,
} from "@/components/ui/primitives";
import { calculateDriverScore, rankDriversByScore } from "@/lib/data/calculations";
import { createDriver, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { Driver, LetzRydDemoState, Vehicle } from "@/lib/data/types";
import { formatCurrency, formatDate, formatNumber, titleCase } from "@/lib/format";

interface OwnerDriversClientProps {
  initialState: LetzRydDemoState;
}

const scoreTone = (score: number) => {
  if (score >= 85) return "success" as const;
  if (score >= 70) return "brand" as const;
  if (score >= 55) return "warning" as const;
  return "danger" as const;
};

function vehicleLabel(vehicle?: Vehicle) {
  return vehicle ? `${vehicle.registrationNumber} · ${vehicle.model}` : "No vehicle assigned";
}

function DriverAvatar({ driver, score }: { driver: Driver; score: number }) {
  return (
    <span className="relative grid size-13 shrink-0 place-items-center rounded-2xl bg-service-drivers/10 font-display text-lg font-black text-service-drivers ring-1 ring-service-drivers/20" aria-hidden="true">
      {driver.name
        .split(" ")
        .slice(0, 2)
        .map((part) => part[0])
        .join("")}
      <span className="absolute -bottom-1 -right-1 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-ink-700 shadow-sm ring-1 ring-ink-100">{score}</span>
    </span>
  );
}

function DriverScoreCard({ driver, vehicle }: { driver: Driver & { score: number; rank: number }; vehicle?: Vehicle }) {
  return (
    <Link href={`/owner/drivers/${driver.id}`} className="group block rounded-card border border-ink-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-service-drivers/25 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
      <div className="flex items-start gap-4">
        <DriverAvatar driver={driver} score={driver.score} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={scoreTone(driver.score)}>Rank #{driver.rank}</StatusBadge>
            {driver.photoName ? <StatusBadge tone="info">Photo on file</StatusBadge> : null}
          </div>
          <h3 className="mt-3 font-display text-xl font-extrabold text-ink-950 group-hover:text-service-drivers">{driver.name}</h3>
          <p className="mt-1 text-sm font-semibold text-ink-600">{vehicleLabel(vehicle)}</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Trips</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{formatNumber(driver.tripsCompleted)}</dd>
        </div>
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Revenue</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{formatCurrency(driver.revenueGenerated)}</dd>
        </div>
        <div className="rounded-control bg-ink-50 p-3">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">Flags</dt>
          <dd className="mt-1 font-display text-lg font-black text-ink-950">{driver.complaints + driver.cancellations + driver.accidents + driver.challans}</dd>
        </div>
      </dl>
    </Link>
  );
}

export function OwnerDriversClient({ initialState }: OwnerDriversClientProps) {
  const [state, setState] = useState(initialState);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recoveryReason] = useState(() => getRepositoryRecoveryReason());

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  const rankedDrivers = useMemo(() => rankDriversByScore(state.drivers), [state.drivers]);
  const vehiclesById = useMemo(() => new Map(state.vehicles.map((vehicle) => [vehicle.id, vehicle])), [state.vehicles]);
  const availableVehicles = useMemo(
    () => state.vehicles.filter((vehicle) => !vehicle.assignedDriverId || vehicle.status === "free" || vehicle.status === "idle"),
    [state.vehicles],
  );
  const averageScore = Math.round(rankedDrivers.reduce((total, driver) => total + driver.score, 0) / Math.max(rankedDrivers.length, 1));
  const topDriver = rankedDrivers[0];
  const riskDrivers = rankedDrivers.filter((driver) => driver.score < 70).length;
  const totalRevenue = rankedDrivers.reduce((total, driver) => total + driver.revenueGenerated, 0);

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const name = String(formData.get("name") ?? "").trim();
    const contactNumber = String(formData.get("contactNumber") ?? "").trim();
    const licenseNumber = String(formData.get("licenseNumber") ?? "").trim();
    const assignedVehicleId = String(formData.get("assignedVehicleId") ?? "").trim() || undefined;
    const joiningDate = String(formData.get("joiningDate") ?? "").trim();
    const photoName = String(formData.get("photoName") ?? "").trim() || undefined;

    try {
      if (!name || !contactNumber || !licenseNumber || !joiningDate) {
        setConfirmation("Add the required driver name, contact number, license number, and joining date before saving.");
        return;
      }

      const created = await createDriver({ name, contactNumber, licenseNumber, assignedVehicleId, joiningDate, photoName });
      setConfirmation(`Driver onboarding accepted for ${created.name}. The profile is now in the leaderboard and persisted in this browser.`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message="Driver record saved" detail={confirmation} tone={confirmation.startsWith("Add the") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Active drivers" value={formatNumber(state.drivers.length)} tone="info" icon={UserRound} trend="Owner managed" helper="Driver list combines active and newly added profiles." />
        <StatCard label="Average score" value={`${averageScore}/100`} tone={scoreTone(averageScore)} icon={Award} trend="Calculated" helper="Score uses trips, revenue, attendance, idle time, and incidents." />
        <StatCard label="Top performer" value={topDriver?.name ?? "—"} tone="success" icon={Trophy} trend={topDriver ? `Rank #${topDriver.rank}` : "No records"} />
        <StatCard label="Revenue generated" value={formatCurrency(totalRevenue)} tone="brand" icon={Sparkles} trend={`${riskDrivers} below 70`} />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <PageSection
          title="Driver onboarding"
          description="Add a persistent driver profile with contact, license, assigned vehicle, joining date, and photo indicator. The new record appears in the list immediately and stays after refresh."
          requirements={["REQ-drivers-001", "NFR-DATA-1", "NFR-UX-1"]}
        >
          <form action={handleSubmit} className="grid gap-4 sm:grid-cols-2" aria-label="Driver onboarding form">
            <FormField label="Driver name" htmlFor="driver-name" required>
              <TextInput id="driver-name" name="name" placeholder="Sonal Deshmukh" autoComplete="name" />
            </FormField>
            <FormField label="Contact number" htmlFor="driver-contact" required>
              <TextInput id="driver-contact" name="contactNumber" placeholder="+91 98765 43210" autoComplete="tel" />
            </FormField>
            <FormField label="License number" htmlFor="driver-license" required>
              <TextInput id="driver-license" name="licenseNumber" placeholder="MH1220240012345" />
            </FormField>
            <FormField label="Joining date" htmlFor="driver-joining" required>
              <TextInput id="driver-joining" name="joiningDate" type="date" defaultValue="2026-07-08" />
            </FormField>
            <FormField label="Assigned vehicle" htmlFor="driver-vehicle" hint="Free and idle vehicles are highlighted for onboarding.">
              <SelectInput id="driver-vehicle" name="assignedVehicleId" defaultValue="">
                <option value="">Unassigned onboarding queue</option>
                {availableVehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>{vehicleLabel(vehicle)}</option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Photo indicator" htmlFor="driver-photo" hint="Store the filename or note shown on the driver profile.">
              <TextInput id="driver-photo" name="photoName" placeholder="driver-photo.jpg" />
            </FormField>
            <div className="flex items-center gap-3 rounded-control border border-service-drivers/20 bg-service-drivers/5 p-4 text-sm font-semibold text-ink-700 sm:col-span-2">
              <Camera className="size-5 text-service-drivers" aria-hidden="true" />
              Photo filenames are stored as review notes so workshop teams can identify the right image evidence during follow-up.
            </div>
            <div className="sm:col-span-2">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Plus className="size-4" aria-hidden="true" />
                {isSubmitting ? "Saving driver" : "Add persistent driver"}
              </ActionButton>
            </div>
          </form>
        </PageSection>

        <PageSection
          title="Driver leaderboard"
          description="Drivers are ranked from highest score to lowest score. Open a profile to review behavior summary plus trip and incident history."
          requirements={["REQ-drivers-001", "REQ-trips-001", "REQ-access-001"]}
        >
          <div className="space-y-3">
            {rankedDrivers.slice(0, 5).map((driver) => (
              <Link key={driver.id} href={`/owner/drivers/${driver.id}`} className="grid gap-3 rounded-control border border-ink-100 bg-ink-50/70 p-4 transition hover:border-service-drivers/25 hover:bg-service-drivers/5 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                <span className="grid size-11 place-items-center rounded-2xl bg-white font-display text-sm font-black text-service-drivers shadow-sm ring-1 ring-service-drivers/15">#{driver.rank}</span>
                <span>
                  <span className="block font-display text-lg font-extrabold text-ink-950">{driver.name}</span>
                  <span className="mt-1 block text-sm font-medium text-ink-600">{vehicleLabel(vehiclesById.get(driver.assignedVehicleId ?? ""))}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <StatusBadge tone={scoreTone(driver.score)}>{driver.score}/100 score</StatusBadge>
                  <StatusBadge tone="neutral">{formatNumber(driver.tripsCompleted)} trips</StatusBadge>
                </span>
              </Link>
            ))}
          </div>
        </PageSection>
      </div>

      <PageSection
        title="Driver list"
        description="Every owner-managed driver profile shows contact, license, assignment, joining date, photo indicator, score, and activity snapshot."
        requirements={["REQ-drivers-001", "REQ-vehicles-001"]}
      >
        {rankedDrivers.length ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {rankedDrivers.map((driver) => (
              <DriverScoreCard key={driver.id} driver={driver} vehicle={vehiclesById.get(driver.assignedVehicleId ?? "")} />
            ))}
          </div>
        ) : (
          <EmptyState title="No drivers yet" description="Add a driver profile to populate onboarding, leaderboard, and scoring views." icon={UserRound} />
        )}
      </PageSection>

      <PageSection
        title="Scoring model"
          description="The scoring model remains transparent: completed work improves the score, while absence, risk events, and idle time reduce it."
        requirements={["ADR-002", "Data Architecture Driver entities"]}
      >
        <div className="grid gap-3 md:grid-cols-4">
          {[
            { icon: ClipboardCheck, title: "Positive work", text: "Completed trips and generated revenue lift the 0-to-100 score." },
            { icon: CalendarDays, title: "Attendance", text: "Present drivers gain a stronger attendance contribution than leave or absence." },
            { icon: ShieldAlert, title: "Risk events", text: "Complaints, cancellations, accidents, challans, and idle hours reduce the score." },
            { icon: Medal, title: "Rank order", text: "Leaderboard ties break by higher revenue so top performers stay visible." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="rounded-control border border-ink-100 bg-ink-50 p-4">
                <Icon className="size-5 text-service-drivers" aria-hidden="true" />
                <h3 className="mt-3 font-bold text-ink-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-600">{item.text}</p>
              </article>
            );
          })}
        </div>
      </PageSection>
    </div>
  );
}

export function getDriverBehaviorLabel(driver: Driver) {
  const score = calculateDriverScore(driver);
  if (score >= 85) return "Excellent fleet behavior";
  if (score >= 70) return "Reliable with minor watch items";
  if (score >= 55) return "Coaching recommended";
  return "High-priority intervention";
}

export function formatDriverStatus(driver: Driver) {
  return `${titleCase(driver.attendance)} · Joined ${formatDate(driver.joiningDate)}`;
}
