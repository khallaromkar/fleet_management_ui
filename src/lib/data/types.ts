export type Id = string;
export type IsoDateString = string;

export type DriverAttendance = "present" | "absent" | "leave" | "off-duty";
export type VehicleStatus = "occupied" | "free" | "deployed" | "idle" | "workshop";
export type VehicleHealthState = "healthy" | "attention" | "critical";
export type TripStatus = "planned" | "in-progress" | "completed" | "cancelled";
export type RepairStatus = "open" | "assigned" | "in-workshop" | "resolved";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type AlertSeverity = "info" | "warning" | "critical";
export type AssistantRole = "driver" | "assistant" | "system";
export type ServiceArea =
  | "drivers"
  | "vehicles"
  | "trips"
  | "fleet"
  | "workshop"
  | "finance"
  | "alerts"
  | "access"
  | "insurance"
  | "assistant";

export interface Driver {
  id: Id;
  name: string;
  contactNumber: string;
  licenseNumber: string;
  photoName?: string;
  assignedVehicleId?: Id;
  joiningDate: IsoDateString;
  attendance: DriverAttendance;
  complaints: number;
  cancellations: number;
  accidents: number;
  challans: number;
  idleHours: number;
  tripsCompleted: number;
  revenueGenerated: number;
}

export interface DriverCreateInput {
  name: string;
  contactNumber: string;
  licenseNumber: string;
  assignedVehicleId?: Id;
  joiningDate: IsoDateString;
  photoName?: string;
}

export interface DriverHistoryEvent {
  id: Id;
  driverId: Id;
  type: "attendance" | "complaint" | "incident" | "trip" | "reward";
  date: IsoDateString;
  title: string;
  description: string;
  severity: AlertSeverity;
}

export interface Vehicle {
  id: Id;
  registrationNumber: string;
  model: string;
  type: "sedan" | "suv" | "hatchback" | "van" | "truck";
  assignedDriverId?: Id;
  status: VehicleStatus;
  city: string;
  destination?: string;
  healthState: VehicleHealthState;
  odometerKm: number;
}

export interface VehicleManualTopic {
  id: Id;
  vehicleId: Id;
  title: string;
  category: "safety" | "maintenance" | "diagnostic" | "comfort";
  body: string;
  faq: string[];
}

export interface DiagnosticReading {
  vehicleId: Id;
  speedKph: number;
  rpm: number;
  engineTempCelsius: number;
  batteryVoltage: number;
  diagnosticCodes: string[];
  updatedAt: IsoDateString;
}

export interface FuelEntry {
  id: Id;
  vehicleId: Id;
  tripId?: Id;
  fuelUsedLiters: number;
  averageConsumption: number;
  tamperStatus: "normal" | "suspicious";
  createdAt: IsoDateString;
}

export interface RoutePoint {
  label: string;
  lat: number;
  lng: number;
  elapsedMinutes: number;
}

export interface Trip {
  id: Id;
  ownerVisible: boolean;
  driverId: Id;
  vehicleId: Id;
  startLocation: string;
  endLocation: string;
  deadKilometers: number;
  totalTimeMinutes: number;
  distanceKm: number;
  status: TripStatus;
  routePoints: RoutePoint[];
  revenue: number;
  createdAt: IsoDateString;
}

export interface TripCreateInput {
  driverId: Id;
  vehicleId: Id;
  startLocation: string;
  endLocation: string;
  ownerVisible?: boolean;
  status?: TripStatus;
  distanceKm?: number;
  totalTimeMinutes?: number;
  revenue?: number;
}

export interface LiveVehicle {
  vehicleId: Id;
  driverId?: Id;
  currentSpeed: number;
  destination: string;
  routeName: string;
  progress: number;
  coordinates: { lat: number; lng: number };
}

export interface MaintenanceEvent {
  id: Id;
  vehicleId: Id;
  type: "service" | "insurance" | "pollution" | "brake" | "renewal";
  dueDate: IsoDateString;
  status: "upcoming" | "overdue" | "completed";
  workshopName: string;
  costEstimate: number;
}

export interface RepairJob {
  id: Id;
  vehicleId: Id;
  workshopName: string;
  status: RepairStatus;
  openedAt: IsoDateString;
  completedAt?: IsoDateString;
  cost: number;
  issueSummary: string;
}

export interface DriverExpense {
  id: Id;
  driverId: Id;
  amount: number;
  category: "fuel" | "toll" | "parking" | "meal" | "repair" | "other";
  receiptName?: string;
  approvalStatus: ApprovalStatus;
  reimbursed: boolean;
  createdAt: IsoDateString;
}

export interface DriverExpenseCreateInput {
  driverId: Id;
  amount: number;
  category: DriverExpense["category"];
  receiptName?: string;
}

export interface RepairReport {
  id: Id;
  driverId: Id;
  vehicleId: Id;
  description: string;
  photoNames: string[];
  status: "open" | "reviewing" | "converted-to-job" | "closed";
  createdAt: IsoDateString;
}

export interface RepairReportCreateInput {
  driverId: Id;
  vehicleId: Id;
  description: string;
  photoNames?: string[];
}

export type AssistantMessageStrategy = "rag" | "kg" | "kg_miss" | "kg_error";

export interface AssistantMessage {
  id: Id;
  role: AssistantRole;
  text: string;
  source: "typed" | "speech" | "sample-response" | "jarvis" | "system";
  /** Strategy reported by the Jarvis done event — only present on jarvis messages */
  strategy?: AssistantMessageStrategy;
  createdAt: IsoDateString;
  spoken: boolean;
}

export interface AssistantMessageCreateInput {
  role: AssistantRole;
  text: string;
  source: AssistantMessage["source"];
  strategy?: AssistantMessageStrategy;
  spoken?: boolean;
}

export interface OperationalAlert {
  id: Id;
  type: "idle-vehicle" | "unassigned" | "repair-frequency" | "payment" | "access" | "insurance";
  severity: AlertSeverity;
  title: string;
  description: string;
  relatedEntityId?: Id;
  createdAt: IsoDateString;
}

export interface AccessRolePermission {
  id: Id;
  role: "owner" | "dispatcher" | "accountant" | "driver";
  permissions: string[];
}

export interface AuditLogEntry {
  id: Id;
  actor: string;
  action: string;
  serviceArea: ServiceArea;
  createdAt: IsoDateString;
}

export interface InsuranceRecord {
  id: Id;
  vehicleId: Id;
  provider: string;
  policyNumber: string;
  expiresAt: IsoDateString;
  claimStatus?: "none" | "filed" | "approved" | "rejected";
}

export interface WorkshopPerformance {
  workshopName: string;
  averageRepairHours: number;
  averageCost: number;
  repeatRepairRate: number;
  onTimeDeliveryRate: number;
}

export interface CityFinancialSummary {
  city: string;
  revenue: number;
  expenses: number;
  utilization: number;
}

export interface LetzRydDemoState {
  version: 1;
  seededAt: IsoDateString;
  drivers: Driver[];
  driverHistory: DriverHistoryEvent[];
  vehicles: Vehicle[];
  vehicleManualTopics: VehicleManualTopic[];
  diagnosticReadings: DiagnosticReading[];
  fuelEntries: FuelEntry[];
  trips: Trip[];
  liveVehicles: LiveVehicle[];
  maintenanceEvents: MaintenanceEvent[];
  repairJobs: RepairJob[];
  driverExpenses: DriverExpense[];
  repairReports: RepairReport[];
  assistantMessages: AssistantMessage[];
  operationalAlerts: OperationalAlert[];
  accessRoles: AccessRolePermission[];
  auditLogs: AuditLogEntry[];
  insuranceRecords: InsuranceRecord[];
  workshopPerformance: WorkshopPerformance[];
  cityFinancials: CityFinancialSummary[];
}

export type LetzRydCollectionName = Exclude<keyof LetzRydDemoState, "version" | "seededAt">;
