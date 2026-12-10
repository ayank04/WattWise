import type {
  Building,
  Circuit,
  DemoScenarioType,
  OccupancyObservation,
  Reading,
  ScheduleOverride,
} from '../types/domain';
import { formatIstIso, getIstDateParts } from '../data/seedGenerator';
import { computeDetectionBaselineKw } from './baselineService';

export function filterReadings(
  readings: Reading[],
  opts: {
    buildingId?: string;
    circuitId?: string;
    dateRangeDays?: number | 'ALL';
    startDate?: string;
    endDate?: string;
  }
): Reading[] {
  let maxMs = -Infinity;
  for (const r of readings) {
    const ms = Date.parse(r.timestamp);
    if (Number.isFinite(ms) && ms > maxMs) maxMs = ms;
  }

  const cutoffMs =
    opts.dateRangeDays && opts.dateRangeDays !== 'ALL' && Number.isFinite(maxMs)
      ? maxMs - opts.dateRangeDays * 24 * 60 * 60 * 1000
      : -Infinity;

  return readings.filter((r) => {
    if (opts.buildingId && opts.buildingId !== 'ALL' && r.buildingId !== opts.buildingId) {
      return false;
    }
    if (opts.circuitId && opts.circuitId !== 'ALL' && r.circuitId !== opts.circuitId) {
      return false;
    }
    const ms = Date.parse(r.timestamp);
    if (ms < cutoffMs) return false;
    const d = r.timestamp.slice(0, 10);
    if (opts.startDate && d < opts.startDate) return false;
    if (opts.endDate && d > opts.endDate) return false;
    return true;
  });
}

export interface MainMeterPoint {
  timestamp: string;
  observedKw: number;
  expectedKw: number;
  energyKwh: number;
  hasMissingChannel: boolean;
}

export function aggregateMainMeterTimeline(
  readings: Reading[],
  buildingId?: string
): MainMeterPoint[] {
  const byTs = new Map<
    string,
    { obs: number; exp: number; kwh: number; missing: boolean }
  >();

  for (const r of readings) {
    if (!r.circuitId) continue;
    if (buildingId && buildingId !== 'ALL' && r.buildingId !== buildingId) continue;
    const cur = byTs.get(r.timestamp) ?? { obs: 0, exp: 0, kwh: 0, missing: false };
    cur.exp += r.expectedBaselineKw;
    if (r.activePowerKw !== null && r.qualityFlag !== 'MISSING' && r.qualityFlag !== 'STALE') {
      cur.obs += r.activePowerKw;
      cur.kwh += r.energyKwh ?? 0;
    } else {
      cur.missing = true;
    }
    byTs.set(r.timestamp, cur);
  }

  return Array.from(byTs.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([timestamp, v]) => ({
      timestamp,
      observedKw: Number(v.obs.toFixed(2)),
      expectedKw: Number(v.exp.toFixed(2)),
      energyKwh: v.kwh,
      hasMissingChannel: v.missing,
    }));
}

export function computeCampusTotals(
  readings: Reading[],
  buildings: Building[],
  circuits: Circuit[],
  buildingFilter = 'ALL'
): {
  totalKwh: number;
  expectedTotalKwh: number;
  currentDemandKw: number;
  peakDemandKw: number;
  peakTimestamp: string;
  byBuilding: Array<{
    buildingId: string;
    buildingName: string;
    totalKwh: number;
    expectedKwh: number;
    currentKw: number;
    peakKw: number;
    circuitCount: number;
  }>;
  topCircuits: Array<{
    circuitId: string;
    circuitName: string;
    buildingId: string;
    buildingName: string;
    totalKwh: number;
    avgKw: number;
    isShared: boolean;
  }>;
} {
  const filtered =
    buildingFilter === 'ALL'
      ? readings
      : readings.filter((r) => r.buildingId === buildingFilter);

  const timeline = aggregateMainMeterTimeline(filtered);
  const currentPoint = timeline[timeline.length - 1];
  let peakDemandKw = 0;
  let peakTimestamp = '';
  let totalKwh = 0;
  let expectedTotalKwh = 0;

  for (const pt of timeline) {
    totalKwh += pt.energyKwh;
    expectedTotalKwh += pt.expectedKw * 0.25;
    if (pt.observedKw > peakDemandKw) {
      peakDemandKw = pt.observedKw;
      peakTimestamp = pt.timestamp;
    }
  }

  const byBuilding = buildings.map((b) => {
    const bTimeline = aggregateMainMeterTimeline(readings, b.id);
    const bKwh = bTimeline.reduce((s, p) => s + p.energyKwh, 0);
    const bExp = bTimeline.reduce((s, p) => s + p.expectedKw * 0.25, 0);
    const bPeak = bTimeline.reduce((m, p) => Math.max(m, p.observedKw), 0);
    const bCur = bTimeline[bTimeline.length - 1]?.observedKw ?? 0;
    return {
      buildingId: b.id,
      buildingName: b.name,
      totalKwh: Number(bKwh.toFixed(1)),
      expectedKwh: Number(bExp.toFixed(1)),
      currentKw: Number(bCur.toFixed(2)),
      peakKw: Number(bPeak.toFixed(2)),
      circuitCount: circuits.filter((c) => c.buildingId === b.id).length,
    };
  });

  const bMap = new Map(buildings.map((b) => [b.id, b.name]));
  const cTotals = new Map<string, { kwh: number; kwSum: number; count: number }>();
  for (const r of filtered) {
    if (!r.circuitId || r.energyKwh === null || r.activePowerKw === null) continue;
    const prev = cTotals.get(r.circuitId) ?? { kwh: 0, kwSum: 0, count: 0 };
    prev.kwh += r.energyKwh;
    prev.kwSum += r.activePowerKw;
    prev.count += 1;
    cTotals.set(r.circuitId, prev);
  }

  const topCircuits = circuits
    .filter((c) => buildingFilter === 'ALL' || c.buildingId === buildingFilter)
    .map((c) => {
      const stat = cTotals.get(c.id) ?? { kwh: 0, kwSum: 0, count: 0 };
      return {
        circuitId: c.id,
        circuitName: c.name,
        buildingId: c.buildingId,
        buildingName: bMap.get(c.buildingId) ?? c.buildingId,
        totalKwh: Number(stat.kwh.toFixed(1)),
        avgKw: stat.count > 0 ? Number((stat.kwSum / stat.count).toFixed(2)) : 0,
        isShared: c.isSharedFeeder,
      };
    })
    .sort((a, b) => b.totalKwh - a.totalKwh);

  return {
    totalKwh: Number(totalKwh.toFixed(1)),
    expectedTotalKwh: Number(expectedTotalKwh.toFixed(1)),
    currentDemandKw: currentPoint ? Number(currentPoint.observedKw.toFixed(2)) : 0,
    peakDemandKw: Number(peakDemandKw.toFixed(2)),
    peakTimestamp,
    byBuilding,
    topCircuits,
  };
}

export function generateNextTickReadings(
  nextTimestampIso: string,
  circuits: Circuit[],
  offlineBuildingIds: Set<string>,
  seedJitter: number
): Reading[] {
  const newReadings: Reading[] = [];
  circuits.forEach((circuit, idx) => {
    const expectedKw = computeDetectionBaselineKw(circuit, nextTimestampIso);
    const isOffline = offlineBuildingIds.has(circuit.buildingId);
    const wave = Math.sin(seedJitter * 0.7 + idx) * 0.08;
    const obsKw = isOffline ? null : Number(Math.max(0.1, expectedKw * (1 + wave)).toFixed(2));
    const kwh = obsKw !== null ? Number((obsKw * 0.25).toFixed(3)) : null;

    newReadings.push({
      id: `RD-TICK-${circuit.id}-${Date.parse(nextTimestampIso)}`,
      timestamp: nextTimestampIso,
      buildingId: circuit.buildingId,
      circuitId: circuit.id,
      meterId: circuit.meterId,
      channelId: circuit.channelId,
      activePowerKw: obsKw,
      energyKwh: kwh,
      cumulativeKwh: null,
      expectedBaselineKw: expectedKw,
      qualityFlag: isOffline ? 'GATEWAY_DISCONNECTED' : 'VALID',
      isRawImmutable: true,
      derivedCorrectedKw: isOffline ? expectedKw : undefined,
      derivedCorrectedKwh: isOffline ? Number((expectedKw * 0.25).toFixed(3)) : undefined,
      correctionReason: isOffline ? 'Gateway offline; derived estimate only.' : undefined,
      dataStatus: 'SIMULATED',
    });
  });
  return newReadings;
}

export function buildScenarioInjection(params: {
  scenario: DemoScenarioType;
  building: Building;
  circuits: Circuit[];
  simulatedNow: string;
}): {
  readings: Reading[];
  override?: ScheduleOverride;
  occupancy?: OccupancyObservation;
  label: string;
  meterOffline?: boolean;
} {
  const { scenario, building, circuits, simulatedNow } = params;
  const bCircuits = circuits.filter((c) => c.buildingId === building.id);
  const targetCircuit =
    scenario === 'after_hours_classroom'
      ? bCircuits.find((c) => c.category === 'Lighting') ?? bCircuits[0]
      : scenario === 'demand_spike'
        ? bCircuits.find((c) => c.category === 'IT & Labs' || c.category === 'Auditorium') ??
          bCircuits[0]
        : scenario === 'baseload_drift'
          ? bCircuits.find((c) => c.category === 'HVAC') ?? bCircuits[0]
          : bCircuits[0];

  const baseMs = Date.parse(simulatedNow);
  const readings: Reading[] = [];

  if (scenario === 'approved_overnight_lab') {
    const { dateStr } = getIstDateParts(simulatedNow);
    const override: ScheduleOverride = {
      id: `OVR-DEMO-${Date.now()}`,
      building: building.name,
      floor: 'First Floor',
      room_or_area: 'Overnight Approved Lab / Studio',
      date: dateStr,
      start_time: '20:00',
      end_time: '23:59',
      reason: 'Demo Control Centre: Approved overnight session override',
      approvedBy: 'Administrator (Demo Control)',
      approvedAt: simulatedNow,
      status: 'Approved',
    };
    const overnightAnchorMs = Date.parse(`${dateStr}T21:00:00+05:30`);
    for (let i = 0; i < 4; i++) {
      const ts = formatIstIso(overnightAnchorMs + i * 15 * 60 * 1000);
      const exp = computeDetectionBaselineKw(targetCircuit, ts);
      const kw = Number((targetCircuit.expectedDaytimeKw * 0.78).toFixed(2));
      readings.push({
        id: `RD-INJ-${Date.now()}-${i}`,
        timestamp: ts,
        buildingId: building.id,
        circuitId: targetCircuit.id,
        meterId: targetCircuit.meterId,
        channelId: targetCircuit.channelId,
        activePowerKw: kw,
        energyKwh: Number((kw * 0.25).toFixed(3)),
        cumulativeKwh: null,
        expectedBaselineKw: exp,
        qualityFlag: 'VALID',
        isRawImmutable: true,
        scenarioTag: 'demo_approved_overnight',
        dataStatus: 'SIMULATED',
      });
    }
    return {
      readings,
      override,
      label: `Approved overnight session in ${building.name} (${targetCircuit.name})`,
    };
  }

  if (scenario === 'missing_occupancy') {
    const occupancy: OccupancyObservation = {
      id: `OCC-DEMO-${Date.now()}`,
      timestamp: simulatedNow,
      buildingId: building.id,
      areaId: targetCircuit.areaId,
      areaName: `${building.name} — ${targetCircuit.name} Zone`,
      state: 'UNKNOWN',
      source: 'Unavailable',
      dataStatus: 'SIMULATED',
    };
    return {
      readings: [],
      occupancy,
      label: `Missing occupancy triggered for ${building.name} (represented strictly as UNKNOWN)`,
    };
  }

  if (scenario === 'meter_offline') {
    for (let i = 0; i < 4; i++) {
      const ts = formatIstIso(baseMs + i * 15 * 60 * 1000);
      const exp = computeDetectionBaselineKw(targetCircuit, ts);
      readings.push({
        id: `RD-INJ-OFF-${Date.now()}-${i}`,
        timestamp: ts,
        buildingId: building.id,
        circuitId: targetCircuit.id,
        meterId: targetCircuit.meterId,
        channelId: targetCircuit.channelId,
        activePowerKw: null,
        energyKwh: null,
        cumulativeKwh: null,
        expectedBaselineKw: exp,
        qualityFlag: 'GATEWAY_DISCONNECTED',
        isRawImmutable: true,
        derivedCorrectedKw: exp,
        derivedCorrectedKwh: Number((exp * 0.25).toFixed(3)),
        correctionReason: 'Meter/Gateway offline injection; raw reading preserved as null.',
        dataStatus: 'SIMULATED',
      });
    }
    return {
      readings,
      meterOffline: true,
      label: `Meter offline simulated in ${building.name} (${targetCircuit.meterId})`,
    };
  }

  // after_hours_classroom | demand_spike | baseload_drift
  // Place after_hours_classroom & baseload_drift in night window (22:00+ on current day) so rules catch deterministically
  const { dateStr } = getIstDateParts(simulatedNow);
  const nightAnchorMs = Date.parse(`${dateStr}T22:00:00+05:30`);
  const spikeAnchorMs = Date.parse(`${dateStr}T14:00:00+05:30`);
  const anchorMs =
    scenario === 'demand_spike' ? spikeAnchorMs : nightAnchorMs;
  const slots = scenario === 'baseload_drift' ? 16 : 4;

  for (let i = 0; i < slots; i++) {
    const ts = formatIstIso(anchorMs + i * 15 * 60 * 1000);
    const exp = computeDetectionBaselineKw(targetCircuit, ts);
    let kw = exp;
    if (scenario === 'after_hours_classroom') {
      kw = Number((Math.max(4.5, targetCircuit.expectedDaytimeKw * 0.65)).toFixed(2));
    } else if (scenario === 'demand_spike') {
      kw = Number((targetCircuit.ratedCapacityKw * 0.88).toFixed(2));
    } else if (scenario === 'baseload_drift') {
      kw = Number((targetCircuit.expectedNightBaseloadKw + 4.8).toFixed(2));
    }
    readings.push({
      id: `RD-INJ-${scenario}-${Date.now()}-${i}`,
      timestamp: ts,
      buildingId: building.id,
      circuitId: targetCircuit.id,
      meterId: targetCircuit.meterId,
      channelId: targetCircuit.channelId,
      activePowerKw: kw,
      energyKwh: Number((kw * 0.25).toFixed(3)),
      cumulativeKwh: null,
      expectedBaselineKw: exp,
      qualityFlag: 'VALID',
      isRawImmutable: true,
      scenarioTag: `demo_${scenario}`,
      dataStatus: 'SIMULATED',
    });
  }

  const labelMap: Record<DemoScenarioType, string> = {
    after_hours_classroom: `Classroom after-hours persistence injected in ${building.name}`,
    demand_spike: `Unexpected demand spike injected in ${building.name}`,
    approved_overnight_lab: '',
    meter_offline: '',
    missing_occupancy: '',
    baseload_drift: `Continuous base-load drift injected in ${building.name}`,
  };

  return {
    readings,
    label: labelMap[scenario],
  };
}
