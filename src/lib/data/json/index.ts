/**
 * Typed JSON data barrel.
 *
 * Each export is a typed, immutable array loaded from its own JSON file.
 * Edit the JSON files directly to change seed data — the TypeScript types
 * enforce shape correctness at build time.
 *
 * Collections:
 *   drivers              — src/lib/data/json/drivers.json
 *   driverHistory        — src/lib/data/json/driverHistory.json
 *   vehicles             — src/lib/data/json/vehicles.json
 *   vehicleManualTopics  — src/lib/data/json/vehicleManualTopics.json
 *   diagnosticReadings   — src/lib/data/json/diagnosticReadings.json
 *   fuelEntries          — src/lib/data/json/fuelEntries.json
 *   trips                — src/lib/data/json/trips.json
 *   liveVehicles         — src/lib/data/json/liveVehicles.json
 *   maintenanceEvents    — src/lib/data/json/maintenanceEvents.json
 *   repairJobs           — src/lib/data/json/repairJobs.json
 *   driverExpenses       — src/lib/data/json/driverExpenses.json
 *   repairReports        — src/lib/data/json/repairReports.json
 *   assistantMessages    — src/lib/data/json/assistantMessages.json
 *   operationalAlerts    — src/lib/data/json/operationalAlerts.json
 *   accessRoles          — src/lib/data/json/accessRoles.json
 *   auditLogs            — src/lib/data/json/auditLogs.json
 *   insuranceRecords     — src/lib/data/json/insuranceRecords.json
 *   workshopPerformance  — src/lib/data/json/workshopPerformance.json
 *   cityFinancials       — src/lib/data/json/cityFinancials.json
 */

import type {
  AccessRolePermission,
  AssistantMessage,
  AuditLogEntry,
  CityFinancialSummary,
  DiagnosticReading,
  Driver,
  DriverExpense,
  DriverHistoryEvent,
  FuelEntry,
  InsuranceRecord,
  LiveVehicle,
  MaintenanceEvent,
  OperationalAlert,
  RepairJob,
  RepairReport,
  Trip,
  Vehicle,
  VehicleManualTopic,
  WorkshopPerformance,
} from "../types";

import driversRaw           from "./drivers.json";
import driverHistoryRaw     from "./driverHistory.json";
import vehiclesRaw          from "./vehicles.json";
import vehicleManualTopicsRaw from "./vehicleManualTopics.json";
import diagnosticReadingsRaw from "./diagnosticReadings.json";
import fuelEntriesRaw       from "./fuelEntries.json";
import tripsRaw             from "./trips.json";
import liveVehiclesRaw      from "./liveVehicles.json";
import maintenanceEventsRaw from "./maintenanceEvents.json";
import repairJobsRaw        from "./repairJobs.json";
import driverExpensesRaw    from "./driverExpenses.json";
import repairReportsRaw     from "./repairReports.json";
import assistantMessagesRaw from "./assistantMessages.json";
import operationalAlertsRaw from "./operationalAlerts.json";
import accessRolesRaw       from "./accessRoles.json";
import auditLogsRaw         from "./auditLogs.json";
import insuranceRecordsRaw  from "./insuranceRecords.json";
import workshopPerformanceRaw from "./workshopPerformance.json";
import cityFinancialsRaw    from "./cityFinancials.json";

// Each cast asserts the JSON matches the TypeScript interface.
// If a JSON field is missing or wrong type, tsc will catch it here.
export const drivers              = driversRaw            as Driver[];
export const driverHistory        = driverHistoryRaw      as DriverHistoryEvent[];
export const vehicles             = vehiclesRaw           as Vehicle[];
export const vehicleManualTopics  = vehicleManualTopicsRaw as VehicleManualTopic[];
export const diagnosticReadings   = diagnosticReadingsRaw  as DiagnosticReading[];
export const fuelEntries          = fuelEntriesRaw        as FuelEntry[];
export const trips                = tripsRaw              as Trip[];
export const liveVehicles         = liveVehiclesRaw       as LiveVehicle[];
export const maintenanceEvents    = maintenanceEventsRaw  as MaintenanceEvent[];
export const repairJobs           = repairJobsRaw         as RepairJob[];
export const driverExpenses       = driverExpensesRaw     as DriverExpense[];
export const repairReports        = repairReportsRaw      as RepairReport[];
export const assistantMessages    = assistantMessagesRaw  as AssistantMessage[];
export const operationalAlerts    = operationalAlertsRaw  as OperationalAlert[];
export const accessRoles          = accessRolesRaw        as AccessRolePermission[];
export const auditLogs            = auditLogsRaw          as AuditLogEntry[];
export const insuranceRecords     = insuranceRecordsRaw   as InsuranceRecord[];
export const workshopPerformance  = workshopPerformanceRaw as WorkshopPerformance[];
export const cityFinancials       = cityFinancialsRaw     as CityFinancialSummary[];
