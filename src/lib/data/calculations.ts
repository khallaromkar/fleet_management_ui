import type {
  AccessRolePermission,
  AuditLogEntry,
  CityFinancialSummary,
  DiagnosticReading,
  Driver,
  DriverExpense,
  FuelEntry,
  InsuranceRecord,
  MaintenanceEvent,
  OperationalAlert,
  RepairJob,
  RoutePoint,
  Trip,
  Vehicle,
  VehicleHealthState,
  LiveVehicle,
  WorkshopPerformance,
} from "./types";

const cityPairDeadKilometers: Record<string, number> = {
  "pune station::mumbai airport": 9,
  "mumbai central::nashik road": 13,
  "hinjewadi::koregaon park": 4,
  "pune::mumbai": 12,
  "mumbai::pune": 11,
  "mumbai::nashik": 14,
  "nashik::mumbai": 15,
  "nabha::patiala": 5,
  "patiala::nabha": 5,
  "nabha depot::patiala bus stand": 4,
  "patiala::ludhiana": 8,
  "nabha::ludhiana": 9,
};

const routeCoordinateMap: Record<string, { lat: number; lng: number }> = {
  "pune station": { lat: 18.528, lng: 73.874 },
  pune: { lat: 18.52, lng: 73.856 },
  hinjewadi: { lat: 18.591, lng: 73.738 },
  lonavala: { lat: 18.754, lng: 73.407 },
  "mumbai airport": { lat: 19.09, lng: 72.865 },
  mumbai: { lat: 19.076, lng: 72.878 },
  "mumbai central": { lat: 18.969, lng: 72.82 },
  thane: { lat: 19.218, lng: 72.978 },
  nashik: { lat: 19.997, lng: 73.789 },
  "nashik road": { lat: 19.997, lng: 73.789 },
  "koregaon park": { lat: 18.536, lng: 73.894 },
  nabha: { lat: 30.374, lng: 76.148 },
  "nabha depot": { lat: 30.371, lng: 76.151 },
  patiala: { lat: 30.339, lng: 76.386 },
  "patiala bus stand": { lat: 30.337, lng: 76.384 },
  ludhiana: { lat: 30.901, lng: 75.857 },
};

const routeMidpoints: Record<string, { label: string; lat: number; lng: number }> = {
  "pune station::mumbai airport": { label: "Lonavala", lat: 18.754, lng: 73.407 },
  "pune::mumbai": { label: "Lonavala", lat: 18.754, lng: 73.407 },
  "mumbai::pune": { label: "Lonavala", lat: 18.754, lng: 73.407 },
  "mumbai central::nashik road": { label: "Thane", lat: 19.218, lng: 72.978 },
  "mumbai::nashik": { label: "Thane", lat: 19.218, lng: 72.978 },
  "nashik::mumbai": { label: "Thane", lat: 19.218, lng: 72.978 },
  "hinjewadi::koregaon park": { label: "Shivajinagar", lat: 18.531, lng: 73.844 },
  "nabha::patiala": { label: "Chhintanwala", lat: 30.35, lng: 76.265 },
  "nabha depot::patiala bus stand": { label: "Chhintanwala", lat: 30.35, lng: 76.265 },
  "patiala::ludhiana": { label: "Khanna", lat: 30.705, lng: 76.222 },
  "nabha::ludhiana": { label: "Malerkotla", lat: 30.526, lng: 75.883 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeLocation(location: string): string {
  return location.trim().toLowerCase().replace(/\s+/g, " ");
}

function coordinateForLocation(location: string, fallback: { lat: number; lng: number }) {
  const normalizedLocation = normalizeLocation(location);
  const exactCoordinate = routeCoordinateMap[normalizedLocation];
  if (exactCoordinate) return exactCoordinate;

  const fuzzyKey = Object.keys(routeCoordinateMap).find((key) => normalizedLocation.includes(key) || key.includes(normalizedLocation));
  return fuzzyKey ? routeCoordinateMap[fuzzyKey] : fallback;
}

export function calculateDriverScore(driver: Driver): number {
  const revenuePoints = clamp(driver.revenueGenerated / 12000, 0, 30);
  const tripPoints = clamp(driver.tripsCompleted / 4, 0, 30);
  const attendancePoints = driver.attendance === "present" ? 12 : driver.attendance === "leave" ? 7 : 3;
  const penalty =
    driver.cancellations * 4 +
    driver.accidents * 12 +
    driver.challans * 3 +
    driver.complaints * 3 +
    Math.floor(driver.idleHours / 4);

  return Math.round(clamp(28 + revenuePoints + tripPoints + attendancePoints - penalty, 0, 100));
}

export function rankDriversByScore(drivers: Driver[]): Array<Driver & { score: number; rank: number }> {
  return drivers
    .map((driver) => ({ ...driver, score: calculateDriverScore(driver) }))
    .sort((a, b) => b.score - a.score || b.revenueGenerated - a.revenueGenerated)
    .map((driver, index) => ({ ...driver, rank: index + 1 }));
}

export function calculateDeadKilometers(startLocation: string, endLocation: string): number {
  const directKey = `${normalizeLocation(startLocation)}::${normalizeLocation(endLocation)}`;
  const reverseKey = `${normalizeLocation(endLocation)}::${normalizeLocation(startLocation)}`;
  const knownDistance = cityPairDeadKilometers[directKey] ?? cityPairDeadKilometers[reverseKey];

  if (knownDistance !== undefined) {
    return knownDistance;
  }

  const roughDistance = Math.abs(startLocation.length - endLocation.length) + Math.min(startLocation.length, endLocation.length) / 3;
  return Math.round(clamp(roughDistance, 3, 28));
}

export function estimateTripDistance(startLocation: string, endLocation: string): number {
  const normalizedStart = normalizeLocation(startLocation);
  const normalizedEnd = normalizeLocation(endLocation);

  if (normalizedStart.includes("mumbai") && normalizedEnd.includes("pune")) return 162;
  if (normalizedStart.includes("pune") && normalizedEnd.includes("mumbai")) return 164;
  if (normalizedStart.includes("mumbai") && normalizedEnd.includes("nashik")) return 171;
  if (normalizedStart.includes("nashik") && normalizedEnd.includes("mumbai")) return 169;
  if (normalizedStart.includes("pune") && normalizedEnd.includes("nashik")) return 214;
  if (normalizedStart.includes("nabha") && normalizedEnd.includes("patiala")) return 28;
  if (normalizedStart.includes("patiala") && normalizedEnd.includes("nabha")) return 28;
  if (normalizedStart.includes("patiala") && normalizedEnd.includes("ludhiana")) return 93;
  if (normalizedStart.includes("nabha") && normalizedEnd.includes("ludhiana")) return 82;

  return Math.round(clamp((startLocation.length + endLocation.length) * 2.8, 18, 240));
}

export function estimateTripMinutes(distanceKm: number): number {
  return Math.round(distanceKm * 1.35 + 25);
}

export function createRoutePointsForTrip(startLocation: string, endLocation: string, totalTimeMinutes?: number): RoutePoint[] {
  const distanceKm = estimateTripDistance(startLocation, endLocation);
  const minutes = totalTimeMinutes ?? estimateTripMinutes(distanceKm);
  const normalizedStart = normalizeLocation(startLocation);
  const normalizedEnd = normalizeLocation(endLocation);
  const directKey = `${normalizedStart}::${normalizedEnd}`;
  const reverseKey = `${normalizedEnd}::${normalizedStart}`;
  const startCoordinate = coordinateForLocation(startLocation, { lat: 18.52, lng: 73.85 });
  const endCoordinate = coordinateForLocation(endLocation, { lat: 19.07, lng: 72.87 });
  const midpoint = routeMidpoints[directKey] ?? routeMidpoints[reverseKey] ?? {
    label: "Route midpoint",
    lat: Number(((startCoordinate.lat + endCoordinate.lat) / 2).toFixed(3)),
    lng: Number(((startCoordinate.lng + endCoordinate.lng) / 2).toFixed(3)),
  };

  return [
    { label: startLocation, lat: startCoordinate.lat, lng: startCoordinate.lng, elapsedMinutes: 0 },
    { label: midpoint.label, lat: midpoint.lat, lng: midpoint.lng, elapsedMinutes: Math.round(minutes * 0.44) },
    { label: endLocation, lat: endCoordinate.lat, lng: endCoordinate.lng, elapsedMinutes: minutes },
  ];
}

export function calculateTripPlan(startLocation: string, endLocation: string) {
  const distanceKm = estimateTripDistance(startLocation, endLocation);
  const totalTimeMinutes = estimateTripMinutes(distanceKm);
  const deadKilometers = calculateDeadKilometers(startLocation, endLocation);

  return {
    distanceKm,
    totalTimeMinutes,
    deadKilometers,
    routePoints: createRoutePointsForTrip(startLocation, endLocation, totalTimeMinutes),
    estimatedRevenue: Math.round(distanceKm * 48),
  };
}

export function calculateTripUtilization(trip: Pick<Trip, "distanceKm" | "deadKilometers">): number {
  if (trip.distanceKm <= 0) return 0;
  return Math.round(clamp(((trip.distanceKm - trip.deadKilometers) / trip.distanceKm) * 100, 0, 100));
}

export function calculateVehicleHealth(
  vehicle: Vehicle,
  diagnostics: DiagnosticReading[] = [],
  fuelEntries: FuelEntry[] = [],
  repairJobs: RepairJob[] = [],
): VehicleHealthState {
  let risk = vehicle.healthState === "critical" ? 55 : vehicle.healthState === "attention" ? 28 : 8;
  const reading = diagnostics.find((item) => item.vehicleId === vehicle.id);

  if (reading) {
    risk += reading.diagnosticCodes.length * 16;
    if (reading.engineTempCelsius > 94) risk += 12;
    if (reading.batteryVoltage < 12) risk += 12;
  }

  risk += fuelEntries.filter((entry) => entry.vehicleId === vehicle.id && entry.tamperStatus === "suspicious").length * 10;
  risk += repairJobs.filter((job) => job.vehicleId === vehicle.id && job.status !== "resolved").length * 14;

  if (risk >= 58) return "critical";
  if (risk >= 28) return "attention";
  return "healthy";
}

export interface SwapSuggestion {
  vehicle: Vehicle;
  score: number;
  reasons: string[];
  bestReplacement: boolean;
}

export function rankSwapSuggestions(
  targetVehicle: Vehicle,
  vehicles: Vehicle[],
  diagnostics: DiagnosticReading[] = [],
  repairs: RepairJob[] = [],
): SwapSuggestion[] {
  const suggestions = vehicles
    .filter((vehicle) => vehicle.id !== targetVehicle.id && ["free", "idle"].includes(vehicle.status))
    .map((vehicle) => {
      const reasons: string[] = [];
      let score = 40;

      if (vehicle.city === targetVehicle.city) {
        score += 24;
        reasons.push("same city");
      }

      if (vehicle.type === targetVehicle.type) {
        score += 18;
        reasons.push("same vehicle type");
      }

      const health = calculateVehicleHealth(vehicle, diagnostics, [], repairs);
      if (health === "healthy") {
        score += 18;
        reasons.push("healthy diagnostics");
      } else if (health === "attention") {
        score += 6;
        reasons.push("minor attention needed");
      }

      if (vehicle.status === "free") {
        score += 10;
        reasons.push("free now");
      }

      return { vehicle, score: clamp(score, 0, 100), reasons, bestReplacement: false };
    })
    .sort((a, b) => b.score - a.score);

  return suggestions.map((suggestion, index) => ({ ...suggestion, bestReplacement: index === 0 }));
}

export function summarizeWorkshopMetrics(repairJobs: RepairJob[], maintenanceEvents: MaintenanceEvent[]) {
  const openJobs = repairJobs.filter((job) => job.status !== "resolved");
  const upcomingEvents = maintenanceEvents.filter((event) => event.status === "upcoming");
  const overdueEvents = maintenanceEvents.filter((event) => event.status === "overdue");
  const totalOpenCost = openJobs.reduce((total, job) => total + job.cost, 0);

  return {
    openJobs: openJobs.length,
    upcomingEvents: upcomingEvents.length,
    overdueEvents: overdueEvents.length,
    totalOpenCost,
  };
}

function workshopTitleCase(value: string): string {
  return value
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`)
    .join(" ");
}

function daysBetween(startDate: Date, endDate: Date): number {
  const dayMs = 24 * 60 * 60 * 1000;
  return Math.ceil((endDate.getTime() - startDate.getTime()) / dayMs);
}

export function buildMaintenanceSchedule(maintenanceEvents: MaintenanceEvent[], vehicles: Vehicle[], referenceDate = new Date("2026-07-08T00:00:00.000Z")) {
  const vehiclesById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));

  return [...maintenanceEvents]
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .map((event) => {
      const daysUntilDue = daysBetween(referenceDate, new Date(`${event.dueDate}T00:00:00.000Z`));
      return {
        ...event,
        vehicle: vehiclesById.get(event.vehicleId),
        daysUntilDue,
        priority: event.status === "overdue" ? "critical" : daysUntilDue <= 7 ? "warning" : "planned",
      };
    });
}

export function buildRepairTrackingQueue(repairJobs: RepairJob[], vehicles: Vehicle[], referenceDate = new Date("2026-07-08T00:00:00.000Z")) {
  const vehiclesById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const statusProgress: Record<RepairJob["status"], number> = {
    open: 18,
    assigned: 42,
    "in-workshop": 68,
    resolved: 100,
  };
  const nextStep: Record<RepairJob["status"], string> = {
    open: "Assign workshop and approve estimate",
    assigned: "Vehicle drop-off and bay confirmation",
    "in-workshop": "Parts fitment, QA road test, and delivery ETA",
    resolved: "Archive final invoice and release vehicle",
  };

  return [...repairJobs]
    .sort((a, b) => statusProgress[a.status] - statusProgress[b.status] || new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime())
    .map((job) => ({
      ...job,
      vehicle: vehiclesById.get(job.vehicleId),
      ageDays: Math.max(daysBetween(new Date(job.openedAt), referenceDate), 0),
      progressPercent: statusProgress[job.status],
      nextStep: nextStep[job.status],
    }));
}

export function summarizeWorkshopCosts(repairJobs: RepairJob[], maintenanceEvents: MaintenanceEvent[]) {
  const openRepairCost = repairJobs.filter((job) => job.status !== "resolved").reduce((total, job) => total + job.cost, 0);
  const resolvedRepairCost = repairJobs.filter((job) => job.status === "resolved").reduce((total, job) => total + job.cost, 0);
  const scheduledMaintenanceCost = maintenanceEvents.filter((event) => event.status !== "completed").reduce((total, event) => total + event.costEstimate, 0);
  const workshops = new Map<string, { workshopName: string; repairCost: number; scheduledCost: number; total: number }>();

  for (const job of repairJobs) {
    const row = workshops.get(job.workshopName) ?? { workshopName: job.workshopName, repairCost: 0, scheduledCost: 0, total: 0 };
    row.repairCost += job.cost;
    row.total += job.cost;
    workshops.set(job.workshopName, row);
  }

  for (const event of maintenanceEvents) {
    const row = workshops.get(event.workshopName) ?? { workshopName: event.workshopName, repairCost: 0, scheduledCost: 0, total: 0 };
    row.scheduledCost += event.costEstimate;
    row.total += event.costEstimate;
    workshops.set(event.workshopName, row);
  }

  return {
    openRepairCost,
    resolvedRepairCost,
    scheduledMaintenanceCost,
    totalExposure: openRepairCost + scheduledMaintenanceCost,
    byWorkshop: [...workshops.values()].sort((a, b) => b.total - a.total),
  };
}

export function buildWorkshopCalendar(maintenanceEvents: MaintenanceEvent[], repairJobs: RepairJob[]) {
  const rows = [
    ...maintenanceEvents.map((event) => ({
      id: event.id,
      date: event.dueDate,
      type: "maintenance" as const,
      title: `${workshopTitleCase(event.type)} due`,
      workshopName: event.workshopName,
      vehicleId: event.vehicleId,
      status: event.status,
    })),
    ...repairJobs.map((job) => ({
      id: job.id,
      date: job.openedAt.slice(0, 10),
      type: "repair" as const,
      title: job.issueSummary,
      workshopName: job.workshopName,
      vehicleId: job.vehicleId,
      status: job.status,
    })),
  ];

  return rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function rankCityFinancials(cities: CityFinancialSummary[]) {
  return [...cities]
    .map((city) => ({ ...city, profit: city.revenue - city.expenses }))
    .sort((a, b) => b.profit - a.profit)
    .map((city, index) => ({ ...city, rank: index + 1 }));
}

export interface FleetOperationsSummary {
  totalVehicles: number;
  movingVehicles: number;
  workshopVehicles: number;
  availableVehicles: number;
  averageUtilization: number;
  healthyVehicles: number;
  attentionVehicles: number;
  criticalVehicles: number;
}

export function calculateFleetUtilization(vehicles: Vehicle[], liveVehicles: Array<Pick<LiveVehicle, "vehicleId" | "progress">>, trips: Array<Pick<Trip, "vehicleId" | "distanceKm" | "deadKilometers" | "status">>): number {
  if (!vehicles.length) return 0;

  const liveProgressByVehicle = new Map(liveVehicles.map((vehicle) => [vehicle.vehicleId, vehicle.progress]));
  const utilizationScores = vehicles.map((vehicle) => {
    const liveProgress = liveProgressByVehicle.get(vehicle.id);
    if (liveProgress !== undefined) {
      return clamp(Math.round(liveProgress * 100), 0, 100);
    }

    const vehicleTrips = trips.filter((trip) => trip.vehicleId === vehicle.id);
    if (vehicleTrips.length) {
      const averageTripUtilization = vehicleTrips.reduce((total, trip) => total + calculateTripUtilization(trip), 0) / vehicleTrips.length;
      return Math.round(averageTripUtilization);
    }

    if (["free", "idle"].includes(vehicle.status)) return 18;
    if (vehicle.status === "workshop") return 0;
    return 64;
  });

  return Math.round(utilizationScores.reduce((total, utilization) => total + utilization, 0) / utilizationScores.length);
}

export function summarizeFleetOperations(vehicles: Vehicle[], liveVehicles: Array<Pick<LiveVehicle, "vehicleId" | "progress">>, trips: Array<Pick<Trip, "vehicleId" | "distanceKm" | "deadKilometers" | "status">>): FleetOperationsSummary {
  const averageUtilization = calculateFleetUtilization(vehicles, liveVehicles, trips);

  return {
    totalVehicles: vehicles.length,
    movingVehicles: liveVehicles.length,
    workshopVehicles: vehicles.filter((vehicle) => vehicle.status === "workshop").length,
    availableVehicles: vehicles.filter((vehicle) => ["free", "idle"].includes(vehicle.status)).length,
    averageUtilization,
    healthyVehicles: vehicles.filter((vehicle) => vehicle.healthState === "healthy").length,
    attentionVehicles: vehicles.filter((vehicle) => vehicle.healthState === "attention").length,
    criticalVehicles: vehicles.filter((vehicle) => vehicle.healthState === "critical").length,
  };
}

export function summarizeTripAnalytics(trips: Trip[]) {
  const completedTrips = trips.filter((trip) => trip.status === "completed");
  const totalTrips = trips.length || 1;
  const averageDuration = completedTrips.length
    ? Math.round(completedTrips.reduce((total, trip) => total + trip.totalTimeMinutes, 0) / completedTrips.length)
    : 0;
  const averageDistance = completedTrips.length
    ? Math.round(completedTrips.reduce((total, trip) => total + trip.distanceKm, 0) / completedTrips.length)
    : 0;
  const revenue = trips.reduce((total, trip) => total + trip.revenue, 0);
  const deadKilometers = trips.reduce((total, trip) => total + trip.deadKilometers, 0);
  const distanceKm = trips.reduce((total, trip) => total + trip.distanceKm, 0);
  const inProgressTrips = trips.filter((trip) => trip.status === "in-progress").length;

  return {
    averageDuration,
    averageDistance,
    completionRate: Math.round((completedTrips.length / totalTrips) * 100),
    revenue,
    deadKilometers,
    distanceKm,
    inProgressTrips,
    utilization: distanceKm ? Math.round(((distanceKm - deadKilometers) / distanceKm) * 100) : 0,
  };
}

export function rankWorkshopPerformance(workshops: WorkshopPerformance[]) {
  return [...workshops]
    .map((workshop) => ({
      ...workshop,
      score: Math.round(
        clamp(
          workshop.onTimeDeliveryRate * 45 +
            (1 - workshop.repeatRepairRate) * 35 +
            clamp(40 - workshop.averageRepairHours / 2, 0, 20),
          0,
          100,
        ),
      ),
    }))
    .sort((a, b) => b.score - a.score);
}

export function summarizeOwnerProfitability(
  trips: Array<Pick<Trip, "ownerVisible" | "revenue" | "distanceKm" | "deadKilometers" | "status">>,
  driverExpenses: Array<Pick<DriverExpense, "amount" | "approvalStatus" | "reimbursed">>,
  repairJobs: Array<Pick<RepairJob, "cost" | "status">>,
  maintenanceEvents: Array<Pick<MaintenanceEvent, "costEstimate" | "status">>,
  cityFinancials: CityFinancialSummary[] = [],
) {
  const visibleTrips = trips.filter((trip) => trip.ownerVisible);
  const tripRevenue = visibleTrips.reduce((total, trip) => total + trip.revenue, 0);
  const cityRevenue = cityFinancials.reduce((total, city) => total + city.revenue, 0);
  const revenue = Math.max(tripRevenue, cityRevenue);
  const approvedDriverExpenses = driverExpenses
    .filter((expense) => expense.approvalStatus !== "rejected")
    .reduce((total, expense) => total + expense.amount, 0);
  const repairExposure = repairJobs.filter((job) => job.status !== "resolved").reduce((total, job) => total + job.cost, 0);
  const scheduledMaintenance = maintenanceEvents.filter((event) => event.status !== "completed").reduce((total, event) => total + event.costEstimate, 0);
  const cityExpenseBaseline = cityFinancials.reduce((total, city) => total + city.expenses, 0);
  const expenses = Math.max(cityExpenseBaseline, approvedDriverExpenses + repairExposure + scheduledMaintenance);
  const profit = revenue - expenses;
  const completedVisibleTrips = visibleTrips.filter((trip) => trip.status === "completed");
  const averageTripRevenue = completedVisibleTrips.length
    ? Math.round(completedVisibleTrips.reduce((total, trip) => total + trip.revenue, 0) / completedVisibleTrips.length)
    : 0;
  const distanceKm = visibleTrips.reduce((total, trip) => total + trip.distanceKm, 0);
  const deadKilometers = visibleTrips.reduce((total, trip) => total + trip.deadKilometers, 0);

  return {
    revenue,
    expenses,
    profit,
    margin: revenue ? Math.round((profit / revenue) * 100) : 0,
    approvedDriverExpenses,
    repairExposure,
    scheduledMaintenance,
    averageTripRevenue,
    utilization: distanceKm ? Math.round(((distanceKm - deadKilometers) / distanceKm) * 100) : 0,
  };
}

export function buildOwnerExpenseBreakdown(
  driverExpenses: DriverExpense[],
  repairJobs: RepairJob[],
  maintenanceEvents: MaintenanceEvent[],
) {
  const rows = new Map<string, { label: string; amount: number; count: number; source: "driver" | "workshop" | "statutory" }>();

  for (const expense of driverExpenses.filter((item) => item.approvalStatus !== "rejected")) {
    const label = workshopTitleCase(expense.category);
    const row = rows.get(label) ?? { label, amount: 0, count: 0, source: "driver" as const };
    row.amount += expense.amount;
    row.count += 1;
    rows.set(label, row);
  }

  for (const job of repairJobs.filter((item) => item.status !== "resolved")) {
    const row = rows.get("Open repairs") ?? { label: "Open repairs", amount: 0, count: 0, source: "workshop" as const };
    row.amount += job.cost;
    row.count += 1;
    rows.set(row.label, row);
  }

  for (const event of maintenanceEvents.filter((item) => item.status !== "completed")) {
    const label = event.type === "insurance" || event.type === "pollution" || event.type === "renewal" ? "Statutory renewals" : "Scheduled maintenance";
    const row = rows.get(label) ?? { label, amount: 0, count: 0, source: label === "Statutory renewals" ? "statutory" as const : "workshop" as const };
    row.amount += event.costEstimate;
    row.count += 1;
    rows.set(label, row);
  }

  const total = [...rows.values()].reduce((sum, row) => sum + row.amount, 0) || 1;

  return [...rows.values()]
    .sort((a, b) => b.amount - a.amount)
    .map((row, index) => ({ ...row, rank: index + 1, share: Math.round((row.amount / total) * 100) }));
}

export function summarizeOperationalAlerts(alerts: OperationalAlert[]) {
  const sortedAlerts = [...alerts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    total: alerts.length,
    critical: alerts.filter((alert) => alert.severity === "critical").length,
    warning: alerts.filter((alert) => alert.severity === "warning").length,
    info: alerts.filter((alert) => alert.severity === "info").length,
    latest: sortedAlerts[0],
    byType: Object.entries(
      alerts.reduce<Record<OperationalAlert["type"], number>>((groups, alert) => {
        groups[alert.type] = (groups[alert.type] ?? 0) + 1;
        return groups;
      }, {} as Record<OperationalAlert["type"], number>),
    ).map(([type, count]) => ({ type: type as OperationalAlert["type"], count })),
  };
}

export function buildAccessControlMatrix(roles: AccessRolePermission[], auditLogs: AuditLogEntry[]) {
  return roles
    .map((role) => {
      const lastActivity = [...auditLogs]
        .filter((log) => log.actor.toLowerCase().includes(role.role) || log.serviceArea === "access" || role.permissions.some((permission) => permission.startsWith(`${log.serviceArea}:`)))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

      return {
        ...role,
        permissionCount: role.permissions.length,
        lastActivity,
        canManageAccess: role.permissions.includes("access:admin"),
      };
    })
    .sort((a, b) => Number(b.canManageAccess) - Number(a.canManageAccess) || b.permissionCount - a.permissionCount);
}

export function summarizeInsuranceRecords(
  insuranceRecords: InsuranceRecord[],
  vehicles: Vehicle[],
  maintenanceEvents: MaintenanceEvent[],
  referenceDate = new Date("2026-07-08T00:00:00.000Z"),
) {
  const vehiclesById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const rows = [...insuranceRecords]
    .map((record) => {
      const daysUntilExpiry = daysBetween(referenceDate, new Date(`${record.expiresAt}T00:00:00.000Z`));
      const renewalEvent = maintenanceEvents.find((event) => event.vehicleId === record.vehicleId && event.type === "insurance");
      const status = daysUntilExpiry < 0 ? "expired" : daysUntilExpiry <= 15 ? "expiring" : "covered";

      return {
        ...record,
        vehicle: vehiclesById.get(record.vehicleId),
        daysUntilExpiry,
        renewalEvent,
        status,
      };
    })
    .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  return {
    rows,
    totalPolicies: rows.length,
    coveredVehicles: rows.filter((row) => row.status === "covered").length,
    expiringSoon: rows.filter((row) => row.status === "expiring").length,
    filedClaims: rows.filter((row) => row.claimStatus && row.claimStatus !== "none").length,
    coveragePercent: vehicles.length ? Math.round((rows.length / vehicles.length) * 100) : 0,
  };
}
