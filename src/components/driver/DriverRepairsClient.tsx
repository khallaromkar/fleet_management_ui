"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Camera, CarFront, Clock3, Plus, ShieldCheck, Wrench } from "lucide-react";
import { PageSection } from "@/components/layout/PageSection";
import {
  ActionButton,
  ConfirmationBanner,
  EmptyState,
  FeedbackToast,
  FormField,
  ResponsiveGrid,
  StatCard,
  StatusBadge,
  TextArea,
  TextInput,
} from "@/components/ui/primitives";
import { createRepairReport, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { Driver, LetzRydDemoState, RepairReport, Vehicle } from "@/lib/data/types";
import { formatDateTime, titleCase } from "@/lib/format";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";

interface DriverRepairsClientProps {
  initialState: LetzRydDemoState;
  activeDriverId: string;
}

type StatusTone = "brand" | "success" | "warning" | "danger" | "neutral" | "info";

const reportTone: Record<RepairReport["status"], StatusTone> = {
  open: "warning",
  reviewing: "info",
  "converted-to-job": "brand",
  closed: "success",
};

function getDriver(state: LetzRydDemoState, driverId: string): Driver | undefined {
  return state.drivers.find((driver) => driver.id === driverId);
}

function getAssignedVehicle(state: LetzRydDemoState, driver: Driver | undefined): Vehicle | undefined {
  return driver?.assignedVehicleId ? state.vehicles.find((vehicle) => vehicle.id === driver.assignedVehicleId) : undefined;
}

function parsePhotoNames(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function RepairReportRow({ report, vehicle }: { report: RepairReport; vehicle?: Vehicle }) {
  return (
    <article className="rounded-control border border-ink-100 bg-ink-50/70 p-4 transition hover:border-service-workshop/25 hover:bg-service-workshop/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={reportTone[report.status]}>{titleCase(report.status)}</StatusBadge>
            <StatusBadge tone="neutral">{formatDateTime(report.createdAt)}</StatusBadge>
          </div>
          <h3 className="mt-3 font-display text-lg font-extrabold text-ink-950">{vehicle ? vehicle.registrationNumber : "Assigned vehicle"}</h3>
          <p className="mt-1 text-sm font-semibold leading-6 text-ink-700">{report.description}</p>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-service-workshop/10 text-service-workshop ring-1 ring-service-workshop/20" aria-hidden="true">
          <Wrench className="size-5" />
        </span>
      </div>
      <div className="mt-4 rounded-control bg-white p-3 text-sm leading-6 text-ink-600">
        <div className="flex flex-wrap items-center gap-2">
          <Camera className="size-4 text-service-workshop" aria-hidden="true" />
          <span className="font-bold text-ink-950">Photo metadata only</span>
          <StatusBadge tone={report.photoNames.length ? "info" : "neutral"}>{report.photoNames.length} filename(s)</StatusBadge>
        </div>
        <p className="mt-2 text-xs font-semibold text-ink-500">
          {report.photoNames.length ? report.photoNames.join(" · ") : "No photo filenames attached."}
        </p>
      </div>
    </article>
  );
}

export function DriverRepairsClient({ initialState, activeDriverId }: DriverRepairsClientProps) {
  const [state, setState] = useState(initialState);
  const [description, setDescription] = useState("Rear suspension rattle after pothole impact near expressway exit.");
  const [photoNames, setPhotoNames] = useState("rear-rattle.jpg, tyre-closeup.jpg");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recoveryReason] = useState(() => getRepositoryRecoveryReason());
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToDemoState(setState);
    return unsubscribe;
  }, []);

  const stateRef = useRef(initialState);
  useEffect(() => { stateRef.current = state; }, [state]);

  const buildRepairsContext = useCallback(() => {
    const s       = stateRef.current;
    const driver  = s.drivers.find((d) => d.id === activeDriverId);
    const vehicle = driver?.assignedVehicleId
      ? s.vehicles.find((v) => v.id === driver.assignedVehicleId)
      : undefined;
    const repairs = s.repairReports.filter((r) => r.driverId === activeDriverId);
    return {
      driver:  driver  ?? null,
      vehicle: vehicle ?? null,
      repairs,
      summary: {
        total:     repairs.length,
        open:      repairs.filter((r) => r.status === "open").length,
        reviewing: repairs.filter((r) => r.status === "reviewing").length,
        closed:    repairs.filter((r) => r.status === "closed").length,
        photoCount: repairs.reduce((s, r) => s + r.photoNames.length, 0),
      },
    };
  }, [activeDriverId]);

  const activeDriver = useMemo(() => getDriver(state, activeDriverId), [activeDriverId, state]);
  const assignedVehicle = useMemo(() => getAssignedVehicle(state, activeDriver), [activeDriver, state]);
  const driverReports = useMemo(
    () => state.repairReports.filter((report) => report.driverId === activeDriverId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [activeDriverId, state.repairReports],
  );
  const assignedVehicleReports = assignedVehicle ? driverReports.filter((report) => report.vehicleId === assignedVehicle.id) : [];
  const openReports = assignedVehicleReports.filter((report) => report.status !== "closed");
  const metadataCount = assignedVehicleReports.reduce((total, report) => total + report.photoNames.length, 0);
  const parsedPhotoNames = parsePhotoNames(photoNames);

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const issueDescription = String(formData.get("description") ?? "").trim();
    const submittedPhotoNames = parsePhotoNames(String(formData.get("photoNames") ?? ""));

    try {
      if (!activeDriver || !assignedVehicle) {
        setConfirmation("No active driver or assigned vehicle was found for this repair report.");
        return;
      }

      if (issueDescription.length < 12) {
        setConfirmation("Add a clear issue description before submitting the in-route repair report.");
        return;
      }

      const created = await createRepairReport({
        driverId: activeDriver.id,
        vehicleId: assignedVehicle.id,
        description: issueDescription,
        photoNames: submittedPhotoNames,
      });
      setConfirmation(`Repair report saved for ${assignedVehicle.registrationNumber} with ${created.photoNames.length} photo filename(s). Only metadata was stored for workshop review.`);
      formRef.current?.reset();
      setDescription("Rear suspension rattle after pothole impact near expressway exit.");
      setPhotoNames("rear-rattle.jpg, tyre-closeup.jpg");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "Repair report needs attention" : "Repair report saved"} detail={confirmation} tone={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Active driver" value={activeDriver?.name.split(" ")[0] ?? "Unknown"} tone="info" icon={ShieldCheck} trend="Driver scoped" helper="Repair creation is locked to this field workspace." />
        <StatCard label="Assigned vehicle" value={assignedVehicle?.registrationNumber ?? "Unassigned"} tone="brand" icon={CarFront} trend={assignedVehicle?.model ?? "Vehicle needed"} />
        <StatCard label="Open reports" value={String(openReports.length)} tone={openReports.length ? "warning" : "success"} icon={Clock3} trend="My vehicle only" />
        <StatCard label="Photo metadata" value={String(metadataCount)} tone="info" icon={Camera} trend="Filenames only" helper="Photo filenames help the workshop triage each report." />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <PageSection
          title="Report an in-route repair"
          description="Capture a roadside issue against the active driver's assigned vehicle. The form stores repair details plus photo filenames for workshop review."
          requirements={["REQ-driver-field-001", "REQ-workshop-001", "ADR-006"]}
        >
          <form ref={formRef} action={handleSubmit} className="grid gap-4" aria-label="Driver in-route repair report form">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Active driver" htmlFor="repair-driver" required hint="The driver cannot change report ownership from this workspace.">
                <TextInput id="repair-driver" name="driverId" value={activeDriver?.name ?? "Arjun Mehta"} disabled />
              </FormField>
              <FormField label="Assigned vehicle" htmlFor="repair-vehicle" required hint="Repair reports are tied to the driver's assigned vehicle.">
                <TextInput id="repair-vehicle" name="vehicleId" value={assignedVehicle ? `${assignedVehicle.registrationNumber} · ${assignedVehicle.model}` : "No assigned vehicle"} disabled />
              </FormField>
            </div>
            <FormField label="Issue description" htmlFor="repair-description" required hint="Mention sound, warning light, location, or immediate safety concern.">
              <TextArea id="repair-description" name="description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the in-route issue" />
            </FormField>
            <FormField label="Photo filenames" htmlFor="repair-photos" hint="Comma or line separated names only; do not upload or store image binaries here.">
              <TextArea id="repair-photos" name="photoNames" value={photoNames} onChange={(event) => setPhotoNames(event.target.value)} placeholder="dashboard-warning.jpg, tyre-sidewall.jpg" />
            </FormField>
            <div className="rounded-control border border-service-workshop/20 bg-service-workshop/5 p-4 text-sm leading-6 text-ink-700">
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle className="size-5 text-service-workshop" aria-hidden="true" />
                <p className="font-bold text-ink-950">Driver-safe intake preview</p>
                <StatusBadge tone="info">{parsedPhotoNames.length} metadata item(s)</StatusBadge>
              </div>
              <p className="mt-2">The saved record includes driver id, assigned vehicle id, description, status, timestamp, and photo filenames only.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Plus className="size-4" aria-hidden="true" />
                {isSubmitting ? "Saving report" : "Submit repair report"}
              </ActionButton>
              <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-bold text-ink-700 shadow-sm transition hover:border-service-vehicles/20 hover:text-service-vehicles" href="/driver/vehicle">
                <CarFront className="size-4" aria-hidden="true" />
                View vehicle guidance
              </Link>
            </div>
          </form>
        </PageSection>

        <PageSection
          title="My repair reports"
          description="The queue filters shared repair reports by the active driver and assigned vehicle. Other drivers' workshop tickets and fleet-wide analytics stay out of this workspace."
          requirements={["REQ-driver-field-001", "REQ-access-001"]}
          actions={<StatusBadge tone="warning">{openReports.length} open</StatusBadge>}
        >
          {assignedVehicleReports.length ? (
            <div className="space-y-3">
              {assignedVehicleReports.map((report) => (
                <RepairReportRow key={report.id} report={report} vehicle={state.vehicles.find((vehicle) => vehicle.id === report.vehicleId)} />
              ))}
            </div>
          ) : (
            <EmptyState title="No repair reports yet" description="Submit an in-route issue to create a driver-scoped repair report for the assigned vehicle." icon={Wrench} />
          )}
        </PageSection>
      </div>

      {/* ── Jarvis floating assistant ── */}
      <JarvisOverlay
        activeDriverId={activeDriverId}
        pageId="driver-repairs"
        getContextData={buildRepairsContext}
        thinkingLabel="Searching your repair reports…"
      />
    </div>
  );
}
