export type DataStatus =
  | 'PROPOSED'
  | 'SIMULATED'
  | 'LIVE-METERED'
  | 'DERIVED'
  | 'ESTIMATED'
  | 'VERIFIED';

export type BuildingName =
  | 'Academic Block'
  | 'BSN Block'
  | 'CV Raman Block'
  | 'Architecture Block'
  | 'Silver Jubilee Block';

export type UserRole =
  | 'Viewer'
  | 'Reviewer'
  | 'Action Approver'
  | 'Administrator';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
}

export interface Campus {
  id: string;
  name: string;
  label: string;
  timezone: 'Asia/Kolkata';
  location: string;
  totalBuildings: number;
  dataStatus: DataStatus;
}

export interface Building {
  id: string;
  campusId: string;
  name: BuildingName;
  code: string;
  mainMeterId: string;
  floorCount: number;
  grossAreaSqm: number;
  operatingHours: string;
  schematicPosition: { x: number; y: number; w: number; h: number };
  description: string;
  dataStatus: DataStatus;
}

export interface Floor {
  id: string;
  buildingId: string;
  name: string;
  level: number;
}

export interface Area {
  id: string;
  floorId: string;
  buildingId: string;
  name: string;
  areaType:
    | 'Classroom'
    | 'Laboratory'
    | 'Studio'
    | 'Auditorium'
    | 'Common Area'
    | 'Workshop'
    | 'Utility';
  capacityBand: string;
}

export interface Circuit {
  id: string;
  buildingId: string;
  floorId: string;
  areaId: string;
  name: string;
  category: string;
  meterId: string;
  channelId: string;
  isSharedFeeder: boolean;
  mappingStatus: 'Synthetic Demo Mapping' | 'Shared Feeder' | 'Needs Field Verification';
  ratedCapacityKw: number;
  expectedDaytimeKw: number;
  expectedNightBaseloadKw: number;
  weekendFactor: number;
  notes: string;
  dataStatus: DataStatus;
}

export type MeterHealthStatus = 'Online' | 'Offline' | 'Delayed' | 'Warning';

export interface Meter {
  id: string;
  buildingId: string;
  gatewayId: string;
  name: string;
  kind: 'Main Meter Reference' | 'Submeter';
  modbusAddress: number;
  rs485Bus: string;
  firmwareVersion: string;
  registerMapVersion: string;
  pollingIntervalSec: number;
  healthStatus: MeterHealthStatus;
  lastSeen: string;
  dataStatus: DataStatus;
}

export interface MeterChannel {
  id: string;
  meterId: string;
  buildingId: string;
  circuitId: string;
  channelNumber: number;
  phase: '3-Phase' | 'L1' | 'L2' | 'L3';
  ctRatio: string;
  label: string;
  isMainReference: boolean;
}

export type ReadingQualityFlag =
  | 'VALID'
  | 'MISSING'
  | 'DUPLICATE'
  | 'INVALID_TIMESTAMP'
  | 'STALE'
  | 'OUT_OF_ORDER'
  | 'IMPLAUSIBLE'
  | 'CUMULATIVE_RESET'
  | 'REGISTER_ROLLOVER'
  | 'GATEWAY_DISCONNECTED';

export interface Reading {
  id: string;
  timestamp: string; // ISO in +05:30 Asia/Kolkata
  buildingId: string;
  circuitId: string | null; // null if main meter aggregate
  meterId: string;
  channelId: string;
  activePowerKw: number | null; // null when MISSING or INVALID — never silently 0
  energyKwh: number | null; // 15-min interval kWh
  cumulativeKwh: number | null;
  expectedBaselineKw: number; // Detection baseline for monitoring
  qualityFlag: ReadingQualityFlag;
  isRawImmutable: true;
  derivedCorrectedKwh?: number | null;
  derivedCorrectedKw?: number | null;
  correctionReason?: string;
  scenarioTag?: string; // Stored separately from detection features
  dataStatus: DataStatus;
}

export interface Schedule {
  id: string;
  date: string; // YYYY-MM-DD
  day: string; // Mon, Tue, ...
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  building: BuildingName;
  floor: string;
  room_or_area: string;
  section: string;
  session_type: 'Lecture' | 'Lab' | 'Studio' | 'Seminar' | 'Exam' | 'Maintenance' | 'Event';
  owner_role_optional?: string;
  special_session_flag: boolean;
  approved_override: boolean;
  notes?: string;
}

export interface ScheduleOverride {
  id: string;
  building: BuildingName;
  floor: string;
  room_or_area: string;
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
  approvedBy: string;
  approvedAt: string;
  status: 'Approved' | 'Pending' | 'Expired';
}

export type OccupancyState =
  | 'PRESENT'
  | 'ABSENT'
  | 'COARSE OCCUPANCY BAND'
  | 'UNKNOWN';

export interface OccupancyObservation {
  id: string;
  timestamp: string;
  buildingId: string;
  areaId: string;
  areaName: string;
  state: OccupancyState; // Missing occupancy MUST be UNKNOWN, never EMPTY
  coarseBand?: '0%' | '1-25%' | '26-60%' | '61-100%';
  source: 'Timetable Proxy' | 'Simulated Room Sensor' | 'Unavailable';
  dataStatus: DataStatus;
}

export type AnomalyCategory =
  | 'After-hours persistence'
  | 'Unoccupied-area demand'
  | 'Unexpected demand spikes'
  | 'Continuous base-load drift'
  | 'Schedule mismatch'
  | 'Data-health anomalies';

export type AnomalySeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type AnomalyReviewStatus =
  | 'Unreviewed'
  | 'Under Review'
  | 'Reviewed'
  | 'Dismissed'
  | 'Action Linked';

export interface Anomaly {
  id: string;
  dedupKey: string;
  buildingId: string;
  buildingName: BuildingName;
  circuitId: string;
  circuitName: string;
  meterId: string;
  channelId: string;
  category: AnomalyCategory;
  title: string;
  detectionTimestamp: string;
  timeWindowStart: string;
  timeWindowEnd: string;
  observedDemandKw: number;
  expectedBaselineKw: number;
  deviationKw: number;
  deviationPct: number;
  estimatedExcessKwh: number;
  durationMinutes: number;
  severity: AnomalySeverity;
  confidenceScore: number; // 0-100 evidence completeness
  mappingStatus: string;
  timetableState: 'Scheduled Active' | 'Unscheduled / After-Hours' | 'Approved Override' | 'Unknown';
  occupancyState: OccupancyState;
  meterHealth: MeterHealthStatus;
  sourceStatus: DataStatus;
  reviewStatus: AnomalyReviewStatus;
  possibleExplanations: string[];
  suggestedHumanChecks: string[];
  evidenceReadingIds: string[];
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export type WorkflowStage =
  | 'Alert created'
  | 'Human review'
  | 'Disposition'
  | 'Action approval'
  | 'Assignment'
  | 'Completion'
  | 'Verification'
  | 'Closure';

export type ActionDisposition =
  | 'Valid issue'
  | 'Legitimate operation'
  | 'False alert'
  | 'Needs more information';

export interface ActionHistoryEntry {
  timestamp: string;
  stage: WorkflowStage;
  actor: string;
  role: UserRole;
  summary: string;
}

export type ActionStatus =
  | 'Pending Review'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Awaiting Verification'
  | 'Verified'
  | 'Closed'
  | 'Rejected';

export interface Action {
  id: string;
  anomalyId: string;
  buildingId: string;
  buildingName: BuildingName;
  circuitId: string;
  circuitName: string;
  stage: WorkflowStage;
  priority?: AnomalySeverity;
  disposition?: ActionDisposition;
  dispositionReason?: string;
  recommendedAction: string;
  owner: string;
  status: ActionStatus;
  reviewerName?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  completedAt?: string;
  completionNotes?: string;
  dueDate: string;
  notes: string;
  history: ActionHistoryEntry[];
  dataStatus: DataStatus;
}

export type LedgerStatus =
  | 'Potential'
  | 'Estimated'
  | 'Measured Difference'
  | 'Verified'
  | 'Inconclusive';

export interface Verification {
  id: string;
  actionId: string;
  anomalyId: string;
  buildingId: string;
  circuitId: string;
  measurementBoundary: string;
  baselinePeriodStart: string;
  baselinePeriodEnd: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  unadjustedBaselineKwh: number;
  scheduleAdjustmentKwh: number;
  operatingHoursAdjustmentKwh: number;
  weatherOrOccupancyAdjustmentKwh: number;
  adjustedCounterfactualBaselineKwh: number;
  postActionMeasuredEnergyKwh: number;
  savingsKwh: number; // adjustedCounterfactualBaselineKwh - postActionMeasuredEnergyKwh
  missingDataTreatment: 'Linear Interpolation (Capped 30m)' | 'Excluded Interval' | 'Counterfactual Carryover';
  dataCompletenessPct: number;
  tariffId: string;
  tariffRateInrPerKwh: number;
  emissionFactorId: string;
  emissionFactorKgPerKwh: number;
  costImpactInr: number;
  co2ImpactKg: number;
  methodVersion: string;
  resultStatus: LedgerStatus;
  verifiedAt: string;
  notes: string;
  dataStatus: DataStatus; // Always SIMULATED in demo
}

export interface SavingsPassport {
  id: string; // e.g. PASS-WW-001
  verificationId: string;
  ledgerEntryId: string;
  // Identity
  anomalyId: string;
  building: BuildingName;
  circuit: string;
  meter: string;
  channel: string;
  measurementBoundary: string;
  // Evidence
  sourceReadingCount: number;
  timeWindow: string;
  observedEnergyKwh: number;
  baselineEnergyKwh: number;
  deviationKwh: number;
  scheduleContext: string;
  occupancyContext: OccupancyState;
  dataQualitySummary: string;
  // Decision
  reviewerRole: UserRole;
  reviewTimestamp: string;
  disposition: ActionDisposition;
  severity: AnomalySeverity;
  decisionReason: string;
  // Action
  correctiveAction: string;
  owner: string;
  approvalTimestamp: string;
  completionTimestamp: string;
  actionNotes: string;
  // Measurement and Verification
  baselinePeriod: string;
  reportingPeriod: string;
  adjustedBaselineEnergyKwh: number;
  postActionEnergyKwh: number;
  adjustmentsSummary: string;
  calculationMethod: string;
  resultStatus: LedgerStatus;
  // Financial and Environmental
  tariffVersion: string;
  costImpactInr: number;
  emissionFactorVersion: string;
  co2ImpactKg: number;
  // Audit
  calculationVersion: string;
  sourceReferences: string[];
  reviewerNotes: string;
  statusTransitionHistory: ActionHistoryEntry[];
  dataStatus: DataStatus;
}

export interface LedgerEntry {
  id: string;
  buildingId: string;
  buildingName: BuildingName;
  circuitId: string;
  circuitName: string;
  anomalyId: string;
  actionId?: string;
  verificationId?: string;
  passportId?: string;
  title: string;
  ledgerStatus: LedgerStatus;
  potentialKwh: number;
  estimatedKwh: number;
  measuredDifferenceKwh: number;
  verifiedDemoKwh: number;
  financialImpactInr: number;
  co2ImpactKg: number;
  updatedAt: string;
  dataStatus: DataStatus;
}

export interface Tariff {
  id: string;
  name: string;
  version: string;
  marginalRateInrPerKwh: number;
  effectiveFrom: string;
  currency: 'INR';
  notes: string;
}

export interface EmissionFactor {
  id: string;
  name: string;
  version: string;
  fiscalYear: string;
  kgCo2PerKwh: number;
  source: string;
}

export interface Gateway {
  id: string;
  buildingId: string;
  buildingName: BuildingName;
  deviceIdentity: string;
  hardwareModel: string;
  rs485Port: string;
  protocol: 'Modbus RTU over RS485';
  uplink: 'MQTT / Wi-Fi';
  firmwareVersion: string;
  registerMapVersion: string;
  pollingIntervalSec: number;
  heartbeatStatus: MeterHealthStatus;
  lastSeen: string;
  localBufferUsedPct: number;
  bufferedRecords: number;
  connectedMeterCount: number;
  packetLossPct: number;
  dataStatus: DataStatus;
}

export type NotificationCategory =
  | 'High-Severity Anomaly'
  | 'Unreviewed Alert'
  | 'Pending Approval'
  | 'Overdue Action'
  | 'Meter Offline'
  | 'Missing Telemetry'
  | 'Data Quality'
  | 'Completed Verification';

export interface Notification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  buildingName?: BuildingName;
  timestamp: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  read: boolean;
  targetRoute: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  entityType: 'Anomaly' | 'Action' | 'Verification' | 'Config' | 'Timetable' | 'DemoControl';
  entityId: string;
  action: string;
  details: string;
}

export interface DetectionThresholds {
  afterHoursDeviationPct: number;
  unoccupiedKwThreshold: number;
  spikeZScoreMultiplier: number;
  baseloadDriftPct: number;
  staleDataMinutes: number;
  completenessTargetPct: number;
}

export interface CommercialAssumptions {
  buildingCount: number;
  annualElectricityBillInr: number;
  annualSaasPerBuildingInr: number; // ₹30,000
  performanceFeePct: number; // 20%
  annualPerformanceFeeCapInr: number; // ₹5,00,000
  selectedSavingsRatePct: number; // e.g., 5%
  hardwareAndInstallCostInr?: number; // Optional Year-1 hardware & installation cost
  hardwareAndInstallExclusionNote: string;
}

export type DemoScenarioType =
  | 'after_hours_classroom'
  | 'demand_spike'
  | 'approved_overnight_lab'
  | 'meter_offline'
  | 'missing_occupancy'
  | 'baseload_drift';

export interface SimulationState {
  simulatedNow: string; // Asia/Kolkata ISO string
  isPaused: boolean;
  tickCount: number;
  activeInjections: string[];
}
