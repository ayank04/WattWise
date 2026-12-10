import type { Anomaly, EmissionFactor, Reading, Tariff } from '../types/domain';
import { calculateCo2Kg } from './carbonService';
import { calculateCostInr } from './financialService';

export interface AnomalyExplanation {
  source: 'Simulated Local Fallback' | 'Gemini Backend Proxy';
  headline: string;
  narrative: string;
  evidenceCitations: string[];
  recommendedChecks: string[];
  disclaimer: string;
}

export interface StructuredInvestigationBrief {
  source: 'Simulated Local Fallback';
  whatHappened: string;
  whyFlagged: string;
  supportingEvidence: string[];
  stillUnknown: string[];
  operatorChecks: string[];
  disclaimer: string;
}

/**
 * Produces an evidence-bounded 5-question investigation brief for the Anomaly Console.
 * Never claims an unverified root cause or real-world saving.
 */
export function buildStructuredInvestigationBrief(
  anomaly: Anomaly,
  tariff: Tariff,
  emissionFactor: EmissionFactor
): StructuredInvestigationBrief {
  const estCost = calculateCostInr(anomaly.estimatedExcessKwh, tariff);
  const estCo2 = calculateCo2Kg(anomaly.estimatedExcessKwh, emissionFactor);
  const winStart = anomaly.timeWindowStart.slice(11, 16);
  const winEnd = anomaly.timeWindowEnd.slice(11, 16);

  if (anomaly.category === 'Data-health anomalies') {
    return {
      source: 'Simulated Local Fallback',
      whatHappened: `${anomaly.channelId} on ${anomaly.meterId} (${anomaly.buildingName} — ${anomaly.circuitName}) experienced ${anomaly.durationMinutes} minutes of missing/stale telemetry (${winStart}–${winEnd} IST).`,
      whyFlagged: `Deterministic Data-Health rule detected ${anomaly.evidenceReadingIds.length} consecutive non-VALID intervals. Missing intervals were preserved as NULL (not zero kW) to prevent understating energy consumption.`,
      supportingEvidence: [
        `Meter / Channel: ${anomaly.meterId} / ${anomaly.channelId} (Health: ${anomaly.meterHealth})`,
        `Gap Duration: ${anomaly.durationMinutes} min (${anomaly.evidenceReadingIds.length} intervals)`,
        `Expected Baseline During Gap: ~${anomaly.expectedBaselineKw.toFixed(2)} kW (reference only)`,
      ],
      stillUnknown: [
        'Whether the outage originated at the RS485 meter bus, ESP32 gateway, or campus Wi-Fi/MQTT uplink.',
        `Actual physical load during the telemetry gap (occupancy state: ${anomaly.occupancyState}).`,
      ],
      operatorChecks: anomaly.suggestedHumanChecks,
      disclaimer:
        'SIMULATED LOCAL EXPLANATION — Derived strictly from observed telemetry health flags; physical field inspection required.',
    };
  }

  const stillUnknown: string[] = [
    'Exact physical switch, relay, or equipment state cannot be confirmed from meter telemetry alone.',
  ];
  if (anomaly.occupancyState === 'UNKNOWN') {
    stillUnknown.push('Room/area occupancy during this window is UNKNOWN (sensor/proxy unavailable).');
  }
  if (anomaly.mappingStatus !== 'Confirmed Physical') {
    stillUnknown.push(`Circuit attribution relies on "${anomaly.mappingStatus}" and requires breaker verification.`);
  }
  stillUnknown.push('Whether an unlogged special session or maintenance activity occurred outside the digital timetable.');

  return {
    source: 'Simulated Local Fallback',
    whatHappened: `Between ${winStart} and ${winEnd} IST (${anomaly.durationMinutes} min), ${anomaly.circuitName} in ${anomaly.buildingName} averaged ${anomaly.observedDemandKw.toFixed(
      2
    )} kW against an expected baseline of ${anomaly.expectedBaselineKw.toFixed(2)} kW (+${anomaly.deviationKw.toFixed(
      2
    )} kW / +${anomaly.deviationPct}%).`,
    whyFlagged: `Triggered the deterministic "${anomaly.category}" rule while timetable context was "${anomaly.timetableState}" and occupancy was "${anomaly.occupancyState}".`,
    supportingEvidence: [
      `Observed vs Expected: ${anomaly.observedDemandKw.toFixed(2)} kW vs ${anomaly.expectedBaselineKw.toFixed(2)} kW (${anomaly.evidenceReadingIds.length} intervals)`,
      `Estimated Excess Energy: ${anomaly.estimatedExcessKwh.toFixed(2)} kWh (illustrative ₹${estCost.toFixed(
        2
      )}, ~${estCo2.toFixed(2)} kg CO2)`,
      `Timetable: ${anomaly.timetableState} | Occupancy: ${anomaly.occupancyState} | Meter: ${anomaly.meterHealth}`,
    ],
    stillUnknown,
    operatorChecks: anomaly.suggestedHumanChecks,
    disclaimer:
      'SIMULATED LOCAL EXPLANATION — Evidence-bounded summary; possible causes are hypotheses until confirmed by a human operator.',
  };
}

/**
 * Generates an evidence-bounded explanation strictly from validated Anomaly fields.
 * Never invents measurements, causes, or confirmed savings.
 */
export function generateDeterministicExplanation(
  anomaly: Anomaly,
  tariff: Tariff,
  emissionFactor: EmissionFactor
): AnomalyExplanation {
  const estCost = calculateCostInr(anomaly.estimatedExcessKwh, tariff);
  const estCo2 = calculateCo2Kg(anomaly.estimatedExcessKwh, emissionFactor);

  if (anomaly.category === 'Data-health anomalies') {
    return {
      source: 'Simulated Local Fallback',
      headline: `Telemetry integrity gap on ${anomaly.buildingName} — ${anomaly.circuitName}`,
      narrative:
        `Simulated Explanation: Channel ${anomaly.channelId} on meter ${anomaly.meterId} recorded ` +
        `${anomaly.durationMinutes} minutes of non-valid telemetry (meter health: ${anomaly.meterHealth}). ` +
        `WattWise preserved raw intervals as non-zero missing/stale records so energy consumption is not understated.`,
      evidenceCitations: [
        `Anomaly ID: ${anomaly.id}`,
        `Duration: ${anomaly.durationMinutes} min (${anomaly.evidenceReadingIds.length} intervals)`,
        `Meter / Channel: ${anomaly.meterId} / ${anomaly.channelId}`,
        `Occupancy State: ${anomaly.occupancyState}`,
      ],
      recommendedChecks: anomaly.suggestedHumanChecks,
      disclaimer:
        'SIMULATED LOCAL FALLBACK EXPLANATION — Gemini backend proxy is not connected; no API key is bundled in frontend.',
    };
  }

  const narrative =
    `Simulated Explanation: Between ${anomaly.timeWindowStart.slice(11, 16)} and ${anomaly.timeWindowEnd.slice(
      11,
      16
    )} IST, ${anomaly.circuitName} (${anomaly.buildingName}, ${anomaly.channelId}) averaged ` +
    `${anomaly.observedDemandKw.toFixed(2)} kW against an expected detection baseline of ` +
    `${anomaly.expectedBaselineKw.toFixed(2)} kW (+${anomaly.deviationKw.toFixed(2)} kW / +${
      anomaly.deviationPct
    }%). Timetable context was "${anomaly.timetableState}" with occupancy "${
      anomaly.occupancyState
    }". If sustained across this ${anomaly.durationMinutes}-minute window, excess simulated energy is ~${anomaly.estimatedExcessKwh.toFixed(
      2
    )} kWh (illustrative ₹${estCost.toFixed(2)}, ~${estCo2.toFixed(2)} kg CO2).`;

  return {
    source: 'Simulated Local Fallback',
    headline: `${anomaly.category}: ${anomaly.buildingName} — ${anomaly.circuitName}`,
    narrative,
    evidenceCitations: [
      `Observed vs Baseline: ${anomaly.observedDemandKw.toFixed(2)} kW vs ${anomaly.expectedBaselineKw.toFixed(2)} kW`,
      `Excess Energy (Simulated): ${anomaly.estimatedExcessKwh.toFixed(2)} kWh`,
      `Timetable: ${anomaly.timetableState} | Occupancy: ${anomaly.occupancyState}`,
      `Mapping Status: ${anomaly.mappingStatus} | Confidence: ${anomaly.confidenceScore}%`,
    ],
    recommendedChecks: anomaly.suggestedHumanChecks,
    disclaimer:
      'SIMULATED LOCAL FALLBACK EXPLANATION — Bound strictly to observed anomaly JSON; causes remain hypotheses pending human verification.',
  };
}

/**
 * Optional Gemini server-side proxy boundary (never places API secrets in frontend).
 * Falls back cleanly to deterministic local explanation when no backend endpoint is configured.
 */
export async function requestAiExplanation(
  anomaly: Anomaly,
  tariff: Tariff,
  emissionFactor: EmissionFactor,
  backendEndpoint?: string
): Promise<AnomalyExplanation> {
  if (!backendEndpoint) {
    return generateDeterministicExplanation(anomaly, tariff, emissionFactor);
  }
  try {
    const res = await fetch(backendEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anomaly }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as Partial<AnomalyExplanation>;
    if (!payload.narrative) throw new Error('Empty proxy response');
    return {
      source: 'Gemini Backend Proxy',
      headline: payload.headline ?? anomaly.title,
      narrative: payload.narrative,
      evidenceCitations: payload.evidenceCitations ?? [],
      recommendedChecks: payload.recommendedChecks ?? anomaly.suggestedHumanChecks,
      disclaimer:
        'Generated via server-side Gemini proxy from structured anomaly JSON; operator verification required.',
    };
  } catch {
    return generateDeterministicExplanation(anomaly, tariff, emissionFactor);
  }
}

export interface DemoForecastPoint {
  label: string;
  predictedKwh: number;
  lowerBandKwh: number;
  upperBandKwh: number;
  estimatedCostInr: number;
  estimatedCo2Kg: number;
}

export function buildDemoXgboostForecast(
  readings: Reading[],
  tariff: Tariff,
  emissionFactor: EmissionFactor,
  buildingIdFilter?: string
): {
  points: DemoForecastPoint[];
  totalForecastKwh: number;
  totalForecastCostInr: number;
  totalForecastCo2Kg: number;
} {
  const filtered = readings.filter(
    (r) =>
      r.circuitId !== null &&
      r.energyKwh !== null &&
      (!buildingIdFilter || buildingIdFilter === 'ALL' || r.buildingId === buildingIdFilter)
  );
  const dailyTotals = new Map<string, number>();
  for (const r of filtered) {
    const d = r.timestamp.slice(0, 10);
    dailyTotals.set(d, (dailyTotals.get(d) ?? 0) + (r.energyKwh ?? 0));
  }
  const vals = Array.from(dailyTotals.values());
  const avgDaily = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 1200;

  const horizonDates = [
    '2026-12-09 (Wed)',
    '2026-12-10 (Thu)',
    '2026-12-11 (Fri)',
    '2026-12-12 (Sat)',
    '2026-12-13 (Sun)',
    '2026-12-14 (Mon)',
    '2026-12-15 (Tue)',
  ];
  const dayFactors = [1.02, 1.01, 0.98, 0.42, 0.36, 1.04, 1.03];

  const points: DemoForecastPoint[] = horizonDates.map((label, idx) => {
    const pred = Number((avgDaily * dayFactors[idx]).toFixed(1));
    return {
      label,
      predictedKwh: pred,
      lowerBandKwh: Number((pred * 0.92).toFixed(1)),
      upperBandKwh: Number((pred * 1.08).toFixed(1)),
      estimatedCostInr: calculateCostInr(pred, tariff),
      estimatedCo2Kg: calculateCo2Kg(pred, emissionFactor),
    };
  });

  const totalForecastKwh = Number(
    points.reduce((s, p) => s + p.predictedKwh, 0).toFixed(1)
  );
  return {
    points,
    totalForecastKwh,
    totalForecastCostInr: calculateCostInr(totalForecastKwh, tariff),
    totalForecastCo2Kg: calculateCo2Kg(totalForecastKwh, emissionFactor),
  };
}

export interface DemoIsolationForestScore {
  anomalyId: string;
  buildingName: string;
  circuitName: string;
  demoScore: number; // -1 to 0 style converted to 0..1 risk index
  band: 'High Risk' | 'Moderate' | 'Borderline';
  primaryFeatureDriver: string;
}

export function buildDemoIsolationForestScores(
  anomalies: Anomaly[]
): DemoIsolationForestScore[] {
  return anomalies.slice(0, 8).map((a) => {
    const raw = Math.min(
      0.99,
      Math.max(0.35, 0.45 + Math.min(a.deviationPct, 300) / 600 + (a.occupancyState === 'ABSENT' ? 0.14 : 0))
    );
    const demoScore = Number(raw.toFixed(2));
    return {
      anomalyId: a.id,
      buildingName: a.buildingName,
      circuitName: a.circuitName,
      demoScore,
      band: demoScore >= 0.78 ? 'High Risk' : demoScore >= 0.58 ? 'Moderate' : 'Borderline',
      primaryFeatureDriver:
        a.category === 'Data-health anomalies'
          ? 'Interval completeness / null streak'
          : `Deviation +${a.deviationPct}% vs time-of-day baseline (${a.occupancyState})`,
    };
  });
}
