"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock3, Plus, ReceiptText, ShieldCheck, WalletCards } from "lucide-react";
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
import { createDriverExpense, getRepositoryRecoveryReason, subscribeToDemoState } from "@/lib/data/repository";
import type { ApprovalStatus, Driver, DriverExpense, LetzRydDemoState, Vehicle } from "@/lib/data/types";
import { formatCurrency, formatDateTime, titleCase } from "@/lib/format";
import { JarvisOverlay } from "@/components/driver/JarvisOverlay";

interface DriverExpensesClientProps {
  initialState: LetzRydDemoState;
  activeDriverId: string;
}

const expenseCategories = ["fuel", "toll", "parking", "meal", "repair", "other"] as const;

const approvalTone: Record<ApprovalStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

function getDriver(state: LetzRydDemoState, driverId: string): Driver | undefined {
  return state.drivers.find((driver) => driver.id === driverId);
}

function getAssignedVehicle(state: LetzRydDemoState, driver: Driver | undefined): Vehicle | undefined {
  return driver?.assignedVehicleId ? state.vehicles.find((vehicle) => vehicle.id === driver.assignedVehicleId) : undefined;
}

function ExpenseRow({ expense }: { expense: DriverExpense }) {
  return (
    <article className="rounded-control border border-ink-100 bg-ink-50/70 p-4 transition hover:border-service-finance/25 hover:bg-service-finance/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={approvalTone[expense.approvalStatus]}>{titleCase(expense.approvalStatus)}</StatusBadge>
            <StatusBadge tone={expense.reimbursed ? "success" : "neutral"}>{expense.reimbursed ? "Reimbursed" : "Awaiting reimbursement"}</StatusBadge>
          </div>
          <h3 className="mt-3 font-display text-lg font-extrabold text-ink-950">{titleCase(expense.category)} expense</h3>
          <p className="mt-1 text-sm font-semibold text-ink-600">{formatDateTime(expense.createdAt)} · {expense.receiptName ?? "No receipt file named"}</p>
        </div>
        <p className="font-display text-2xl font-black text-service-finance">{formatCurrency(expense.amount)}</p>
      </div>
    </article>
  );
}

export function DriverExpensesClient({ initialState, activeDriverId }: DriverExpensesClientProps) {
  const [state, setState] = useState(initialState);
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

  const buildExpensesContext = useCallback(() => {
    const s        = stateRef.current;
    const driver   = s.drivers.find((d) => d.id === activeDriverId);
    const vehicle  = driver?.assignedVehicleId
      ? s.vehicles.find((v) => v.id === driver.assignedVehicleId)
      : undefined;
    const expenses = s.driverExpenses.filter((e) => e.driverId === activeDriverId);
    const pending  = expenses.filter((e) => e.approvalStatus === "pending");
    const approved = expenses.filter((e) => e.approvalStatus === "approved");
    const rejected = expenses.filter((e) => e.approvalStatus === "rejected");
    return {
      driver:   driver  ?? null,
      vehicle:  vehicle ?? null,
      expenses,
      summary: {
        total:            expenses.length,
        totalAmount:      expenses.reduce((s, e) => s + e.amount, 0),
        pendingCount:     pending.length,
        pendingAmount:    pending.reduce((s, e) => s + e.amount, 0),
        approvedCount:    approved.length,
        approvedAmount:   approved.reduce((s, e) => s + e.amount, 0),
        rejectedCount:    rejected.length,
        reimbursedCount:  expenses.filter((e) => e.reimbursed).length,
        reimbursedAmount: expenses.filter((e) => e.reimbursed).reduce((s, e) => s + e.amount, 0),
      },
    };
  }, [activeDriverId]);

  const activeDriver = useMemo(() => getDriver(state, activeDriverId), [activeDriverId, state]);
  const assignedVehicle = useMemo(() => getAssignedVehicle(state, activeDriver), [activeDriver, state]);
  const driverExpenses = useMemo(
    () => state.driverExpenses.filter((expense) => expense.driverId === activeDriverId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [activeDriverId, state.driverExpenses],
  );
  const pendingExpenses = driverExpenses.filter((expense) => expense.approvalStatus === "pending");
  const reimbursedExpenses = driverExpenses.filter((expense) => expense.reimbursed);
  const totalPendingAmount = pendingExpenses.reduce((total, expense) => total + expense.amount, 0);
  const totalReimbursedAmount = reimbursedExpenses.reduce((total, expense) => total + expense.amount, 0);

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const amount = Number(formData.get("amount"));
    const category = String(formData.get("category") ?? "");
    const receiptName = String(formData.get("receiptName") ?? "").trim();

    try {
      if (!activeDriver) {
        setConfirmation("No active driver was found for this field workspace.");
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0 || !expenseCategories.includes(category as (typeof expenseCategories)[number])) {
        setConfirmation("Add a positive amount and a valid expense category before submitting the reimbursement claim.");
        return;
      }

      const created = await createDriverExpense({
        driverId: activeDriver.id,
        amount: Math.round(amount),
        category: category as DriverExpense["category"],
        receiptName: receiptName || undefined,
      });
      setConfirmation(`${titleCase(created.category)} claim for ${formatCurrency(created.amount)} saved for ${activeDriver.name}. It is pending owner approval and not reimbursed yet.`);
      formRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {recoveryReason ? <ConfirmationBanner title="Workspace data recovered" description={recoveryReason} tone="warning" /> : null}
      {confirmation ? <FeedbackToast message={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "Expense needs attention" : "Expense claim saved"} detail={confirmation} tone={confirmation.startsWith("Add") || confirmation.startsWith("No active") ? "warning" : "success"} /> : null}

      <ResponsiveGrid columns={4}>
        <StatCard label="Driver" value={activeDriver?.name.split(" ")[0] ?? "Unknown"} tone="info" icon={ShieldCheck} trend="Active driver" helper="Expense selectors and lists stay scoped to this driver." />
        <StatCard label="Pending claims" value={String(pendingExpenses.length)} tone="warning" icon={Clock3} trend={formatCurrency(totalPendingAmount)} />
        <StatCard label="Reimbursed" value={formatCurrency(totalReimbursedAmount)} tone="success" icon={CheckCircle2} trend={`${reimbursedExpenses.length} cleared`} />
        <StatCard label="Assigned vehicle" value={assignedVehicle?.registrationNumber ?? "Unassigned"} tone="brand" icon={ReceiptText} trend="Receipt context" />
      </ResponsiveGrid>

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <PageSection
          title="Log a field expense"
          description="Capture fuel, toll, parking, meal, repair, or other driver spend with receipt metadata. New claims remain pending until owner approval."
          requirements={["REQ-driver-field-001", "NFR-DATA-1", "REQ-access-001"]}
        >
          <form ref={formRef} action={handleSubmit} className="grid gap-4 sm:grid-cols-2" aria-label="Driver expense reimbursement form">
            <FormField label="Active driver" htmlFor="expense-driver" required hint="Driver field flows are locked to the active driver.">
              <SelectInput id="expense-driver" name="driverId" value={activeDriverId} disabled>
                <option value={activeDriverId}>{activeDriver?.name ?? "Arjun Mehta"}</option>
              </SelectInput>
            </FormField>
            <FormField label="Assigned vehicle" htmlFor="expense-vehicle" hint="Vehicle context is display-only for reimbursement review.">
              <TextInput id="expense-vehicle" value={assignedVehicle ? `${assignedVehicle.registrationNumber} · ${assignedVehicle.model}` : "No assigned vehicle"} disabled />
            </FormField>
            <FormField label="Category" htmlFor="expense-category" required>
              <SelectInput id="expense-category" name="category" defaultValue="fuel">
                {expenseCategories.map((category) => (
                  <option key={category} value={category}>{titleCase(category)}</option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Amount" htmlFor="expense-amount" required hint="Rounded to whole rupees for the reimbursement ledger.">
              <TextInput id="expense-amount" name="amount" type="number" min="1" step="1" defaultValue="650" placeholder="650" />
            </FormField>
            <FormField label="Receipt filename" htmlFor="expense-receipt" className="sm:col-span-2" hint="Use the uploaded receipt name or a note such as fuel-slip.jpg.">
              <TextInput id="expense-receipt" name="receiptName" defaultValue="field-receipt.jpg" placeholder="fuel-slip.jpg" />
            </FormField>
            <div className="sm:col-span-2">
              <ActionButton type="submit" disabled={isSubmitting}>
                <Plus className="size-4" aria-hidden="true" />
                {isSubmitting ? "Saving claim" : "Save reimbursement claim"}
              </ActionButton>
            </div>
          </form>
        </PageSection>

        <PageSection
          title="My reimbursements"
          description="Only expenses created by the active driver are shown here; other drivers' fuel, toll, and parking records remain out of the driver workspace."
          requirements={["REQ-driver-field-001", "REQ-access-001"]}
          actions={<StatusBadge tone="warning">{pendingExpenses.length} pending</StatusBadge>}
        >
          {driverExpenses.length ? (
            <div className="space-y-3">
              {driverExpenses.map((expense) => (
                <ExpenseRow key={expense.id} expense={expense} />
              ))}
            </div>
          ) : (
            <EmptyState title="No expenses yet" description="Submit a driver expense to create a persistent pending reimbursement claim." icon={WalletCards} />
          )}
        </PageSection>
      </div>

      {/* ── Jarvis floating assistant ── */}
      <JarvisOverlay
        activeDriverId={activeDriverId}
        pageId="driver-expenses"
        getContextData={buildExpensesContext}
        thinkingLabel="Searching your expenses data…"
      />
    </div>
  );
}
