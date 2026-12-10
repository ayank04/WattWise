import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildDeterministicSeed,
  formatIstIso,
  type SeedDataset,
} from '../data/seedGenerator';
import type {
  Action,
  ActionDisposition,
  Anomaly,
  AnomalyReviewStatus,
  Area,
  AuditEvent,
  Building,
  Campus,
  Circuit,
  CommercialAssumptions,
  DemoScenarioType,
  DetectionThresholds,
  EmissionFactor,
  Floor,
  Gateway,
  LedgerEntry,
  Meter,
  MeterChannel,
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
import {
  detectAnomalies,
  type AnomalyReviewPatch,
} from '../services/anomalyService';
import {
  analyzeDataQuality,
  type DataQualityOverview,
} from '../services/dataQualityService';
import {
  buildAuditEvent,
  createActionFromAnomaly,
  getRolePermissions,
  validateActionTransition,
  type RolePermissions,
} from '../services/actionService';
import {
  runCounterfactualVerification,
  type RunVerificationParams,
} from '../services/verificationService';
import {
  buildScenarioInjection,
  generateNextTickReadings,
} from '../services/readingService';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
  type PersistedDemoState,
} from '../services/demoDataService';

interface WattWiseContextValue {
  campus: Campus;
  buildings: Building[];
  floors: Floor[];
  areas: Area[];
  circuits: Circuit[];
  meters: Meter[];
  channels: MeterChannel[];
  gateways: Gateway[];
  readings: Reading[];
  schedules: Schedule[];
  overrides: ScheduleOverride[];
  occupancy: OccupancyObservation[];
  tariff: Tariff;
  emissionFactor: EmissionFactor;
  thresholds: DetectionThresholds;
  commercialAssumptions: CommercialAssumptions;
  users: User[];
  currentRole: UserRole;
  currentActorName: string;
  permissions: RolePermissions;
  anomalies: Anomaly[];
  dataQuality: DataQualityOverview;
  actions: Action[];
  verifications: Verification[];
  passports: SavingsPassport[];
  ledger: LedgerEntry[];
  notifications: Notification[];
  auditEvents: AuditEvent[];
  simulation: SimulationState;
  selectedPassportId: string | null;
  setSelectedPassportId: (id: string | null) => void;
  globalBuildingId: string;
  setGlobalBuildingId: (id: string) => void;
  globalDateRangeDays: number | 'ALL';
  setGlobalDateRangeDays: (days: number | 'ALL') => void;
  presentationOpen: boolean;
  setPresentationOpen: (open: boolean) => void;
  presentationStep: number;
  setPresentationStep: (step: number) => void;
  setCurrentRole: (role: UserRole) => void;
  reviewAnomaly: (
    anomaly: Anomaly,
    reviewStatus: AnomalyReviewStatus,
    notes?: string
  ) => void;
  createAction: (params: {
    anomaly: Anomaly;
    disposition: ActionDisposition;
    dispositionReason: string;
    recommendedAction: string;
    owner: string;
    notes: string;
    dueDate?: string;
  }) => Action;
  transitionAction: (
    actionId: string,
    targetStatus: Action['status'],
    notes?: string
  ) => void;
  executeVerification: (
    params: Omit<RunVerificationParams, 'tariff' | 'emissionFactor' | 'reviewerRole' | 'nowIso'>
  ) => void;
  addSchedules: (records: Schedule[]) => void;
  addOverride: (override: Omit<ScheduleOverride, 'id' | 'approvedAt'>) => void;
  updateCampus: (campus: Campus) => void;
  updateBuilding: (building: Building) => void;
  updateCircuit: (circuit: Circuit) => void;
  addFloor: (buildingId: string, name: string) => void;
  addArea: (buildingId: string, floorId: string, name: string, areaType: Area['areaType']) => void;
  updateTariff: (tariff: Tariff) => void;
  updateEmissionFactor: (ef: EmissionFactor) => void;
  updateThresholds: (thresholds: DetectionThresholds) => void;
  updateCommercialAssumptions: (ca: CommercialAssumptions) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  injectDemoScenario: (scenario: DemoScenarioType, buildingId: string) => string;
  simulateCorrectiveActionDemo: () => string;
  fastForwardTime: (minutes: number) => void;
  togglePauseSimulation: () => void;
  resetDemo: () => void;
}

const WattWiseContext = createContext<WattWiseContextValue | null>(null);

function createInitialState(seed: SeedDataset, persisted: PersistedDemoState | null) {
  return {
    currentRole: persisted?.currentRole ?? ('Administrator' as UserRole),
    campus: persisted?.campus ?? seed.campus,
    buildings: persisted?.buildings ?? seed.buildings,
    floors: seed.floors,
    areas: seed.areas,
    circuits: persisted?.circuits ?? seed.circuits,
    meters: persisted?.meters ?? seed.meters,
    channels: seed.channels,
    gateways: persisted?.gateways ?? seed.gateways,
    extraReadings: persisted?.extraReadings ?? [],
    schedules: persisted?.schedules ?? seed.schedules,
    overrides: persisted?.overrides ?? seed.overrides,
    occupancy: persisted?.occupancy ?? seed.occupancy,
    tariff: persisted?.tariff ?? seed.tariff,
    emissionFactor: persisted?.emissionFactor ?? seed.emissionFactor,
    thresholds: persisted?.thresholds ?? seed.thresholds,
    commercialAssumptions: persisted?.commercialAssumptions ?? seed.commercialAssumptions,
    users: persisted?.users ?? seed.users,
    reviewPatches: (persisted?.reviewPatches ?? {}) as Record<string, AnomalyReviewPatch>,
    actions: persisted?.actions ?? seed.initialActions,
    verifications: persisted?.verifications ?? seed.initialVerifications,
    passports: persisted?.passports ?? seed.initialPassports,
    ledger: persisted?.ledger ?? seed.initialLedger,
    notifications: persisted?.notifications ?? seed.initialNotifications,
    auditEvents: persisted?.auditEvents ?? seed.initialAuditEvents,
    simulation: persisted?.simulation ?? seed.initialSimulation,
  };
}

export const WattWiseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const seed = useMemo(() => buildDeterministicSeed(), []);
  const [state, setState] = useState(() => createInitialState(seed, loadPersistedState()));
  const [selectedPassportId, setSelectedPassportId] = useState<string | null>(null);
  const [globalBuildingId, setGlobalBuildingId] = useState<string>('ALL');
  const [globalDateRangeDays, setGlobalDateRangeDays] = useState<number | 'ALL'>(7);
  const [presentationOpen, setPresentationOpen] = useState<boolean>(false);
  const [presentationStep, setPresentationStep] = useState<number>(0);

  // Persist mutable state to LocalStorage (debounced to avoid blocking interactive frames)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      savePersistedState({
        currentRole: state.currentRole,
        campus: state.campus,
        buildings: state.buildings,
        circuits: state.circuits,
        meters: state.meters,
        gateways: state.gateways,
        extraReadings: state.extraReadings.slice(-400),
        schedules: state.schedules,
        overrides: state.overrides,
        occupancy: state.occupancy,
        tariff: state.tariff,
        emissionFactor: state.emissionFactor,
        thresholds: state.thresholds,
        commercialAssumptions: state.commercialAssumptions,
        users: state.users,
        reviewPatches: state.reviewPatches,
        actions: state.actions,
        verifications: state.verifications,
        passports: state.passports,
        ledger: state.ledger,
        notifications: state.notifications,
        auditEvents: state.auditEvents.slice(-150),
        simulation: state.simulation,
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Live simulation tick when unpaused
  useEffect(() => {
    if (state.simulation.isPaused) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        const nextMs = Date.parse(prev.simulation.simulatedNow) + 15 * 60 * 1000;
        const nextIso = formatIstIso(nextMs);
        const offlineBuildings = new Set(
          prev.gateways.filter((g) => g.heartbeatStatus === 'Offline').map((g) => g.buildingId)
        );
        const tickReadings = generateNextTickReadings(
          nextIso,
          prev.circuits,
          offlineBuildings,
          prev.simulation.tickCount + 1
        );
        return {
          ...prev,
          extraReadings: [...prev.extraReadings, ...tickReadings],
          simulation: {
            ...prev.simulation,
            simulatedNow: nextIso,
            tickCount: prev.simulation.tickCount + 1,
          },
        };
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [state.simulation.isPaused]);

  const currentActorName = useMemo(() => {
    const matched = state.users.find((u) => u.role === state.currentRole);
    return matched ? matched.name : `${state.currentRole} User`;
  }, [state.users, state.currentRole]);

  const permissions = useMemo(
    () => getRolePermissions(state.currentRole),
    [state.currentRole]
  );

  // Merge base 7-day readings + persisted extraReadings (extraReadings override same circuit+timestamp)
  const readings = useMemo(() => {
    if (state.extraReadings.length === 0) return seed.baseReadings;
    const map = new Map<string, Reading>();
    for (const r of seed.baseReadings) {
      map.set(`${r.circuitId ?? 'MAIN'}|${r.timestamp}`, r);
    }
    for (const r of state.extraReadings) {
      map.set(`${r.circuitId ?? 'MAIN'}|${r.timestamp}`, r);
    }
    return Array.from(map.values()).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }, [seed.baseReadings, state.extraReadings]);

  const anomalies = useMemo(
    () =>
      detectAnomalies({
        readings,
        buildings: state.buildings,
        circuits: state.circuits,
        meters: state.meters,
        schedules: state.schedules,
        overrides: state.overrides,
        occupancy: state.occupancy,
        thresholds: state.thresholds,
        existingReviewPatches: state.reviewPatches,
      }),
    [
      readings,
      state.buildings,
      state.circuits,
      state.meters,
      state.schedules,
      state.overrides,
      state.occupancy,
      state.thresholds,
      state.reviewPatches,
    ]
  );

  const dataQuality = useMemo(
    () =>
      analyzeDataQuality(
        readings,
        state.circuits,
        state.buildings,
        state.meters,
        state.gateways,
        state.thresholds
      ),
    [readings, state.circuits, state.buildings, state.meters, state.gateways, state.thresholds]
  );

  const value: WattWiseContextValue = useMemo(() => ({
    campus: state.campus,
    buildings: state.buildings,
    floors: state.floors,
    areas: state.areas,
    circuits: state.circuits,
    meters: state.meters,
    channels: state.channels,
    gateways: state.gateways,
    readings,
    schedules: state.schedules,
    overrides: state.overrides,
    occupancy: state.occupancy,
    tariff: state.tariff,
    emissionFactor: state.emissionFactor,
    thresholds: state.thresholds,
    commercialAssumptions: state.commercialAssumptions,
    users: state.users,
    currentRole: state.currentRole,
    currentActorName,
    permissions,
    anomalies,
    dataQuality,
    actions: state.actions,
    verifications: state.verifications,
    passports: state.passports,
    ledger: state.ledger,
    notifications: state.notifications,
    auditEvents: state.auditEvents,
    simulation: state.simulation,
    selectedPassportId,
    setSelectedPassportId,
    globalBuildingId,
    setGlobalBuildingId,
    globalDateRangeDays,
    setGlobalDateRangeDays,
    presentationOpen,
    setPresentationOpen,
    presentationStep,
    setPresentationStep,

    setCurrentRole: (role) => {
      setState((prev) => ({
        ...prev,
        currentRole: role,
        auditEvents: [
          buildAuditEvent(
            'Demo Switcher',
            role,
            'Config',
            'ROLE-SWITCH',
            'Switched Demo Role',
            `Active demo persona switched to ${role}.`,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
    },

    reviewAnomaly: (anomaly, reviewStatus, notes) => {
      setState((prev) => ({
        ...prev,
        reviewPatches: {
          ...prev.reviewPatches,
          [anomaly.dedupKey]: {
            reviewStatus,
            reviewedBy: currentActorName,
            reviewedAt: prev.simulation.simulatedNow,
            reviewNotes: notes,
          },
        },
        auditEvents: [
          buildAuditEvent(
            currentActorName,
            prev.currentRole,
            'Anomaly',
            anomaly.id,
            `Anomaly marked ${reviewStatus}`,
            notes || `${anomaly.category} in ${anomaly.buildingName} reviewed.`,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
    },

    createAction: (params) => {
      const action = createActionFromAnomaly({
        ...params,
        actorName: currentActorName,
        actorRole: state.currentRole,
        nowIso: state.simulation.simulatedNow,
      });
      setState((prev) => ({
        ...prev,
        actions: [action, ...prev.actions],
        reviewPatches: {
          ...prev.reviewPatches,
          [params.anomaly.dedupKey]: {
            reviewStatus: 'Action Linked',
            reviewedBy: currentActorName,
            reviewedAt: prev.simulation.simulatedNow,
            reviewNotes: params.dispositionReason,
          },
        },
        ledger: [
          {
            id: `LDG-ACT-${action.id}`,
            buildingId: params.anomaly.buildingId,
            buildingName: params.anomaly.buildingName,
            circuitId: params.anomaly.circuitId,
            circuitName: params.anomaly.circuitName,
            anomalyId: params.anomaly.id,
            actionId: action.id,
            title: `${params.anomaly.buildingName} — ${params.anomaly.circuitName} (${params.disposition})`,
            ledgerStatus: params.disposition === 'Valid issue' ? 'Estimated' : 'Inconclusive',
            potentialKwh: params.anomaly.estimatedExcessKwh,
            estimatedKwh:
              params.disposition === 'Valid issue' ? params.anomaly.estimatedExcessKwh : 0,
            measuredDifferenceKwh: 0,
            verifiedDemoKwh: 0,
            financialImpactInr:
              params.disposition === 'Valid issue'
                ? Number(
                    (
                      params.anomaly.estimatedExcessKwh *
                      prev.tariff.marginalRateInrPerKwh
                    ).toFixed(2)
                  )
                : 0,
            co2ImpactKg:
              params.disposition === 'Valid issue'
                ? Number(
                    (
                      params.anomaly.estimatedExcessKwh *
                      prev.emissionFactor.kgCo2PerKwh
                    ).toFixed(2)
                  )
                : 0,
            updatedAt: prev.simulation.simulatedNow,
            dataStatus: 'SIMULATED',
          },
          ...prev.ledger,
        ],
        notifications: [
          {
            id: `NTF-ACT-${Date.now()}`,
            category: 'Pending Approval',
            title: `Action Approval Needed: ${action.id}`,
            message: `${params.anomaly.buildingName} — ${params.recommendedAction}`,
            buildingName: params.anomaly.buildingName,
            timestamp: prev.simulation.simulatedNow,
            severity: 'warning',
            read: false,
            targetRoute: '/actions',
          },
          ...prev.notifications,
        ],
        auditEvents: [
          buildAuditEvent(
            currentActorName,
            prev.currentRole,
            'Action',
            action.id,
            'Action Created from Anomaly',
            `Created from ${params.anomaly.id} (${params.disposition}) assigned to ${params.owner}.`,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
      return action;
    },

    transitionAction: (actionId, targetStatus, notes) => {
      setState((prev) => {
        const target = prev.actions.find((a) => a.id === actionId);
        if (!target) return prev;
        const rolePerms = getRolePermissions(prev.currentRole);
        const check = validateActionTransition(target, targetStatus, rolePerms);
        if (!check.allowed) return prev;

        const now = prev.simulation.simulatedNow;
        const stageMap: Record<Action['status'], Action['stage']> = {
          'Pending Review': 'Human review',
          'Awaiting Approval': 'Action approval',
          Approved: 'Assignment',
          Assigned: 'Assignment',
          'In Progress': 'Assignment',
          Completed: 'Completion',
          'Awaiting Verification': 'Verification',
          Verified: 'Verification',
          Closed: 'Closure',
          Rejected: 'Closure',
        };
        const isApproval = targetStatus === 'Approved' || targetStatus === 'Assigned';
        const updatedActions = prev.actions.map((a) => {
          if (a.id !== actionId) return a;
          const nextHistory = [
            ...a.history,
            {
              timestamp: now,
              stage: stageMap[targetStatus],
              actor: currentActorName,
              role: prev.currentRole,
              summary: notes?.trim()
                ? `${targetStatus}: ${notes.trim()}`
                : `Transitioned to ${targetStatus}.`,
            },
          ];
          return {
            ...a,
            status: targetStatus,
            stage: stageMap[targetStatus],
            reviewerName:
              targetStatus === 'Awaiting Approval' ? a.reviewerName ?? currentActorName : a.reviewerName,
            reviewedAt: targetStatus === 'Awaiting Approval' ? a.reviewedAt ?? now : a.reviewedAt,
            approvedBy: isApproval ? currentActorName : a.approvedBy,
            approvedAt: isApproval ? now : a.approvedAt,
            completedAt: targetStatus === 'Completed' ? now : a.completedAt,
            completionNotes:
              targetStatus === 'Completed'
                ? notes?.trim() || a.completionNotes || 'Field intervention executed and documented.'
                : a.completionNotes,
            updatedAt: now,
            notes: notes?.trim()
              ? `${a.notes ? a.notes + '\n' : ''}${notes.trim()}`
              : a.notes,
            history: nextHistory,
          };
        });
        return {
          ...prev,
          actions: updatedActions,
          auditEvents: [
            buildAuditEvent(
              currentActorName,
              prev.currentRole,
              'Action',
              actionId,
              `Action ${targetStatus}`,
              notes?.trim() || `Status changed to ${targetStatus}.`,
              now
            ),
            ...prev.auditEvents,
          ],
        };
      });
    },

    executeVerification: (params) => {
      setState((prev) => {
        const { verification, passport, ledgerEntry } = runCounterfactualVerification({
          ...params,
          tariff: prev.tariff,
          emissionFactor: prev.emissionFactor,
          reviewerRole: prev.currentRole,
          nowIso: prev.simulation.simulatedNow,
        });
        const updatedActions = prev.actions.map((a) =>
          a.id === params.action.id
            ? {
                ...a,
                status: 'Verified' as const,
                stage: 'Verification' as const,
                updatedAt: prev.simulation.simulatedNow,
                history: passport.statusTransitionHistory,
              }
            : a
        );
        const existingIdx = prev.ledger.findIndex(
          (l) => l.actionId === params.action.id || l.anomalyId === params.action.anomalyId
        );
        const nextLedger =
          existingIdx >= 0
            ? prev.ledger.map((l, idx) => (idx === existingIdx ? ledgerEntry : l))
            : [ledgerEntry, ...prev.ledger];

        return {
          ...prev,
          actions: updatedActions,
          verifications: [verification, ...prev.verifications],
          passports: [passport, ...prev.passports],
          ledger: nextLedger,
          notifications: [
            {
              id: `NTF-VER-${Date.now()}`,
              category: 'Completed Verification',
              title: `Verification Recorded: ${passport.id}`,
              message: `${params.action.buildingName} — ${verification.savingsKwh.toFixed(
                1
              )} kWh difference (₹${verification.costImpactInr.toFixed(0)}) [SIMULATED].`,
              buildingName: params.action.buildingName,
              timestamp: prev.simulation.simulatedNow,
              severity: 'success',
              read: false,
              targetRoute: '/ledger',
            },
            ...prev.notifications,
          ],
          auditEvents: [
            buildAuditEvent(
              currentActorName,
              prev.currentRole,
              'Verification',
              verification.id,
              'M&V Verification Recorded',
              `Computed ${verification.savingsKwh} kWh difference (₹${verification.costImpactInr}, ${verification.co2ImpactKg} kg CO2) — SIMULATED.`,
              prev.simulation.simulatedNow
            ),
            ...prev.auditEvents,
          ],
        };
      });
    },

    addSchedules: (records) => {
      setState((prev) => ({
        ...prev,
        schedules: [...records, ...prev.schedules],
        auditEvents: [
          buildAuditEvent(
            currentActorName,
            prev.currentRole,
            'Timetable',
            `IMP-${records.length}`,
            'Imported Timetable Records',
            `Added ${records.length} validated timetable records.`,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
    },

    addOverride: (override) => {
      setState((prev) => ({
        ...prev,
        overrides: [
          {
            ...override,
            id: `OVR-${Date.now()}`,
            approvedAt: prev.simulation.simulatedNow,
          },
          ...prev.overrides,
        ],
        auditEvents: [
          buildAuditEvent(
            currentActorName,
            prev.currentRole,
            'Timetable',
            `OVR-${override.building}`,
            'Added Schedule Override',
            `${override.building} (${override.date} ${override.start_time}-${override.end_time}): ${override.reason}`,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
    },

    updateCampus: (campus) => setState((p) => ({ ...p, campus })),
    updateBuilding: (building) =>
      setState((p) => ({
        ...p,
        buildings: p.buildings.map((b) => (b.id === building.id ? building : b)),
      })),
    updateCircuit: (circuit) =>
      setState((p) => ({
        ...p,
        circuits: p.circuits.map((c) => (c.id === circuit.id ? circuit : c)),
      })),
    addFloor: (buildingId, name) =>
      setState((p) => ({
        ...p,
        floors: [
          ...p.floors,
          {
            id: `FLR-CUSTOM-${Date.now()}`,
            buildingId,
            name,
            level: p.floors.filter((f) => f.buildingId === buildingId).length,
          },
        ],
      })),
    addArea: (buildingId, floorId, name, areaType) =>
      setState((p) => ({
        ...p,
        areas: [
          ...p.areas,
          {
            id: `AREA-CUSTOM-${Date.now()}`,
            buildingId,
            floorId,
            name,
            areaType,
            capacityBand: '30-80',
          },
        ],
      })),
    updateTariff: (tariff) => setState((p) => ({ ...p, tariff })),
    updateEmissionFactor: (emissionFactor) => setState((p) => ({ ...p, emissionFactor })),
    updateThresholds: (thresholds) => setState((p) => ({ ...p, thresholds })),
    updateCommercialAssumptions: (commercialAssumptions) =>
      setState((p) => ({ ...p, commercialAssumptions })),
    updateUserRole: (userId, role) =>
      setState((p) => ({
        ...p,
        users: p.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      })),

    toggleNotificationRead: (id) =>
      setState((p) => ({
        ...p,
        notifications: p.notifications.map((n) => (n.id === id ? { ...n, read: !n.read } : n)),
      })),

    markAllNotificationsRead: () =>
      setState((p) => ({
        ...p,
        notifications: p.notifications.map((n) => ({ ...n, read: true })),
      })),

    injectDemoScenario: (scenario, buildingId) => {
      const building = state.buildings.find((b) => b.id === buildingId) ?? state.buildings[0];
      const result = buildScenarioInjection({
        scenario,
        building,
        circuits: state.circuits,
        simulatedNow: state.simulation.simulatedNow,
      });

      setState((prev) => ({
        ...prev,
        extraReadings: [...prev.extraReadings, ...result.readings],
        overrides: result.override ? [result.override, ...prev.overrides] : prev.overrides,
        occupancy: result.occupancy ? [result.occupancy, ...prev.occupancy] : prev.occupancy,
        gateways: result.meterOffline
          ? prev.gateways.map((g) =>
              g.buildingId === building.id
                ? {
                    ...g,
                    heartbeatStatus: 'Offline',
                    bufferedRecords: g.bufferedRecords + 32,
                    localBufferUsedPct: Math.min(95, g.localBufferUsedPct + 18),
                  }
                : g
            )
          : prev.gateways,
        meters: result.meterOffline
          ? prev.meters.map((m) =>
              m.buildingId === building.id && m.kind === 'Submeter'
                ? { ...m, healthStatus: 'Offline' }
                : m
            )
          : prev.meters,
        notifications: [
          {
            id: `NTF-DEMO-${Date.now()}`,
            category: result.meterOffline
              ? 'Meter Offline'
              : scenario === 'missing_occupancy'
                ? 'Data Quality'
                : 'High-Severity Anomaly',
            title: `Demo Event: ${building.name}`,
            message: result.label,
            buildingName: building.name,
            timestamp: prev.simulation.simulatedNow,
            severity: result.meterOffline ? 'critical' : 'warning',
            read: false,
            targetRoute: result.meterOffline ? '/hardware' : '/anomalies',
          },
          ...prev.notifications,
        ],
        simulation: {
          ...prev.simulation,
          activeInjections: [result.label, ...prev.simulation.activeInjections.slice(0, 9)],
        },
        auditEvents: [
          buildAuditEvent(
            'Demo Control Centre',
            prev.currentRole,
            'DemoControl',
            scenario,
            'Scenario Injected',
            result.label,
            prev.simulation.simulatedNow
          ),
          ...prev.auditEvents,
        ],
      }));
      return result.label;
    },

    simulateCorrectiveActionDemo: () => {
      const targetAction =
        state.actions.find((a) => a.status !== 'Verified' && a.status !== 'Closed') ??
        state.actions[0];
      const matchingAnomaly = anomalies.find((a) => a.id === targetAction?.anomalyId);
      if (!targetAction) return 'No open action available to verify.';

      const circuit = state.circuits.find((c) => c.id === targetAction.circuitId);
      const { verification, passport, ledgerEntry } = runCounterfactualVerification({
        action: {
          ...targetAction,
          status: 'Completed',
          completedAt: state.simulation.simulatedNow,
        },
        anomaly: matchingAnomaly,
        circuit,
        baselinePeriodStart: '2026-12-07T00:00:00+05:30',
        baselinePeriodEnd: '2026-12-07T05:30:00+05:30',
        reportingPeriodStart: '2026-12-08T00:00:00+05:30',
        reportingPeriodEnd: '2026-12-08T05:30:00+05:30',
        unadjustedBaselineKwh: 34.5,
        scheduleAdjustmentKwh: -1.5,
        operatingHoursAdjustmentKwh: 0,
        weatherOrOccupancyAdjustmentKwh: 0,
        postActionMeasuredEnergyKwh: 11.2,
        missingDataTreatment: 'Linear Interpolation (Capped 30m)',
        dataCompletenessPct: 99.1,
        tariff: state.tariff,
        emissionFactor: state.emissionFactor,
        notes: 'Triggered via Demo Control Centre corrective action simulation.',
        reviewerRole: state.currentRole,
        nowIso: state.simulation.simulatedNow,
      });

      setState((prev) => ({
        ...prev,
        actions: prev.actions.map((a) =>
          a.id === targetAction.id
            ? {
                ...a,
                status: 'Verified',
                stage: 'Verification',
                completedAt: prev.simulation.simulatedNow,
                history: passport.statusTransitionHistory,
              }
            : a
        ),
        verifications: [verification, ...prev.verifications],
        passports: [passport, ...prev.passports],
        ledger: [
          ledgerEntry,
          ...prev.ledger.filter((l) => l.actionId !== targetAction.id),
        ],
        notifications: [
          {
            id: `NTF-SIMACT-${Date.now()}`,
            category: 'Completed Verification',
            title: `Corrective Action Verified (${passport.id})`,
            message: `${targetAction.buildingName}: ${verification.savingsKwh} kWh difference (₹${verification.costImpactInr}) [SIMULATED].`,
            buildingName: targetAction.buildingName,
            timestamp: prev.simulation.simulatedNow,
            severity: 'success',
            read: false,
            targetRoute: '/ledger',
          },
          ...prev.notifications,
        ],
      }));
      return `Verified simulated corrective action ${targetAction.id} → ${passport.id} (${verification.savingsKwh} kWh, ₹${verification.costImpactInr}).`;
    },

    fastForwardTime: (minutes) => {
      setState((prev) => {
        const steps = Math.max(1, Math.round(minutes / 15));
        let curMs = Date.parse(prev.simulation.simulatedNow);
        const offlineBuildings = new Set(
          prev.gateways.filter((g) => g.heartbeatStatus === 'Offline').map((g) => g.buildingId)
        );
        const appended: Reading[] = [];
        for (let s = 0; s < steps; s++) {
          curMs += 15 * 60 * 1000;
          const iso = formatIstIso(curMs);
          appended.push(
            ...generateNextTickReadings(
              iso,
              prev.circuits,
              offlineBuildings,
              prev.simulation.tickCount + s + 1
            )
          );
        }
        return {
          ...prev,
          extraReadings: [...prev.extraReadings, ...appended],
          simulation: {
            ...prev.simulation,
            simulatedNow: formatIstIso(curMs),
            tickCount: prev.simulation.tickCount + steps,
          },
        };
      });
    },

    togglePauseSimulation: () => {
      setState((prev) => ({
        ...prev,
        simulation: {
          ...prev.simulation,
          isPaused: !prev.simulation.isPaused,
        },
      }));
    },

    resetDemo: () => {
      clearPersistedState();
      setSelectedPassportId(null);
      setState(createInitialState(seed, null));
    },
  }), [
    state,
    seed,
    currentActorName,
    permissions,
    readings,
    anomalies,
    dataQuality,
    selectedPassportId,
    globalBuildingId,
    globalDateRangeDays,
    presentationOpen,
    presentationStep,
  ]);

  return <WattWiseContext.Provider value={value}>{children}</WattWiseContext.Provider>;
};

export function useWattWise(): WattWiseContextValue {
  const ctx = useContext(WattWiseContext);
  if (!ctx) throw new Error('useWattWise must be used within WattWiseProvider');
  return ctx;
}
