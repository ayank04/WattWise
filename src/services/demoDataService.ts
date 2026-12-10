import type {
  Action,
  AuditEvent,
  Building,
  Campus,
  Circuit,
  CommercialAssumptions,
  DetectionThresholds,
  EmissionFactor,
  Gateway,
  LedgerEntry,
  Meter,
  Notification,
  OccupancyObservation,
  Reading,
  SavingsPassport,
  Schedule,
  ScheduleOverride,
  SimulationState,
  Tariff,
  User,
  UserRole,
  Verification,
} from '../types/domain';
import type { AnomalyReviewPatch } from './anomalyService';

const STORAGE_KEY = 'wattwise_demo_state_v1';

export interface PersistedDemoState {
  currentRole: UserRole;
  campus: Campus;
  buildings: Building[];
  circuits: Circuit[];
  meters: Meter[];
  gateways: Gateway[];
  extraReadings: Reading[];
  schedules: Schedule[];
  overrides: ScheduleOverride[];
  occupancy: OccupancyObservation[];
  tariff: Tariff;
  emissionFactor: EmissionFactor;
  thresholds: DetectionThresholds;
  commercialAssumptions: CommercialAssumptions;
  users: User[];
  reviewPatches: Record<string, AnomalyReviewPatch>;
  actions: Action[];
  verifications: Verification[];
  passports: SavingsPassport[];
  ledger: LedgerEntry[];
  notifications: Notification[];
  auditEvents: AuditEvent[];
  simulation: SimulationState;
}

export function loadPersistedState(): PersistedDemoState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedDemoState;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedDemoState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly in demo mode
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
