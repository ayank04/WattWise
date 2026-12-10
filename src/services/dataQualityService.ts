import type {
  Building,
  Circuit,
  DetectionThresholds,
  Gateway,
  Meter,
  MeterHealthStatus,
  Reading,
  ReadingQualityFlag,
} from '../types/domain';

export interface QualityIssueSummary {
  flag: ReadingQualityFlag;
  count: number;
  label: string;
  description: string;
}

export interface CircuitQualityReport {
  circuitId: string;
  circuitName: string;
  buildingId: string;
  buildingName: string;
  meterId: string;
  expectedReadingCount: number;
  receivedReadingCount: number;
  validReadingCount: number;
  zeroConsumptionCount: number;
  missingCount: number;
  staleCount: number;
  invalidCount: number;
  duplicateCount: number;
  outOfOrderCount: number;
  implausibleCount: number;
  resetOrRolloverCount: number;
  completenessPct: number;
  lastSuccessfulReading: string | null;
  qualityStatus: 'Healthy' | 'Degraded' | 'Critical';
  meterHealthStatus: MeterHealthStatus;
}

export interface DataQualityOverview {
  totalExpectedReadings: number;
  totalReceivedReadings: number;
  totalValidReadings: number;
  overallCompletenessPct: number;
  zeroConsumptionIntervals: number;
  missingIntervals: number;
  staleIntervals: number;
  invalidIntervals: number;
  duplicateIntervals: number;
  outOfOrderIntervals: number;
  implausibleIntervals: number;
  resetRolloverEvents: number;
  gatewayDisconnectedEvents: number;
  issuesByType: QualityIssueSummary[];
  circuitReports: CircuitQualityReport[];
  flaggedReadings: Reading[];
}

export function analyzeDataQuality(
  readings: Reading[],
  circuits: Circuit[],
  buildings: Building[],
  meters: Meter[],
  gateways: Gateway[],
  thresholds: DetectionThresholds
): DataQualityOverview {
  const buildingMap = new Map(buildings.map((b) => [b.id, b]));
  const meterMap = new Map(meters.map((m) => [m.id, m]));
  const gatewayByBuilding = new Map(gateways.map((g) => [g.buildingId, g]));

  const readingsByCircuit = new Map<string, Reading[]>();
  for (const r of readings) {
    if (!r.circuitId) continue;
    const list = readingsByCircuit.get(r.circuitId);
    if (list) list.push(r);
    else readingsByCircuit.set(r.circuitId, [r]);
  }

  let totalExpectedReadings = 0;
  let totalReceivedReadings = 0;
  let totalValidReadings = 0;
  let zeroConsumptionIntervals = 0;
  let missingIntervals = 0;
  let staleIntervals = 0;
  let invalidIntervals = 0;
  let duplicateIntervals = 0;
  let outOfOrderIntervals = 0;
  let implausibleIntervals = 0;
  let resetRolloverEvents = 0;
  let gatewayDisconnectedEvents = 0;

  const flaggedReadings: Reading[] = [];
  const circuitReports: CircuitQualityReport[] = [];

  for (const circuit of circuits) {
    const list = readingsByCircuit.get(circuit.id) ?? [];
    const expected = list.length;
    let received = 0;
    let valid = 0;
    let zeroCount = 0;
    let missing = 0;
    let stale = 0;
    let invalid = 0;
    let dup = 0;
    let ooo = 0;
    let implausible = 0;
    let resetRollover = 0;
    let lastSuccessful: string | null = null;

    // Detect duplicates & out-of-order dynamically in addition to explicit flags
    const seenTs = new Set<string>();
    let prevMs = -Infinity;

    for (const r of list) {
      const ms = Date.parse(r.timestamp);
      const isDuplicate = r.qualityFlag === 'DUPLICATE' || seenTs.has(r.timestamp);
      seenTs.add(r.timestamp);

      const isOoo = r.qualityFlag === 'OUT_OF_ORDER' || (Number.isFinite(ms) && ms < prevMs);
      if (Number.isFinite(ms) && ms > prevMs) prevMs = ms;

      const isImplausible =
        r.qualityFlag === 'IMPLAUSIBLE' ||
        (r.activePowerKw !== null &&
          (r.activePowerKw < 0 || r.activePowerKw > circuit.ratedCapacityKw * 2.2));

      if (r.qualityFlag === 'MISSING' || r.qualityFlag === 'GATEWAY_DISCONNECTED') {
        missing++;
        if (r.qualityFlag === 'GATEWAY_DISCONNECTED') gatewayDisconnectedEvents++;
        flaggedReadings.push(r);
      } else if (r.qualityFlag === 'STALE') {
        stale++;
        flaggedReadings.push(r);
      } else if (r.qualityFlag === 'INVALID_TIMESTAMP' || !Number.isFinite(ms)) {
        invalid++;
        flaggedReadings.push(r);
      } else if (isDuplicate) {
        dup++;
        received++;
        flaggedReadings.push(r);
      } else if (isOoo) {
        ooo++;
        received++;
        flaggedReadings.push(r);
      } else if (isImplausible) {
        implausible++;
        received++;
        flaggedReadings.push(r);
      } else if (
        r.qualityFlag === 'CUMULATIVE_RESET' ||
        r.qualityFlag === 'REGISTER_ROLLOVER'
      ) {
        resetRollover++;
        received++;
        valid++;
        lastSuccessful = r.timestamp;
        flaggedReadings.push(r);
      } else {
        received++;
        valid++;
        lastSuccessful = r.timestamp;
        if (r.activePowerKw === 0) {
          // Zero consumption is explicitly valid & distinct from MISSING
          zeroCount++;
        }
      }
    }

    const completenessPct =
      expected > 0 ? Number(((valid / expected) * 100).toFixed(1)) : 100;

    const meter = meterMap.get(circuit.meterId);
    const gw = gatewayByBuilding.get(circuit.buildingId);
    let meterHealth: MeterHealthStatus = meter?.healthStatus ?? 'Online';
    if (gw?.heartbeatStatus === 'Offline') meterHealth = 'Offline';

    const qualityStatus: CircuitQualityReport['qualityStatus'] =
      meterHealth === 'Offline' || completenessPct < 92
        ? 'Critical'
        : completenessPct < thresholds.completenessTargetPct ||
            stale > 0 ||
            resetRollover > 0 ||
            implausible > 0
          ? 'Degraded'
          : 'Healthy';

    totalExpectedReadings += expected;
    totalReceivedReadings += received;
    totalValidReadings += valid;
    zeroConsumptionIntervals += zeroCount;
    missingIntervals += missing;
    staleIntervals += stale;
    invalidIntervals += invalid;
    duplicateIntervals += dup;
    outOfOrderIntervals += ooo;
    implausibleIntervals += implausible;
    resetRolloverEvents += resetRollover;

    circuitReports.push({
      circuitId: circuit.id,
      circuitName: circuit.name,
      buildingId: circuit.buildingId,
      buildingName: buildingMap.get(circuit.buildingId)?.name ?? circuit.buildingId,
      meterId: circuit.meterId,
      expectedReadingCount: expected,
      receivedReadingCount: received,
      validReadingCount: valid,
      zeroConsumptionCount: zeroCount,
      missingCount: missing,
      staleCount: stale,
      invalidCount: invalid,
      duplicateCount: dup,
      outOfOrderCount: ooo,
      implausibleCount: implausible,
      resetOrRolloverCount: resetRollover,
      completenessPct,
      lastSuccessfulReading: lastSuccessful,
      qualityStatus,
      meterHealthStatus: meterHealth,
    });
  }

  const overallCompletenessPct =
    totalExpectedReadings > 0
      ? Number(((totalValidReadings / totalExpectedReadings) * 100).toFixed(2))
      : 100;

  const issuesByType: QualityIssueSummary[] = [
    {
      flag: 'MISSING',
      count: missingIntervals,
      label: 'Missing Readings',
      description: 'Null interval payloads; never coerced to 0 kW.',
    },
    {
      flag: 'STALE',
      count: staleIntervals,
      label: 'Stale Readings',
      description: 'Repeated/frozen timestamp or register beyond stale threshold.',
    },
    {
      flag: 'GATEWAY_DISCONNECTED',
      count: gatewayDisconnectedEvents,
      label: 'Gateway Disconnected',
      description: 'ESP32 uplink gap; telemetry buffered locally on gateway.',
    },
    {
      flag: 'CUMULATIVE_RESET',
      count: resetRolloverEvents,
      label: 'Cumulative Reset / Rollover',
      description: 'kWh register reset to zero; derived interval delta preserved.',
    },
    {
      flag: 'IMPLAUSIBLE',
      count: implausibleIntervals,
      label: 'Implausible Values',
      description: 'Negative kW or >2.2× rated circuit capacity.',
    },
    {
      flag: 'DUPLICATE',
      count: duplicateIntervals,
      label: 'Duplicate Readings',
      description: 'Repeated timestamp on same meter channel.',
    },
    {
      flag: 'OUT_OF_ORDER',
      count: outOfOrderIntervals,
      label: 'Out-of-Order Timestamps',
      description: 'Delayed Modbus packet arrived after newer slot.',
    },
    {
      flag: 'INVALID_TIMESTAMP',
      count: invalidIntervals,
      label: 'Invalid Timestamps',
      description: 'Malformed ISO timestamp outside Asia/Kolkata sequence.',
    },
  ];

  return {
    totalExpectedReadings,
    totalReceivedReadings,
    totalValidReadings,
    overallCompletenessPct,
    zeroConsumptionIntervals,
    missingIntervals,
    staleIntervals,
    invalidIntervals,
    duplicateIntervals,
    outOfOrderIntervals,
    implausibleIntervals,
    resetRolloverEvents,
    gatewayDisconnectedEvents,
    issuesByType,
    circuitReports,
    flaggedReadings: flaggedReadings.slice(-80).reverse(),
  };
}
