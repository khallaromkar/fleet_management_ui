import type { LetzRydDemoState } from "./types";
import {
  accessRoles,
  assistantMessages,
  auditLogs,
  cityFinancials,
  diagnosticReadings,
  driverExpenses,
  driverHistory,
  drivers,
  fuelEntries,
  insuranceRecords,
  liveVehicles,
  maintenanceEvents,
  operationalAlerts,
  repairJobs,
  repairReports,
  trips,
  vehicleManualTopics,
  vehicles,
  workshopPerformance,
} from "./json";

export const DEMO_STORAGE_KEY = "letzryd.demo.v5";

const seededAt = "2026-07-09T07:00:00.000Z";

export const seedState: LetzRydDemoState = {
  version: 1,
  seededAt,
  drivers,
  driverHistory,
  vehicles,
  vehicleManualTopics,
  diagnosticReadings,
  fuelEntries,
  trips,
  liveVehicles,
  maintenanceEvents,
  repairJobs,
  driverExpenses,
  repairReports,
  assistantMessages,
  operationalAlerts,
  accessRoles,
  auditLogs,
  insuranceRecords,
  workshopPerformance,
  cityFinancials,
};

export function createSeedState(): LetzRydDemoState {
  return structuredClone(seedState);
}
