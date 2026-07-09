import { calculateDeadKilometers, createRoutePointsForTrip, estimateTripDistance, estimateTripMinutes } from "./calculations";
import { DEMO_STORAGE_KEY, createSeedState } from "./seed";
import type {
  AssistantMessage,
  AssistantMessageCreateInput,
  Driver,
  DriverCreateInput,
  DriverExpense,
  DriverExpenseCreateInput,
  Id,
  LetzRydDemoState,
  RepairReport,
  RepairReportCreateInput,
  Trip,
  TripCreateInput,
} from "./types";

export { DEMO_STORAGE_KEY } from "./seed";

export type RepositoryResult<T> = Promise<T>;
export type RepositoryListener = (state: LetzRydDemoState) => void;

const isBrowser = typeof window !== "undefined" && typeof window.localStorage !== "undefined";
const listeners = new Set<RepositoryListener>();
let memoryState: LetzRydDemoState | null = null;
let lastRecoveryReason: string | null = null;

function cloneState(state: LetzRydDemoState): LetzRydDemoState {
  return structuredClone(state);
}

function createId(prefix: string): Id {
  const randomId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${randomId}`;
}

function isDemoState(value: unknown): value is LetzRydDemoState {
  if (!value || typeof value !== "object") return false;
  const maybeState = value as Partial<Record<keyof LetzRydDemoState, unknown>>;

  return (
    maybeState.version === 1 &&
    Array.isArray(maybeState.drivers) &&
    Array.isArray(maybeState.vehicles) &&
    Array.isArray(maybeState.trips) &&
    Array.isArray(maybeState.driverExpenses) &&
    Array.isArray(maybeState.repairReports)
  );
}

function readStateFromStorage(): LetzRydDemoState | null {
  if (!isBrowser) return null;

  try {
    const rawState = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!rawState) return null;

    const parsedState: unknown = JSON.parse(rawState);
    if (!isDemoState(parsedState)) {
      lastRecoveryReason = "Stored workspace data used an unsupported schema and was reset.";
      return null;
    }

    return parsedState;
  } catch {
    lastRecoveryReason = "Stored workspace data could not be read and was reset.";
    return null;
  }
}

function writeStateToStorage(state: LetzRydDemoState): void {
  if (!isBrowser) return;

  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    lastRecoveryReason = "Workspace data could not be saved in this browser session.";
  }
}

function notify(state: LetzRydDemoState): void {
  listeners.forEach((listener) => listener(cloneState(state)));
}

function hydrateState(): LetzRydDemoState {
  if (memoryState) return memoryState;

  const storedState = readStateFromStorage();
  memoryState = storedState ?? createSeedState();

  if (!storedState) {
    writeStateToStorage(memoryState);
  }

  return memoryState;
}

function saveState(nextState: LetzRydDemoState): LetzRydDemoState {
  memoryState = cloneState(nextState);
  writeStateToStorage(memoryState);
  notify(memoryState);
  return memoryState;
}

function updateState(updater: (state: LetzRydDemoState) => LetzRydDemoState): LetzRydDemoState {
  const currentState = cloneState(hydrateState());
  return saveState(updater(currentState));
}

function sortByNewest<T extends { createdAt: string }>(records: T[]): T[] {
  return [...records].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export interface ApiShapedRepository<TCreate, TRecord extends { id: Id }> {
  list(): RepositoryResult<TRecord[]>;
  create(input: TCreate): RepositoryResult<TRecord>;
  update(id: Id, patch: Partial<TRecord>): RepositoryResult<TRecord>;
}

function createCollectionRepository<TCreate, TRecord extends { id: Id }, TCollectionName extends keyof LetzRydDemoState & string = keyof LetzRydDemoState & string>(
  collectionName: TCollectionName,
  createRecord: (input: TCreate, state: LetzRydDemoState) => TRecord,
): ApiShapedRepository<TCreate, TRecord> {
  const readCollection = (state: LetzRydDemoState): TRecord[] => state[collectionName] as unknown as TRecord[];

  return {
    async list() {
      return [...readCollection(hydrateState())];
    },
    async create(input) {
      let createdRecord: TRecord | undefined;
      updateState((state) => {
        createdRecord = createRecord(input, state);
        return { ...state, [collectionName]: [createdRecord, ...readCollection(state)] };
      });

      if (!createdRecord) {
        throw new Error(`Record could not be created in ${collectionName}.`);
      }

      return createdRecord;
    },
    async update(id, patch) {
      let updatedRecord: TRecord | undefined;
      updateState((state) => {
        const records = readCollection(state);
        return {
          ...state,
          [collectionName]: records.map((record) => {
            if (record.id !== id) return record;
            updatedRecord = { ...record, ...patch, id };
            return updatedRecord;
          }),
        };
      });

      if (!updatedRecord) {
        throw new Error(`Record ${id} was not found in ${collectionName}.`);
      }

      return updatedRecord;
    },
  };
}

export const driversRepository = createCollectionRepository<DriverCreateInput, Driver>("drivers", (input) => ({
  id: createId("drv"),
  name: input.name,
  contactNumber: input.contactNumber,
  licenseNumber: input.licenseNumber,
  photoName: input.photoName,
  assignedVehicleId: input.assignedVehicleId,
  joiningDate: input.joiningDate,
  attendance: "present",
  complaints: 0,
  cancellations: 0,
  accidents: 0,
  challans: 0,
  idleHours: 0,
  tripsCompleted: 0,
  revenueGenerated: 0,
}));

export const driverExpensesRepository = createCollectionRepository<DriverExpenseCreateInput, DriverExpense>("driverExpenses", (input) => ({
  id: createId("expense"),
  driverId: input.driverId,
  amount: input.amount,
  category: input.category,
  receiptName: input.receiptName,
  approvalStatus: "pending",
  reimbursed: false,
  createdAt: new Date().toISOString(),
}));

export const tripsRepository = createCollectionRepository<TripCreateInput, Trip>("trips", (input) => {
  const distanceKm = input.distanceKm ?? estimateTripDistance(input.startLocation, input.endLocation);

  return {
    id: createId("trip"),
    ownerVisible: input.ownerVisible ?? true,
    driverId: input.driverId,
    vehicleId: input.vehicleId,
    startLocation: input.startLocation,
    endLocation: input.endLocation,
    deadKilometers: calculateDeadKilometers(input.startLocation, input.endLocation),
    totalTimeMinutes: input.totalTimeMinutes ?? estimateTripMinutes(distanceKm),
    distanceKm,
    status: input.status ?? "planned",
    routePoints: createRoutePointsForTrip(input.startLocation, input.endLocation, input.totalTimeMinutes ?? estimateTripMinutes(distanceKm)),
    revenue: input.revenue ?? Math.round(distanceKm * 48),
    createdAt: new Date().toISOString(),
  };
});

export const repairReportsRepository = createCollectionRepository<RepairReportCreateInput, RepairReport>("repairReports", (input) => ({
  id: createId("report"),
  driverId: input.driverId,
  vehicleId: input.vehicleId,
  description: input.description,
  photoNames: input.photoNames ?? [],
  status: "open",
  createdAt: new Date().toISOString(),
}));

export const assistantMessagesRepository = createCollectionRepository<AssistantMessageCreateInput, AssistantMessage>("assistantMessages", (input) => ({
  id: createId("asst"),
  role: input.role,
  text: input.text,
  source: input.source,
  strategy: input.strategy,
  createdAt: new Date().toISOString(),
  spoken: input.spoken ?? false,
}));

export function getDemoState(): LetzRydDemoState {
  return cloneState(hydrateState());
}

export async function loadDemoState(): RepositoryResult<LetzRydDemoState> {
  return getDemoState();
}

export function resetDemoState(): LetzRydDemoState {
  lastRecoveryReason = null;
  return saveState(createSeedState());
}

/** Wipes only the assistant messages from state, leaving everything else intact. */
export function clearAssistantMessages(): void {
  updateState((state) => ({ ...state, assistantMessages: [] }));
}

export function subscribeToDemoState(listener: RepositoryListener): () => void {
  listeners.add(listener);
  listener(getDemoState());

  return () => listeners.delete(listener);
}

export function getRepositoryRecoveryReason(): string | null {
  return lastRecoveryReason;
}

export async function listDrivers(): RepositoryResult<Driver[]> {
  return driversRepository.list();
}

export async function createDriver(input: DriverCreateInput): RepositoryResult<Driver> {
  return driversRepository.create(input);
}

export async function updateDriver(id: Id, patch: Partial<Driver>): RepositoryResult<Driver> {
  return driversRepository.update(id, patch);
}

export async function listDriverExpenses(driverId?: Id): RepositoryResult<DriverExpense[]> {
  const expenses = await driverExpensesRepository.list();
  const filteredExpenses = driverId ? expenses.filter((expense) => expense.driverId === driverId) : expenses;
  return sortByNewest(filteredExpenses);
}

export async function createDriverExpense(input: DriverExpenseCreateInput): RepositoryResult<DriverExpense> {
  return driverExpensesRepository.create(input);
}

export async function updateDriverExpense(id: Id, patch: Partial<DriverExpense>): RepositoryResult<DriverExpense> {
  return driverExpensesRepository.update(id, patch);
}

export async function listTrips(options: { ownerVisible?: boolean; driverId?: Id } = {}): RepositoryResult<Trip[]> {
  const trips = await tripsRepository.list();
  return sortByNewest(
    trips.filter((trip) => {
      if (options.ownerVisible !== undefined && trip.ownerVisible !== options.ownerVisible) return false;
      if (options.driverId && trip.driverId !== options.driverId) return false;
      return true;
    }),
  );
}

export async function createTrip(input: TripCreateInput): RepositoryResult<Trip> {
  return tripsRepository.create(input);
}

export async function updateTrip(id: Id, patch: Partial<Trip>): RepositoryResult<Trip> {
  return tripsRepository.update(id, patch);
}

export async function listRepairReports(driverId?: Id): RepositoryResult<RepairReport[]> {
  const reports = await repairReportsRepository.list();
  const filteredReports = driverId ? reports.filter((report) => report.driverId === driverId) : reports;
  return sortByNewest(filteredReports);
}

export async function createRepairReport(input: RepairReportCreateInput): RepositoryResult<RepairReport> {
  return repairReportsRepository.create(input);
}

export async function updateRepairReport(id: Id, patch: Partial<RepairReport>): RepositoryResult<RepairReport> {
  return repairReportsRepository.update(id, patch);
}

export async function listAssistantMessages(): RepositoryResult<AssistantMessage[]> {
  return sortByNewest(await assistantMessagesRepository.list()).reverse();
}

export async function createAssistantMessage(input: AssistantMessageCreateInput): RepositoryResult<AssistantMessage> {
  return assistantMessagesRepository.create(input);
}
