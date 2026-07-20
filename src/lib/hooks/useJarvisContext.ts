"use client";

/**
 * useJarvisContext.ts
 *
 * Single universal context builder for the Jarvis assistant.
 *
 * Returns a stable `buildContext` callback that always reads the FULL
 * picture for the active driver — trips, expenses, repairs, vehicle,
 * diagnostics, maintenance, history — regardless of which page calls it.
 *
 * This means Jarvis can answer ANY question from ANY page:
 *   "how many trips did I complete?"  → trips data is always present
 *   "what is my pending expense?"     → expenses data is always present
 *   "what's wrong with my car?"       → routes to RAG/KG pipeline
 *
 * Usage:
 *   const { buildContext, stateRef } = useJarvisContext(activeDriverId, initialState);
 *   <JarvisOverlay activeDriverId={activeDriverId} pageId="driver" getContextData={buildContext} />
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeToDemoState } from "@/lib/data/repository";
import type { LetzRydDemoState } from "@/lib/data/types";

export function useJarvisContext(
  activeDriverId: string,
  initialState: LetzRydDemoState,
) {
  const [, setState] = useState(initialState); // trigger re-renders for page UI
  const stateRef = useRef<LetzRydDemoState>(initialState);

  useEffect(() => {
    return subscribeToDemoState((s) => {
      stateRef.current = s;
      setState(s);
    });
  }, []);

  // Keep stateRef current whenever state changes from an external subscription
  useEffect(() => {
    stateRef.current = initialState;
  }, [initialState]);

  /**
   * Builds the full driver context snapshot.
   * Called by JarvisOverlay just before each request — always reads live state.
   */
  const buildContext = useCallback((): Record<string, unknown> => {
    const s = stateRef.current;

    const driver  = s.drivers.find((d) => d.id === activeDriverId) ?? null;
    const vehicle = driver?.assignedVehicleId
      ? (s.vehicles.find((v) => v.id === driver.assignedVehicleId) ?? null)
      : null;

    const trips    = s.trips.filter((t) => t.driverId === activeDriverId);
    const expenses = s.driverExpenses.filter((e) => e.driverId === activeDriverId);
    const repairs  = s.repairReports.filter((r) => r.driverId === activeDriverId);
    const history  = (s.driverHistory ?? []).filter((h) => h.driverId === activeDriverId);

    const diagnostic = vehicle
      ? (s.diagnosticReadings ?? []).find((d) => d.vehicleId === vehicle.id) ?? null
      : null;

    const fuelEntries = vehicle
      ? (s.fuelEntries ?? []).filter((f) => f.vehicleId === vehicle.id).slice(-10)
      : [];

    const maintenance = vehicle
      ? (s.maintenanceEvents ?? []).filter((m) => m.vehicleId === vehicle.id)
      : [];

    const todayStr = new Date().toISOString().slice(0, 10);

    return {
      // ── Who ──────────────────────────────────────────────────────────────
      driver,
      vehicle,

      // ── Trips ─────────────────────────────────────────────────────────────
      trips: trips.map((t) => ({
        id:               t.id,
        startLocation:    t.startLocation,
        endLocation:      t.endLocation,
        status:           t.status,
        distanceKm:       t.distanceKm,
        deadKilometers:   t.deadKilometers,
        totalTimeMinutes: t.totalTimeMinutes,
        revenue:          t.revenue,
        ownerVisible:     t.ownerVisible,
        createdAt:        t.createdAt,
      })),

      // ── Expenses ──────────────────────────────────────────────────────────
      expenses: expenses.map((e) => ({
        id:             e.id,
        category:       e.category,
        amount:         e.amount,
        approvalStatus: e.approvalStatus,
        reimbursed:     e.reimbursed,
        receiptName:    e.receiptName,
        createdAt:      e.createdAt,
      })),

      // ── Repairs ───────────────────────────────────────────────────────────
      repairs: repairs.map((r) => ({
        id:          r.id,
        description: r.description,
        status:      r.status,
        photoNames:  r.photoNames,
        createdAt:   r.createdAt,
      })),

      // ── Vehicle health ────────────────────────────────────────────────────
      diagnostic,
      fuelEntries,
      maintenance,

      // ── History ───────────────────────────────────────────────────────────
      history,

      // ── Summary stats (pre-computed so the LLM doesn't have to) ──────────
      summary: {
        // trips
        totalTrips:        trips.length,
        completedTrips:    trips.filter((t) => t.status === "completed").length,
        inProgressTrips:   trips.filter((t) => t.status === "in-progress").length,
        plannedTrips:      trips.filter((t) => t.status === "planned").length,
        tripsToday:        trips.filter((t) => t.createdAt.startsWith(todayStr)).length,
        totalDistanceKm:   trips.reduce((s, t) => s + t.distanceKm, 0),
        totalDeadKm:       trips.reduce((s, t) => s + t.deadKilometers, 0),
        totalRevenue:      trips.reduce((s, t) => s + t.revenue, 0),
        // expenses
        totalExpenses:     expenses.length,
        pendingExpenses:   expenses.filter((e) => e.approvalStatus === "pending").length,
        approvedExpenses:  expenses.filter((e) => e.approvalStatus === "approved").length,
        rejectedExpenses:  expenses.filter((e) => e.approvalStatus === "rejected").length,
        totalExpenseAmt:   expenses.reduce((s, e) => s + e.amount, 0),
        pendingExpenseAmt: expenses.filter((e) => e.approvalStatus === "pending")
                                   .reduce((s, e) => s + e.amount, 0),
        reimbursedAmt:     expenses.filter((e) => e.reimbursed)
                                   .reduce((s, e) => s + e.amount, 0),
        // repairs
        totalRepairs:      repairs.length,
        openRepairs:       repairs.filter((r) => r.status === "open").length,
        closedRepairs:     repairs.filter((r) => r.status === "closed").length,
        // vehicle
        vehicleHealth:     vehicle?.healthState ?? null,
        vehicleStatus:     vehicle?.status ?? null,
        odometerKm:        vehicle?.odometerKm ?? null,
        upcomingMaint:     maintenance.filter((m) => m.status === "upcoming").length,
        overdueMaint:      maintenance.filter((m) => m.status === "overdue").length,
        // driver
        attendance:        driver?.attendance ?? null,
        tripsCompleted:    driver?.tripsCompleted ?? null,
        complaints:        driver?.complaints ?? null,
      },
    };
  }, [activeDriverId]);

  return { buildContext, stateRef };
}
