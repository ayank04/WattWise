import type {
  Action,
  Anomaly,
  Circuit,
  EmissionFactor,
  LedgerEntry,
  LedgerStatus,
  SavingsPassport,
  Tariff,
  UserRole,
  Verification,
} from '../types/domain';
import { computeCounterfactualVerification } from './baselineService';
import { calculateCo2Kg } from './carbonService';
import { calculateCostInr } from './financialService';
import { formatIstIso } from '../data/seedGenerator';

export interface RunVerificationParams {
  action: Action;
  anomaly?: Anomaly;
  circuit?: Circuit;
  baselinePeriodStart: string;
  baselinePeriodEnd: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  unadjustedBaselineKwh: number;
  scheduleAdjustmentKwh: number;
  operatingHoursAdjustmentKwh: number;
  weatherOrOccupancyAdjustmentKwh: number;
  postActionMeasuredEnergyKwh: number;
  missingDataTreatment: Verification['missingDataTreatment'];
  dataCompletenessPct: number;
  tariff: Tariff;
  emissionFactor: EmissionFactor;
  notes: string;
  reviewerRole: UserRole;
  nowIso?: string;
}

export function runCounterfactualVerification(params: RunVerificationParams): {
  verification: Verification;
  passport: SavingsPassport;
  ledgerEntry: LedgerEntry;
} {
  const now = params.nowIso ?? formatIstIso(Date.now());
  const { adjustedCounterfactualBaselineKwh, savingsKwh } = computeCounterfactualVerification({
    unadjustedBaselineKwh: params.unadjustedBaselineKwh,
    scheduleAdjustmentKwh: params.scheduleAdjustmentKwh,
    operatingHoursAdjustmentKwh: params.operatingHoursAdjustmentKwh,
    weatherOrOccupancyAdjustmentKwh: params.weatherOrOccupancyAdjustmentKwh,
    postActionMeasuredEnergyKwh: params.postActionMeasuredEnergyKwh,
  });

  const costImpactInr = calculateCostInr(Math.max(0, savingsKwh), params.tariff);
  const co2ImpactKg = calculateCo2Kg(Math.max(0, savingsKwh), params.emissionFactor);

  let resultStatus: LedgerStatus = 'Verified';
  if (params.dataCompletenessPct < 85) {
    resultStatus = 'Inconclusive';
  } else if (savingsKwh <= 0) {
    resultStatus = 'Measured Difference';
  }

  const verId = `VER-WW-${Math.floor(100 + Math.random() * 899)}`;
  const ledgerId = `LDG-WW-${Math.floor(100 + Math.random() * 899)}`;
  const passId = `PASS-WW-${Math.floor(100 + Math.random() * 899)}`;

  const boundary = params.circuit
    ? `${params.action.buildingName} — ${params.circuit.name} (${params.circuit.channelId})`
    : `${params.action.buildingName} — ${params.action.circuitName}`;

  const verification: Verification = {
    id: verId,
    actionId: params.action.id,
    anomalyId: params.action.anomalyId,
    buildingId: params.action.buildingId,
    circuitId: params.action.circuitId,
    measurementBoundary: boundary,
    baselinePeriodStart: params.baselinePeriodStart,
    baselinePeriodEnd: params.baselinePeriodEnd,
    reportingPeriodStart: params.reportingPeriodStart,
    reportingPeriodEnd: params.reportingPeriodEnd,
    unadjustedBaselineKwh: params.unadjustedBaselineKwh,
    scheduleAdjustmentKwh: params.scheduleAdjustmentKwh,
    operatingHoursAdjustmentKwh: params.operatingHoursAdjustmentKwh,
    weatherOrOccupancyAdjustmentKwh: params.weatherOrOccupancyAdjustmentKwh,
    adjustedCounterfactualBaselineKwh,
    postActionMeasuredEnergyKwh: params.postActionMeasuredEnergyKwh,
    savingsKwh,
    missingDataTreatment: params.missingDataTreatment,
    dataCompletenessPct: params.dataCompletenessPct,
    tariffId: params.tariff.id,
    tariffRateInrPerKwh: params.tariff.marginalRateInrPerKwh,
    emissionFactorId: params.emissionFactor.id,
    emissionFactorKgPerKwh: params.emissionFactor.kgCo2PerKwh,
    costImpactInr,
    co2ImpactKg,
    methodVersion: 'WW-MV-COUNTERFACTUAL-v1.0',
    resultStatus,
    verifiedAt: now,
    notes: `${params.notes} [SIMULATED DEMO VERIFICATION]`.trim(),
    dataStatus: 'SIMULATED',
  };

  const passport: SavingsPassport = {
    id: passId,
    verificationId: verId,
    ledgerEntryId: ledgerId,
    anomalyId: params.action.anomalyId,
    building: params.action.buildingName,
    circuit: params.action.circuitName,
    meter: params.circuit?.meterId ?? params.anomaly?.meterId ?? 'MTR-SIM',
    channel: params.circuit?.channelId ?? params.anomaly?.channelId ?? 'CH-SIM',
    measurementBoundary: boundary,
    sourceReadingCount: params.anomaly?.evidenceReadingIds.length ?? 8,
    timeWindow: `${params.reportingPeriodStart.slice(11, 16)} – ${params.reportingPeriodEnd.slice(11, 16)} IST`,
    observedEnergyKwh: params.postActionMeasuredEnergyKwh,
    baselineEnergyKwh: adjustedCounterfactualBaselineKwh,
    deviationKwh: savingsKwh,
    scheduleContext: params.anomaly?.timetableState ?? 'Unscheduled / After-Hours',
    occupancyContext: params.anomaly?.occupancyState ?? 'UNKNOWN',
    dataQualitySummary: `${params.dataCompletenessPct}% completeness (${params.missingDataTreatment})`,
    reviewerRole: params.reviewerRole,
    reviewTimestamp: params.action.createdAt,
    disposition: params.action.disposition ?? 'Valid issue',
    severity: params.anomaly?.severity ?? 'Medium',
    decisionReason: params.action.dispositionReason ?? 'Operator-confirmed energy waste window.',
    correctiveAction: params.action.recommendedAction,
    owner: params.action.owner,
    approvalTimestamp: params.action.approvedAt ?? now,
    completionTimestamp: params.action.completedAt ?? now,
    actionNotes: params.action.notes,
    baselinePeriod: `${params.baselinePeriodStart.slice(0, 16).replace('T', ' ')} – ${params.baselinePeriodEnd.slice(11, 16)} IST`,
    reportingPeriod: `${params.reportingPeriodStart.slice(0, 16).replace('T', ' ')} – ${params.reportingPeriodEnd.slice(11, 16)} IST`,
    adjustedBaselineEnergyKwh: adjustedCounterfactualBaselineKwh,
    postActionEnergyKwh: params.postActionMeasuredEnergyKwh,
    adjustmentsSummary: `Schedule: ${params.scheduleAdjustmentKwh} kWh; Operating hours: ${params.operatingHoursAdjustmentKwh} kWh; Occupancy/Weather: ${params.weatherOrOccupancyAdjustmentKwh} kWh`,
    calculationMethod: 'Adjusted Counterfactual Baseline − Post-Action Measured Energy (WW-MV-COUNTERFACTUAL-v1.0)',
    resultStatus,
    tariffVersion: params.tariff.version,
    costImpactInr,
    emissionFactorVersion: `${params.emissionFactor.version} (${params.emissionFactor.fiscalYear})`,
    co2ImpactKg,
    calculationVersion: 'WW-MV-CALC-1.0.0',
    sourceReferences: [
      params.action.anomalyId,
      params.action.id,
      verId,
      ...(params.anomaly?.evidenceReadingIds.slice(0, 3) ?? []),
    ],
    reviewerNotes: params.notes || 'Simulated demonstration verification — not a confirmed physical saving.',
    statusTransitionHistory: [
      ...params.action.history,
      {
        timestamp: now,
        stage: 'Verification',
        actor: 'WattWise M&V Engine',
        role: params.reviewerRole,
        summary: `Verification ${resultStatus}: ${savingsKwh.toFixed(2)} kWh difference (₹${costImpactInr.toFixed(
          2
        )}, ${co2ImpactKg.toFixed(2)} kg CO2) — SIMULATED.`,
      },
    ],
    dataStatus: 'SIMULATED',
  };

  const ledgerEntry: LedgerEntry = {
    id: ledgerId,
    buildingId: params.action.buildingId,
    buildingName: params.action.buildingName,
    circuitId: params.action.circuitId,
    circuitName: params.action.circuitName,
    anomalyId: params.action.anomalyId,
    actionId: params.action.id,
    verificationId: verId,
    passportId: passId,
    title: `${params.action.buildingName} — ${params.action.circuitName} (${resultStatus})`,
    ledgerStatus: resultStatus,
    potentialKwh: params.anomaly?.estimatedExcessKwh ?? Math.max(0, savingsKwh),
    estimatedKwh: adjustedCounterfactualBaselineKwh,
    measuredDifferenceKwh: savingsKwh,
    verifiedDemoKwh: resultStatus === 'Verified' ? Math.max(0, savingsKwh) : 0,
    financialImpactInr: costImpactInr,
    co2ImpactKg,
    updatedAt: now,
    dataStatus: 'SIMULATED',
  };

  return { verification, passport, ledgerEntry };
}
