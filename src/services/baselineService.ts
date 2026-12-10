import type { Circuit, Reading } from '../types/domain';
import { getIstDateParts } from '../data/seedGenerator';

/**
 * Detection Baselines (Operational Monitoring)
 * Kept strictly separate from M&V Counterfactual Baselines.
 */
export function computeDetectionBaselineKw(circuit: Circuit, timestampIso: string): number {
  const { hour, minute, isWeekend } = getIstDateParts(timestampIso);
  const timeDecimal = hour + minute / 60;
  let curve = 0;
  if (timeDecimal >= 8 && timeDecimal <= 18.5) {
    const norm = (timeDecimal - 8) / 10.5;
    curve = Math.max(0.25, Math.sin(norm * Math.PI));
  } else if (timeDecimal > 18.5 && timeDecimal < 19.0) {
    curve = 0.1;
  }
  const weekendMult = isWeekend ? circuit.weekendFactor : 1;
  return Number(
    (
      circuit.expectedNightBaseloadKw +
      (circuit.expectedDaytimeKw - circuit.expectedNightBaseloadKw) * curve * weekendMult
    ).toFixed(2)
  );
}

export function summarizeBaselineVsObserved(readings: Reading[]): {
  observedKwh: number;
  expectedBaselineKwh: number;
  deviationKwh: number;
  validIntervalCount: number;
  missingIntervalCount: number;
} {
  let observedKwh = 0;
  let expectedBaselineKwh = 0;
  let validIntervalCount = 0;
  let missingIntervalCount = 0;

  for (const r of readings) {
    expectedBaselineKwh += r.expectedBaselineKw * 0.25;
    if (r.energyKwh !== null && r.qualityFlag !== 'MISSING' && r.qualityFlag !== 'STALE') {
      observedKwh += r.energyKwh;
      validIntervalCount++;
    } else {
      missingIntervalCount++;
    }
  }

  return {
    observedKwh: Number(observedKwh.toFixed(2)),
    expectedBaselineKwh: Number(expectedBaselineKwh.toFixed(2)),
    deviationKwh: Number((observedKwh - expectedBaselineKwh).toFixed(2)),
    validIntervalCount,
    missingIntervalCount,
  };
}

/**
 * M&V Counterfactual Baseline (Savings Verification)
 * Completely independent from real-time anomaly detection baselines.
 */
export interface CounterfactualInputs {
  unadjustedBaselineKwh: number;
  scheduleAdjustmentKwh: number;
  operatingHoursAdjustmentKwh: number;
  weatherOrOccupancyAdjustmentKwh: number;
  postActionMeasuredEnergyKwh: number;
}

export function computeCounterfactualVerification(inputs: CounterfactualInputs): {
  adjustedCounterfactualBaselineKwh: number;
  savingsKwh: number;
} {
  const adjustedCounterfactualBaselineKwh = Number(
    (
      inputs.unadjustedBaselineKwh +
      inputs.scheduleAdjustmentKwh +
      inputs.operatingHoursAdjustmentKwh +
      inputs.weatherOrOccupancyAdjustmentKwh
    ).toFixed(2)
  );
  const savingsKwh = Number(
    (adjustedCounterfactualBaselineKwh - inputs.postActionMeasuredEnergyKwh).toFixed(2)
  );
  return {
    adjustedCounterfactualBaselineKwh,
    savingsKwh,
  };
}
