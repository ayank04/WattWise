import type {
  Anomaly,
  AnomalySeverity,
  Building,
  Circuit,
  Gateway,
  Meter,
  MeterHealthStatus,
  Reading,
} from '../../types/domain';
import { aggregateMainMeterTimeline } from '../../services/readingService';
import { BUILDING_FEEDERS, type BuildingFeederSpec } from '../../data/electricalNetwork';
import { analyzeDataQuality } from '../../services/dataQualityService';

export type VisualStatusTone = 'red' | 'orange' | 'teal' | 'grey';

export type CampusVisualMode =
  | 'normal'
  | 'power_infrastructure'
  | 'power_flow'
  | 'energy_intensity'
  | 'anomalies'
  | 'meters_gateways';

export interface BuildingLiveTelemetry {
  building: Building;
  totalKwh: number;
  expectedKwh: number;
  currentDemandKw: number;
  peakDemandKw: number;
  energyIntensityKwhPerSqm: number;
  mappedCircuitCount: number;
  circuits: Circuit[];
  openAnomalies: Anomaly[];
  allAnomalies: Anomaly[];
  highestSeverity: AnomalySeverity | 'None';
  meterHealthSummary: MeterHealthStatus;
  gatewayStatus: MeterHealthStatus;
  gatewayId: string;
  statusTone: VisualStatusTone;
  statusColorHex: string;
  energyIntensityColorHex: string;
}

export interface FeederLiveTelemetry {
  spec: BuildingFeederSpec;
  buildingTelemetry: BuildingLiveTelemetry;
  mainMeter: Meter | undefined;
  completenessPct: number;
  lastReadingTimestamp: string | null;
  demandKw: number;
  totalKwh: number;
  connectivityState: MeterHealthStatus;
  flowActive: boolean;
  flowColorHex: string;
  pulseSpeed: number;
  hasHighAnomaly: boolean;
}

export interface PowerhouseLiveTelemetry {
  totalCampusDemandKw: number;
  totalCampusKwh: number;
  peakDemandKw: number;
  onlineGateways: number;
  totalGateways: number;
  onlineMeters: number;
  totalMeters: number;
  openAnomalyCount: number;
  highestSeverity: AnomalySeverity | 'None';
  overallStatusColorHex: string;
  feeders: FeederLiveTelemetry[];
}

export interface CampusLayersState {
  labels: boolean;
  anomalies: boolean;
  energyIntensity: boolean;
  gatewayConnectivity: boolean;
  landscape: boolean;
  powerInfrastructure: boolean;
  powerFlow: boolean;
}

const SEVERITY_RANK: Record<AnomalySeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function getSeverityColorHex(sev: AnomalySeverity | 'None'): string {
  switch (sev) {
    case 'Critical':
      return '#dc2626';
    case 'High':
      return '#ef4444';
    case 'Medium':
      return '#f97316';
    case 'Low':
      return '#f59e0b';
    default:
      return '#0d9488';
  }
}

export function computeEnergyIntensityHex(kwhPerSqm: number): string {
  if (kwhPerSqm >= 0.85) return '#dc2626';
  if (kwhPerSqm >= 0.65) return '#f97316';
  if (kwhPerSqm >= 0.45) return '#eab308';
  return '#0d9488';
}

export function buildBuildingTelemetryMap(params: {
  buildings: Building[];
  circuits: Circuit[];
  readings: Reading[];
  anomalies: Anomaly[];
  meters: Meter[];
  gateways: Gateway[];
}): Map<string, BuildingLiveTelemetry> {
  const { buildings, circuits, readings, anomalies, meters, gateways } = params;
  const result = new Map<string, BuildingLiveTelemetry>();

  for (const b of buildings) {
    const bCircuits = circuits.filter((c) => c.buildingId === b.id);
    const tl = aggregateMainMeterTimeline(readings, b.id);
    const totalKwh = Number(tl.reduce((s, p) => s + p.energyKwh, 0).toFixed(1));
    const expectedKwh = Number(tl.reduce((s, p) => s + p.expectedKw * 0.25, 0).toFixed(1));
    const currentDemandKw = tl[tl.length - 1]?.observedKw ?? 0;
    const peakDemandKw = Number(
      tl.reduce((m, p) => Math.max(m, p.observedKw), 0).toFixed(2)
    );

    const bAnomalies = anomalies.filter((a) => a.buildingId === b.id);
    const openAnomalies = bAnomalies.filter(
      (a) => a.reviewStatus !== 'Dismissed' && a.reviewStatus !== 'Reviewed'
    );

    let highestSeverity: AnomalySeverity | 'None' = 'None';
    let bestRank = 0;
    for (const a of openAnomalies) {
      const rank = SEVERITY_RANK[a.severity];
      if (rank > bestRank) {
        bestRank = rank;
        highestSeverity = a.severity;
      }
    }

    const gw = gateways.find((g) => g.buildingId === b.id);
    const bMeters = meters.filter((m) => m.buildingId === b.id);
    const anyOffline =
      gw?.heartbeatStatus === 'Offline' ||
      bMeters.some((m) => m.healthStatus === 'Offline');
    const anyDelayed =
      gw?.heartbeatStatus === 'Warning' ||
      gw?.heartbeatStatus === 'Delayed' ||
      bMeters.some((m) => m.healthStatus === 'Delayed' || m.healthStatus === 'Warning');

    const meterHealthSummary: MeterHealthStatus = anyOffline
      ? 'Offline'
      : anyDelayed
        ? 'Delayed'
        : 'Online';

    let statusTone: VisualStatusTone = 'teal';
    if (anyOffline || tl.length === 0) {
      statusTone = 'grey';
    } else if (highestSeverity === 'Critical' || highestSeverity === 'High') {
      statusTone = 'red';
    } else if (highestSeverity === 'Medium' || highestSeverity === 'Low' || anyDelayed) {
      statusTone = 'orange';
    }

    const statusColorHex =
      statusTone === 'red'
        ? '#dc2626'
        : statusTone === 'orange'
          ? '#f97316'
          : statusTone === 'grey'
            ? '#64748b'
            : '#0d9488';

    const energyIntensityKwhPerSqm = Number((totalKwh / Math.max(1, b.grossAreaSqm)).toFixed(2));

    result.set(b.id, {
      building: b,
      totalKwh,
      expectedKwh,
      currentDemandKw,
      peakDemandKw,
      energyIntensityKwhPerSqm,
      mappedCircuitCount: bCircuits.length,
      circuits: bCircuits,
      openAnomalies,
      allAnomalies: bAnomalies,
      highestSeverity,
      meterHealthSummary,
      gatewayStatus: gw?.heartbeatStatus ?? 'Online',
      gatewayId: gw?.deviceIdentity ?? `ESP32-${b.code}`,
      statusTone,
      statusColorHex,
      energyIntensityColorHex: computeEnergyIntensityHex(energyIntensityKwhPerSqm),
    });
  }

  return result;
}

export function buildPowerhouseTelemetry(params: {
  telemetryMap: Map<string, BuildingLiveTelemetry>;
  buildings: Building[];
  circuits: Circuit[];
  readings: Reading[];
  meters: Meter[];
  gateways: Gateway[];
}): PowerhouseLiveTelemetry {
  const { telemetryMap, buildings, circuits, readings, meters, gateways } = params;

  const dq = analyzeDataQuality(readings, circuits, buildings, meters, gateways, {
    afterHoursDeviationPct: 120,
    unoccupiedKwThreshold: 2.5,
    spikeZScoreMultiplier: 1.65,
    baseloadDriftPct: 75,
    staleDataMinutes: 30,
    completenessTargetPct: 98,
  });

  const feeders: FeederLiveTelemetry[] = [];
  let totalCampusDemandKw = 0;
  let totalCampusKwh = 0;
  let peakDemandKw = 0;
  let openAnomalyCount = 0;
  let highestSeverity: AnomalySeverity | 'None' = 'None';
  let bestRank = 0;

  for (const spec of BUILDING_FEEDERS) {
    const bt = telemetryMap.get(spec.destinationBuildingId);
    if (!bt) continue;

    totalCampusDemandKw += bt.currentDemandKw;
    totalCampusKwh += bt.totalKwh;
    peakDemandKw += bt.peakDemandKw;
    openAnomalyCount += bt.openAnomalies.length;

    if (bt.highestSeverity !== 'None' && SEVERITY_RANK[bt.highestSeverity] > bestRank) {
      bestRank = SEVERITY_RANK[bt.highestSeverity];
      highestSeverity = bt.highestSeverity;
    }

    const mainMeter = meters.find((m) => m.id === spec.buildingMeterId);
    const circuitStats = dq.circuitReports.filter(
      (c) => c.buildingId === spec.destinationBuildingId
    );
    const avgComp =
      circuitStats.length > 0
        ? Number(
            (
              circuitStats.reduce((s, c) => s + c.completenessPct, 0) / circuitStats.length
            ).toFixed(1)
          )
        : 100;

    const latestTs =
      circuitStats
        .map((c) => c.lastSuccessfulReading)
        .filter((x): x is string => Boolean(x))
        .sort()
        .pop() ?? null;

    const connectivityState: MeterHealthStatus =
      mainMeter?.healthStatus === 'Offline' || bt.gatewayStatus === 'Offline'
        ? 'Offline'
        : bt.meterHealthSummary;

    const hasHighAnomaly =
      bt.highestSeverity === 'Critical' || bt.highestSeverity === 'High';
    const isElevatedDemand =
      bt.currentDemandKw >= 24 || bt.highestSeverity === 'Medium' || connectivityState === 'Delayed';

    let flowColorHex = '#06b6d4'; // Normal cyan/teal simulated flow
    if (connectivityState === 'Offline') {
      flowColorHex = '#64748b';
    } else if (hasHighAnomaly) {
      flowColorHex = '#ef4444';
    } else if (isElevatedDemand) {
      flowColorHex = '#f59e0b';
    }

    // Visual pulse speed proportional to demand (0.14 base .. 0.45 max)
    const pulseSpeed =
      connectivityState === 'Offline'
        ? 0
        : Number((0.14 + Math.min(0.32, bt.currentDemandKw / 95)).toFixed(3));

    feeders.push({
      spec,
      buildingTelemetry: bt,
      mainMeter,
      completenessPct: avgComp,
      lastReadingTimestamp: latestTs,
      demandKw: bt.currentDemandKw,
      totalKwh: bt.totalKwh,
      connectivityState,
      flowActive: connectivityState !== 'Offline',
      flowColorHex,
      pulseSpeed,
      hasHighAnomaly,
    });
  }

  const onlineGateways = gateways.filter((g) => g.heartbeatStatus === 'Online').length;
  const onlineMeters = meters.filter((m) => m.healthStatus === 'Online').length;

  const overallStatusColorHex =
    highestSeverity === 'Critical' || highestSeverity === 'High'
      ? '#dc2626'
      : onlineGateways < gateways.length
        ? '#f59e0b'
        : '#0d9488';

  return {
    totalCampusDemandKw: Number(totalCampusDemandKw.toFixed(1)),
    totalCampusKwh: Number(totalCampusKwh.toFixed(1)),
    peakDemandKw: Number(peakDemandKw.toFixed(1)),
    onlineGateways,
    totalGateways: gateways.length,
    onlineMeters,
    totalMeters: meters.length,
    openAnomalyCount,
    highestSeverity,
    overallStatusColorHex,
    feeders,
  };
}
