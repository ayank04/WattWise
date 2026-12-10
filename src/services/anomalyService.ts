import type {
  Anomaly,
  AnomalyReviewStatus,
  AnomalySeverity,
  Building,
  Circuit,
  DetectionThresholds,
  Meter,
  OccupancyObservation,
  Reading,
  Schedule,
  ScheduleOverride,
} from '../types/domain';
import { getIstDateParts } from '../data/seedGenerator';
import { resolveOccupancyState, resolveTimetableState } from './contextService';

export interface AnomalyReviewPatch {
  reviewStatus: AnomalyReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

/**
 * Deterministic rules-based anomaly detector.
 * Uses deduplication keys so re-renders never spawn duplicate alerts.
 * Note: scenarioTag on readings is NEVER read as a detection feature.
 */
export function detectAnomalies(params: {
  readings: Reading[];
  buildings: Building[];
  circuits: Circuit[];
  meters: Meter[];
  schedules: Schedule[];
  overrides: ScheduleOverride[];
  occupancy: OccupancyObservation[];
  thresholds: DetectionThresholds;
  existingReviewPatches?: Record<string, AnomalyReviewPatch>;
}): Anomaly[] {
  const {
    readings,
    buildings,
    circuits,
    meters,
    schedules,
    overrides,
    occupancy,
    thresholds,
    existingReviewPatches = {},
  } = params;

  const buildingMap = new Map(buildings.map((b) => [b.id, b]));
  const meterMap = new Map(meters.map((m) => [m.id, m]));

  const byCircuit = new Map<string, Reading[]>();
  for (const r of readings) {
    if (!r.circuitId) continue;
    const arr = byCircuit.get(r.circuitId);
    if (arr) arr.push(r);
    else byCircuit.set(r.circuitId, [r]);
  }

  const anomaliesByDedup = new Map<string, Anomaly>();

  const registerAnomaly = (candidate: Anomaly) => {
    const patch = existingReviewPatches[candidate.dedupKey];
    const merged: Anomaly = patch
      ? {
          ...candidate,
          reviewStatus: patch.reviewStatus,
          reviewedBy: patch.reviewedBy,
          reviewedAt: patch.reviewedAt,
          reviewNotes: patch.reviewNotes,
        }
      : candidate;

    // Keep latest/highest-impact record for same dedupKey
    if (!anomaliesByDedup.has(merged.dedupKey)) {
      anomaliesByDedup.set(merged.dedupKey, merged);
    }
  };

  for (const circuit of circuits) {
    const building = buildingMap.get(circuit.buildingId);
    const meter = meterMap.get(circuit.meterId);
    if (!building) continue;

    const list = (byCircuit.get(circuit.id) ?? []).slice().sort((a, b) =>
      a.timestamp.localeCompare(b.timestamp)
    );
    if (list.length === 0) continue;

    // Group contiguous anomaly runs per day & rule
    // Rule 1 & 5: After-hours persistence / Schedule mismatch
    let afterHoursRun: Reading[] = [];
    const flushAfterHoursRun = () => {
      if (afterHoursRun.length < 3) {
        afterHoursRun = [];
        return;
      }
      const first = afterHoursRun[0];
      const last = afterHoursRun[afterHoursRun.length - 1];
      const avgObs =
        afterHoursRun.reduce((s, r) => s + (r.activePowerKw ?? 0), 0) / afterHoursRun.length;
      const avgBase =
        afterHoursRun.reduce((s, r) => s + r.expectedBaselineKw, 0) / afterHoursRun.length;
      const devKw = Number((avgObs - avgBase).toFixed(2));
      const devPct = avgBase > 0 ? Math.round((devKw / avgBase) * 100) : 100;
      const excessKwh = Number(
        afterHoursRun
          .reduce(
            (s, r) =>
              s + Math.max(0, ((r.activePowerKw ?? 0) - r.expectedBaselineKw) * 0.25),
            0
          )
          .toFixed(2)
      );
      const { dateStr } = getIstDateParts(first.timestamp);
      const timetableState = resolveTimetableState(
        building.name,
        first.timestamp,
        schedules,
        overrides
      );
      const occState = resolveOccupancyState(
        building.id,
        circuit.areaId,
        first.timestamp,
        occupancy,
        timetableState
      );

      // Distinguish Schedule mismatch (high auditorium/event/lab load) vs After-hours persistence
      const isScheduleMismatch =
        circuit.category === 'Auditorium' ||
        avgObs >= 15 ||
        (occState === 'UNKNOWN' && avgObs > circuit.expectedDaytimeKw * 0.7);

      const category: Anomaly['category'] = isScheduleMismatch
        ? 'Schedule mismatch'
        : 'After-hours persistence';

      const dedupKey = `${circuit.id}-${category}-${dateStr}`;
      const severity: AnomalySeverity =
        excessKwh >= 25 || devPct >= 300
          ? 'High'
          : excessKwh >= 5
            ? 'Medium'
            : 'Low';

      registerAnomaly({
        id: `ANM-${building.code}-${circuit.id.slice(-2)}-${dateStr.replace(/-/g, '')}-${
          isScheduleMismatch ? 'SM' : 'AH'
        }`,
        dedupKey,
        buildingId: building.id,
        buildingName: building.name,
        circuitId: circuit.id,
        circuitName: circuit.name,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        category,
        title: isScheduleMismatch
          ? `Unscheduled high load on ${circuit.name}`
          : `After-hours energy persistence on ${circuit.name}`,
        detectionTimestamp: last.timestamp,
        timeWindowStart: first.timestamp,
        timeWindowEnd: last.timestamp,
        observedDemandKw: Number(avgObs.toFixed(2)),
        expectedBaselineKw: Number(avgBase.toFixed(2)),
        deviationKw: devKw,
        deviationPct: devPct,
        estimatedExcessKwh: excessKwh,
        durationMinutes: afterHoursRun.length * 15,
        severity,
        confidenceScore: occState === 'UNKNOWN' ? 76 : 91,
        mappingStatus: circuit.mappingStatus,
        timetableState,
        occupancyState: occState,
        meterHealth: meter?.healthStatus ?? 'Online',
        sourceStatus: 'SIMULATED',
        reviewStatus: 'Unreviewed',
        possibleExplanations: isScheduleMismatch
          ? [
              'Event or session running without timetable entry or approved override.',
              'AV / stage or heavy equipment left energized post-event.',
              'Timetable feed may be missing a special evening booking.',
            ]
          : [
              'Manual switches or sub-distribution MCBs left energized after evening lockup.',
              'Security sweep missed wing or faulty timer relay.',
            ],
        suggestedHumanChecks: [
          'Verify physical space status with floor security / facility supervisor.',
          'Check whether an unlogged special session or maintenance override occurred.',
          'Inspect manual switches or time-clock settings (no remote auto-cutoff).',
        ],
        evidenceReadingIds: afterHoursRun.map((r) => r.id),
      });
      afterHoursRun = [];
    };

    for (const r of list) {
      const { hour } = getIstDateParts(r.timestamp);
      const timetableState = resolveTimetableState(
        building.name,
        r.timestamp,
        schedules,
        overrides
      );
      const isNightEvening = hour >= 19 || hour < 6;
      if (
        r.activePowerKw !== null &&
        r.qualityFlag === 'VALID' &&
        isNightEvening &&
        timetableState === 'Unscheduled / After-Hours' &&
        r.activePowerKw > r.expectedBaselineKw * (1 + thresholds.afterHoursDeviationPct / 100) &&
        r.activePowerKw - r.expectedBaselineKw >= 1.5
      ) {
        afterHoursRun.push(r);
      } else {
        flushAfterHoursRun();
      }
    }
    flushAfterHoursRun();

    // Rule 2: Unoccupied-area demand (daytime when ABSENT & unscheduled)
    let unoccRun: Reading[] = [];
    const flushUnocc = () => {
      if (unoccRun.length < 3) {
        unoccRun = [];
        return;
      }
      const first = unoccRun[0];
      const last = unoccRun[unoccRun.length - 1];
      const avgObs = unoccRun.reduce((s, r) => s + (r.activePowerKw ?? 0), 0) / unoccRun.length;
      const avgBase =
        unoccRun.reduce((s, r) => s + r.expectedBaselineKw, 0) / unoccRun.length;
      const excessKwh = Number(
        unoccRun
          .reduce(
            (s, r) =>
              s + Math.max(0, ((r.activePowerKw ?? 0) - Math.min(r.expectedBaselineKw, 1.5)) * 0.25),
            0
          )
          .toFixed(2)
      );
      const { dateStr } = getIstDateParts(first.timestamp);
      const dedupKey = `${circuit.id}-Unoccupied-area demand-${dateStr}`;
      registerAnomaly({
        id: `ANM-${building.code}-${circuit.id.slice(-2)}-${dateStr.replace(/-/g, '')}-UA`,
        dedupKey,
        buildingId: building.id,
        buildingName: building.name,
        circuitId: circuit.id,
        circuitName: circuit.name,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        category: 'Unoccupied-area demand',
        title: `Daytime draw during ABSENT occupancy on ${circuit.name}`,
        detectionTimestamp: last.timestamp,
        timeWindowStart: first.timestamp,
        timeWindowEnd: last.timestamp,
        observedDemandKw: Number(avgObs.toFixed(2)),
        expectedBaselineKw: Number(avgBase.toFixed(2)),
        deviationKw: Number((avgObs - avgBase).toFixed(2)),
        deviationPct: avgBase > 0 ? Math.round(((avgObs - avgBase) / avgBase) * 100) : 80,
        estimatedExcessKwh: excessKwh,
        durationMinutes: unoccRun.length * 15,
        severity: excessKwh >= 10 ? 'Medium' : 'Low',
        confidenceScore: 88,
        mappingStatus: circuit.mappingStatus,
        timetableState: 'Unscheduled / After-Hours',
        occupancyState: 'ABSENT',
        meterHealth: meter?.healthStatus ?? 'Online',
        sourceStatus: 'SIMULATED',
        reviewStatus: 'Unreviewed',
        possibleExplanations: [
          'Area unoccupied between scheduled sessions with lighting/plugs left ON.',
          'Occupant sensor or manual switch left active during lunch/break window.',
        ],
        suggestedHumanChecks: [
          'Confirm room vacancy on floor walkthrough or via floor attendant.',
          'Post midday shutoff reminder or verify occupancy band proxy.',
        ],
        evidenceReadingIds: unoccRun.map((r) => r.id),
      });
      unoccRun = [];
    };

    for (const r of list) {
      const { hour } = getIstDateParts(r.timestamp);
      const timetableState = resolveTimetableState(
        building.name,
        r.timestamp,
        schedules,
        overrides
      );
      const occState = resolveOccupancyState(
        building.id,
        circuit.areaId,
        r.timestamp,
        occupancy,
        timetableState
      );
      if (
        r.activePowerKw !== null &&
        r.qualityFlag === 'VALID' &&
        hour >= 8 &&
        hour < 18 &&
        timetableState === 'Unscheduled / After-Hours' &&
        occState === 'ABSENT' &&
        r.activePowerKw >= thresholds.unoccupiedKwThreshold &&
        r.activePowerKw > circuit.expectedNightBaseloadKw * 3
      ) {
        unoccRun.push(r);
      } else {
        flushUnocc();
      }
    }
    flushUnocc();

    // Rule 3: Unexpected demand spikes
    let spikeRun: Reading[] = [];
    const flushSpike = () => {
      if (spikeRun.length === 0) return;
      const first = spikeRun[0];
      const last = spikeRun[spikeRun.length - 1];
      const peakKw = Math.max(...spikeRun.map((r) => r.activePowerKw ?? 0));
      const avgBase =
        spikeRun.reduce((s, r) => s + r.expectedBaselineKw, 0) / spikeRun.length;
      const devKw = Number((peakKw - avgBase).toFixed(2));
      const devPct = avgBase > 0 ? Math.round((devKw / avgBase) * 100) : 100;
      const excessKwh = Number(
        spikeRun
          .reduce(
            (s, r) =>
              s + Math.max(0, ((r.activePowerKw ?? 0) - r.expectedBaselineKw) * 0.25),
            0
          )
          .toFixed(2)
      );
      const { dateStr } = getIstDateParts(first.timestamp);
      const timetableState = resolveTimetableState(
        building.name,
        first.timestamp,
        schedules,
        overrides
      );
      const occState = resolveOccupancyState(
        building.id,
        circuit.areaId,
        first.timestamp,
        occupancy,
        timetableState
      );
      const dedupKey = `${circuit.id}-Unexpected demand spikes-${dateStr}`;
      registerAnomaly({
        id: `ANM-${building.code}-${circuit.id.slice(-2)}-${dateStr.replace(/-/g, '')}-SP`,
        dedupKey,
        buildingId: building.id,
        buildingName: building.name,
        circuitId: circuit.id,
        circuitName: circuit.name,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        category: 'Unexpected demand spikes',
        title: `Demand spike (${peakKw.toFixed(1)} kW) on ${circuit.name}`,
        detectionTimestamp: last.timestamp,
        timeWindowStart: first.timestamp,
        timeWindowEnd: last.timestamp,
        observedDemandKw: Number(peakKw.toFixed(2)),
        expectedBaselineKw: Number(avgBase.toFixed(2)),
        deviationKw: devKw,
        deviationPct: devPct,
        estimatedExcessKwh: excessKwh,
        durationMinutes: spikeRun.length * 15,
        severity: peakKw > circuit.ratedCapacityKw * 0.78 || devPct >= 95 ? 'Critical' : 'High',
        confidenceScore: 93,
        mappingStatus: circuit.mappingStatus,
        timetableState,
        occupancyState: occState,
        meterHealth: meter?.healthStatus ?? 'Online',
        sourceStatus: 'SIMULATED',
        reviewStatus: 'Unreviewed',
        possibleExplanations: [
          'Simultaneous startup of heavy bench/HVAC/motor loads causing MD penalty risk.',
          'Possible unscheduled high-draw test equipment or compressor cycling fault.',
        ],
        suggestedHumanChecks: [
          'Check lab/equipment logbook for simultaneous high-power runs.',
          'Verify whether staggering start times avoids contract demand exceedance.',
        ],
        evidenceReadingIds: spikeRun.map((r) => r.id),
      });
      spikeRun = [];
    };

    for (const r of list) {
      if (
        r.activePowerKw !== null &&
        r.qualityFlag === 'VALID' &&
        r.activePowerKw > r.expectedBaselineKw * thresholds.spikeZScoreMultiplier &&
        r.activePowerKw - r.expectedBaselineKw >= 10
      ) {
        spikeRun.push(r);
      } else {
        flushSpike();
      }
    }
    flushSpike();

    // Rule 4: Continuous base-load drift (early morning 00:00-05:30 across >=2 nights or single high night)
    const nightDriftReadings = list.filter((r) => {
      const { hour } = getIstDateParts(r.timestamp);
      return (
        r.activePowerKw !== null &&
        r.qualityFlag === 'VALID' &&
        hour >= 0 &&
        hour < 6 &&
        r.activePowerKw >
          circuit.expectedNightBaseloadKw * (1 + thresholds.baseloadDriftPct / 100) &&
        r.activePowerKw - circuit.expectedNightBaseloadKw >= 2.0
      );
    });
    if (nightDriftReadings.length >= 16) {
      const first = nightDriftReadings[0];
      const last = nightDriftReadings[nightDriftReadings.length - 1];
      const avgObs =
        nightDriftReadings.reduce((s, r) => s + (r.activePowerKw ?? 0), 0) /
        nightDriftReadings.length;
      const excessKwh = Number(
        nightDriftReadings
          .reduce(
            (s, r) =>
              s + Math.max(0, ((r.activePowerKw ?? 0) - circuit.expectedNightBaseloadKw) * 0.25),
            0
          )
          .toFixed(2)
      );
      const dedupKey = `${circuit.id}-Continuous base-load drift`;
      registerAnomaly({
        id: `ANM-${building.code}-DRIFT-01`,
        dedupKey,
        buildingId: building.id,
        buildingName: building.name,
        circuitId: circuit.id,
        circuitName: circuit.name,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        category: 'Continuous base-load drift',
        title: `Sustained overnight base-load drift on ${circuit.name}`,
        detectionTimestamp: last.timestamp,
        timeWindowStart: first.timestamp,
        timeWindowEnd: last.timestamp,
        observedDemandKw: Number(avgObs.toFixed(2)),
        expectedBaselineKw: circuit.expectedNightBaseloadKw,
        deviationKw: Number((avgObs - circuit.expectedNightBaseloadKw).toFixed(2)),
        deviationPct: Math.round(
          ((avgObs - circuit.expectedNightBaseloadKw) / circuit.expectedNightBaseloadKw) * 100
        ),
        estimatedExcessKwh: excessKwh,
        durationMinutes: nightDriftReadings.length * 15,
        severity: 'High',
        confidenceScore: 95,
        mappingStatus: circuit.mappingStatus,
        timetableState: 'Unscheduled / After-Hours',
        occupancyState: 'ABSENT',
        meterHealth: meter?.healthStatus ?? 'Online',
        sourceStatus: 'SIMULATED',
        reviewStatus: 'Unreviewed',
        possibleExplanations: [
          'AHU/chiller fan schedule bypassed or stuck in 24/7 manual mode.',
          'Failed thermostat or damper actuator holding overnight compressor load.',
        ],
        suggestedHumanChecks: [
          'Inspect HVAC panel hand-off-auto switch and BMS/timer setpoint.',
          'Check overnight chiller/AHU lockup log with maintenance team.',
        ],
        evidenceReadingIds: nightDriftReadings.slice(-12).map((r) => r.id),
      });
    }

    // Rule 6: Data-health anomalies (MISSING, STALE, GATEWAY_DISCONNECTED, CUMULATIVE_RESET)
    const badQuality = list.filter(
      (r) =>
        r.qualityFlag === 'MISSING' ||
        r.qualityFlag === 'STALE' ||
        r.qualityFlag === 'GATEWAY_DISCONNECTED' ||
        r.qualityFlag === 'INVALID_TIMESTAMP'
    );
    if (badQuality.length >= 2) {
      const first = badQuality[0];
      const last = badQuality[badQuality.length - 1];
      const { dateStr } = getIstDateParts(first.timestamp);
      const dedupKey = `${circuit.id}-Data-health anomalies-${dateStr}`;
      registerAnomaly({
        id: `ANM-${building.code}-${circuit.id.slice(-2)}-${dateStr.replace(/-/g, '')}-DQ`,
        dedupKey,
        buildingId: building.id,
        buildingName: building.name,
        circuitId: circuit.id,
        circuitName: circuit.name,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        category: 'Data-health anomalies',
        title: `Telemetry gap (${badQuality.length} intervals ${badQuality[0].qualityFlag}) on ${circuit.name}`,
        detectionTimestamp: last.timestamp,
        timeWindowStart: first.timestamp,
        timeWindowEnd: last.timestamp,
        observedDemandKw: 0,
        expectedBaselineKw: Number(
          (
            badQuality.reduce((s, r) => s + r.expectedBaselineKw, 0) / badQuality.length
          ).toFixed(2)
        ),
        deviationKw: 0,
        deviationPct: 0,
        estimatedExcessKwh: 0,
        durationMinutes: badQuality.length * 15,
        severity: badQuality.length >= 4 ? 'Medium' : 'Low',
        confidenceScore: 98,
        mappingStatus: circuit.mappingStatus,
        timetableState: resolveTimetableState(
          building.name,
          first.timestamp,
          schedules,
          overrides
        ),
        occupancyState: 'UNKNOWN',
        meterHealth: meter?.healthStatus ?? 'Delayed',
        sourceStatus: 'SIMULATED',
        reviewStatus: 'Unreviewed',
        possibleExplanations: [
          'RS485 Modbus polling timeout or Wi-Fi/MQTT packet drop at ESP32 gateway.',
          'Missing readings flagged separately so they are NOT misclassified as zero load.',
        ],
        suggestedHumanChecks: [
          'Check ESP32 gateway heartbeat and local ring-buffer upload status.',
          'Inspect RS485 A/B termination and Modbus slave address polling response.',
        ],
        evidenceReadingIds: badQuality.map((r) => r.id),
      });
    }
  }

  return Array.from(anomaliesByDedup.values()).sort((a, b) =>
    b.detectionTimestamp.localeCompare(a.detectionTimestamp)
  );
}
