import type {
  Action,
  Area,
  AuditEvent,
  Building,
  BuildingName,
  Campus,
  Circuit,
  CommercialAssumptions,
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
  Verification,
} from '../types/domain';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_ANCHOR_ISO = '2026-12-09T00:00:00+05:30';
export const DAYS_WINDOW = 7;
export const INTERVALS_PER_DAY = 96; // 15-minute intervals

export function formatIstIso(epochMs: number): string {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const d = new Date(epochMs + istOffsetMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+05:30`;
}

export function getIstDateParts(iso: string): {
  dateStr: string;
  dayName: string;
  hour: number;
  minute: number;
  isWeekend: boolean;
} {
  const ms = Date.parse(iso);
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const d = new Date(ms + istOffsetMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dow = d.getUTCDay();
  return {
    dateStr,
    dayName: days[dow],
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    isWeekend: dow === 0 || dow === 6,
  };
}

export interface SeedDataset {
  campus: Campus;
  buildings: Building[];
  floors: Floor[];
  areas: Area[];
  circuits: Circuit[];
  meters: Meter[];
  channels: MeterChannel[];
  gateways: Gateway[];
  baseReadings: Reading[];
  schedules: Schedule[];
  overrides: ScheduleOverride[];
  occupancy: OccupancyObservation[];
  tariff: Tariff;
  emissionFactor: EmissionFactor;
  thresholds: DetectionThresholds;
  commercialAssumptions: CommercialAssumptions;
  users: User[];
  initialActions: Action[];
  initialVerifications: Verification[];
  initialPassports: SavingsPassport[];
  initialLedger: LedgerEntry[];
  initialNotifications: Notification[];
  initialAuditEvents: AuditEvent[];
  initialSimulation: SimulationState;
}

export function buildDeterministicSeed(): SeedDataset {
  const rand = mulberry32(20261209);

  const campus: Campus = {
    id: 'CMP-WATTWISE-01',
    name: 'WattWise Demo Campus',
    label: 'WattWise Demo Campus (CodeRed ’26)',
    timezone: 'Asia/Kolkata',
    location: 'Bengaluru Demonstration Campus (Synthetic Model)',
    totalBuildings: 5,
    dataStatus: 'SIMULATED',
  };

  const buildingSpecs: Array<{
    id: string;
    name: BuildingName;
    code: string;
    floors: string[];
    areaSqm: number;
    hours: string;
    pos: { x: number; y: number; w: number; h: number };
    desc: string;
    circuits: Array<{
      name: string;
      category: string;
      areaName: string;
      areaType: Area['areaType'];
      floorIdx: number;
      isShared: boolean;
      ratedKw: number;
      dayKw: number;
      nightKw: number;
      weekendFactor: number;
    }>;
  }> = [
    {
      id: 'BLD-ACA',
      name: 'Academic Block',
      code: 'ACA',
      floors: ['Ground Floor', 'First Floor', 'Second Floor'],
      areaSqm: 6400,
      hours: '08:00 – 18:30 IST',
      pos: { x: 40, y: 40, w: 220, h: 120 },
      desc: 'Primary lecture halls, undergraduate computer labs, and central faculty corridors.',
      circuits: [
        {
          name: 'Classroom lighting',
          category: 'Lighting',
          areaName: 'Lecture Wing A & B',
          areaType: 'Classroom',
          floorIdx: 1,
          isShared: false,
          ratedKw: 18,
          dayKw: 9.2,
          nightKw: 0.3,
          weekendFactor: 0.18,
        },
        {
          name: 'HVAC and fans',
          category: 'HVAC',
          areaName: 'Central Lecture Halls',
          areaType: 'Classroom',
          floorIdx: 1,
          isShared: false,
          ratedKw: 48,
          dayKw: 26.5,
          nightKw: 1.6,
          weekendFactor: 0.22,
        },
        {
          name: 'Computer laboratory loads',
          category: 'IT & Labs',
          areaName: 'CS Lab Complex 201',
          areaType: 'Laboratory',
          floorIdx: 2,
          isShared: false,
          ratedKw: 36,
          dayKw: 19.4,
          nightKw: 3.1,
          weekendFactor: 0.35,
        },
        {
          name: 'Common-area loads',
          category: 'Common Feeder',
          areaName: 'Atrium & Stairwells',
          areaType: 'Common Area',
          floorIdx: 0,
          isShared: true,
          ratedKw: 16,
          dayKw: 7.8,
          nightKw: 2.9,
          weekendFactor: 0.65,
        },
      ],
    },
    {
      id: 'BLD-BSN',
      name: 'BSN Block',
      code: 'BSN',
      floors: ['Ground Floor', 'First Floor', 'Second Floor'],
      areaSqm: 4850,
      hours: '08:30 – 18:00 IST',
      pos: { x: 300, y: 40, w: 210, h: 120 },
      desc: 'Management classrooms, seminar rooms, faculty offices, and shared utility feeders.',
      circuits: [
        {
          name: 'Lighting',
          category: 'Lighting',
          areaName: 'North Classroom Bay',
          areaType: 'Classroom',
          floorIdx: 1,
          isShared: false,
          ratedKw: 15,
          dayKw: 7.6,
          nightKw: 0.5,
          weekendFactor: 0.2,
        },
        {
          name: 'HVAC and fans',
          category: 'HVAC',
          areaName: 'Seminar & Office Wing',
          areaType: 'Classroom',
          floorIdx: 2,
          isShared: false,
          ratedKw: 40,
          dayKw: 21.0,
          nightKw: 2.1,
          weekendFactor: 0.25,
        },
        {
          name: 'Plug loads',
          category: 'Plug Loads',
          areaName: 'Faculty & Workstation Bay',
          areaType: 'Classroom',
          floorIdx: 1,
          isShared: false,
          ratedKw: 20,
          dayKw: 9.8,
          nightKw: 1.4,
          weekendFactor: 0.3,
        },
        {
          name: 'Shared-area feeder',
          category: 'Shared Feeder',
          areaName: 'Lobby, Lift & Corridor Sub-bus',
          areaType: 'Common Area',
          floorIdx: 0,
          isShared: true,
          ratedKw: 18,
          dayKw: 8.4,
          nightKw: 3.2,
          weekendFactor: 0.72,
        },
      ],
    },
    {
      id: 'BLD-CVR',
      name: 'CV Raman Block',
      code: 'CVR',
      floors: ['Ground Floor', 'First Floor', 'Second Floor'],
      areaSqm: 5900,
      hours: '08:00 – 20:00 IST',
      pos: { x: 550, y: 40, w: 220, h: 120 },
      desc: 'Applied physics, chemistry, electronics research laboratories, and analytical instrumentation.',
      circuits: [
        {
          name: 'Laboratory loads',
          category: 'IT & Labs',
          areaName: 'Research Lab Suite 104',
          areaType: 'Laboratory',
          floorIdx: 1,
          isShared: false,
          ratedKw: 52,
          dayKw: 24.5,
          nightKw: 4.8,
          weekendFactor: 0.45,
        },
        {
          name: 'Classroom lighting',
          category: 'Lighting',
          areaName: 'Science Lecture Rooms',
          areaType: 'Classroom',
          floorIdx: 2,
          isShared: false,
          ratedKw: 14,
          dayKw: 6.9,
          nightKw: 0.4,
          weekendFactor: 0.2,
        },
        {
          name: 'HVAC and fans',
          category: 'HVAC',
          areaName: 'Lab Chiller & AHU Zone',
          areaType: 'Laboratory',
          floorIdx: 1,
          isShared: false,
          ratedKw: 46,
          dayKw: 25.0,
          nightKw: 3.0,
          weekendFactor: 0.38,
        },
        {
          name: 'Common-area feeder',
          category: 'Shared Feeder',
          areaName: 'Fume Exhaust & Corridors',
          areaType: 'Common Area',
          floorIdx: 0,
          isShared: true,
          ratedKw: 22,
          dayKw: 10.2,
          nightKw: 4.1,
          weekendFactor: 0.68,
        },
      ],
    },
    {
      id: 'BLD-ARC',
      name: 'Architecture Block',
      code: 'ARC',
      floors: ['Ground Floor', 'First Floor', 'Mezzanine Studio'],
      areaSqm: 4300,
      hours: '08:30 – 21:00 IST',
      pos: { x: 140, y: 210, w: 230, h: 120 },
      desc: 'Design studios, CAD drafting bays, model-making workshop, and critique galleries.',
      circuits: [
        {
          name: 'Studio lighting',
          category: 'Lighting',
          areaName: 'North-Lit Design Studio',
          areaType: 'Studio',
          floorIdx: 2,
          isShared: false,
          ratedKw: 18,
          dayKw: 8.8,
          nightKw: 0.6,
          weekendFactor: 0.32,
        },
        {
          name: 'CAD and plug loads',
          category: 'Plug Loads',
          areaName: 'CAD & Plotter Bay',
          areaType: 'Studio',
          floorIdx: 1,
          isShared: false,
          ratedKw: 32,
          dayKw: 16.5,
          nightKw: 2.2,
          weekendFactor: 0.4,
        },
        {
          name: 'HVAC and fans',
          category: 'HVAC',
          areaName: 'Studio Cooling Zone',
          areaType: 'Studio',
          floorIdx: 1,
          isShared: false,
          ratedKw: 34,
          dayKw: 17.8,
          nightKw: 1.3,
          weekendFactor: 0.28,
        },
        {
          name: 'Workshop feeder',
          category: 'Workshop',
          areaName: 'Fabrication & Laser Workshop',
          areaType: 'Workshop',
          floorIdx: 0,
          isShared: true,
          ratedKw: 28,
          dayKw: 11.2,
          nightKw: 1.5,
          weekendFactor: 0.25,
        },
      ],
    },
    {
      id: 'BLD-SJB',
      name: 'Silver Jubilee Block',
      code: 'SJB',
      floors: ['Ground Floor', 'Auditorium Level', 'Second Floor'],
      areaSqm: 5400,
      hours: '08:00 – 19:00 IST',
      pos: { x: 430, y: 210, w: 230, h: 120 },
      desc: 'Main campus auditorium, executive seminar halls, examination wing, and shared student amenities.',
      circuits: [
        {
          name: 'Auditorium and seminar loads',
          category: 'Auditorium',
          areaName: 'Main Auditorium (450 Seats)',
          areaType: 'Auditorium',
          floorIdx: 1,
          isShared: false,
          ratedKw: 60,
          dayKw: 14.5,
          nightKw: 1.1,
          weekendFactor: 0.3,
        },
        {
          name: 'Lighting',
          category: 'Lighting',
          areaName: 'Seminar & Exam Halls',
          areaType: 'Classroom',
          floorIdx: 2,
          isShared: false,
          ratedKw: 16,
          dayKw: 7.4,
          nightKw: 0.5,
          weekendFactor: 0.22,
        },
        {
          name: 'HVAC and fans',
          category: 'HVAC',
          areaName: 'Auditorium & Seminar HVAC',
          areaType: 'Auditorium',
          floorIdx: 1,
          isShared: false,
          ratedKw: 54,
          dayKw: 19.6,
          nightKw: 1.7,
          weekendFactor: 0.28,
        },
        {
          name: 'Shared facilities',
          category: 'Shared Feeder',
          areaName: 'Cafeteria & Student Lounge',
          areaType: 'Common Area',
          floorIdx: 0,
          isShared: true,
          ratedKw: 24,
          dayKw: 12.1,
          nightKw: 3.4,
          weekendFactor: 0.65,
        },
      ],
    },
  ];

  const buildings: Building[] = [];
  const floors: Floor[] = [];
  const areas: Area[] = [];
  const circuits: Circuit[] = [];
  const meters: Meter[] = [];
  const channels: MeterChannel[] = [];
  const gateways: Gateway[] = [];

  buildingSpecs.forEach((spec, bIdx) => {
    const mainMeterId = `MTR-${spec.code}-MAIN`;
    const subMeter1Id = `MTR-${spec.code}-SUB1`;
    const subMeter2Id = `MTR-${spec.code}-SUB2`;
    const gwId = `GW-ESP32-${spec.code}`;

    buildings.push({
      id: spec.id,
      campusId: campus.id,
      name: spec.name,
      code: spec.code,
      mainMeterId,
      floorCount: spec.floors.length,
      grossAreaSqm: spec.areaSqm,
      operatingHours: spec.hours,
      schematicPosition: spec.pos,
      description: spec.desc,
      dataStatus: 'SIMULATED',
    });

    const gwStatus: Gateway['heartbeatStatus'] =
      spec.code === 'BSN' ? 'Warning' : 'Online';

    gateways.push({
      id: gwId,
      buildingId: spec.id,
      buildingName: spec.name,
      deviceIdentity: `ESP32-S3-${spec.code}-01`,
      hardwareModel: 'ESP32-S3 + MAX485 RS485 Transceiver (Simulated)',
      rs485Port: 'UART2 / 9600-8N1',
      protocol: 'Modbus RTU over RS485',
      uplink: 'MQTT / Wi-Fi',
      firmwareVersion: 'v2.4.1-sim',
      registerMapVersion: 'MODBUS-EM6400-v1.3',
      pollingIntervalSec: 15,
      heartbeatStatus: gwStatus,
      lastSeen:
        spec.code === 'BSN'
          ? '2026-12-08T23:42:00+05:30'
          : '2026-12-08T23:59:30+05:30',
      localBufferUsedPct: spec.code === 'BSN' ? 34 : 6 + bIdx * 2,
      bufferedRecords: spec.code === 'BSN' ? 128 : 4,
      connectedMeterCount: 3,
      packetLossPct: spec.code === 'BSN' ? 3.8 : 0.2,
      dataStatus: 'SIMULATED',
    });

    meters.push(
      {
        id: mainMeterId,
        buildingId: spec.id,
        gatewayId: gwId,
        name: `${spec.name} Main Reference Meter`,
        kind: 'Main Meter Reference',
        modbusAddress: 1,
        rs485Bus: `RS485-${spec.code}-BUS1`,
        firmwareVersion: 'EM-REF-3.1-sim',
        registerMapVersion: 'REG-MAIN-v2.0',
        pollingIntervalSec: 15,
        healthStatus: 'Online',
        lastSeen: '2026-12-08T23:59:30+05:30',
        dataStatus: 'SIMULATED',
      },
      {
        id: subMeter1Id,
        buildingId: spec.id,
        gatewayId: gwId,
        name: `${spec.code} Submeter Panel A`,
        kind: 'Submeter',
        modbusAddress: 2,
        rs485Bus: `RS485-${spec.code}-BUS1`,
        firmwareVersion: 'SUB-2.8-sim',
        registerMapVersion: 'REG-SUB-v1.4',
        pollingIntervalSec: 15,
        healthStatus: 'Online',
        lastSeen: '2026-12-08T23:59:30+05:30',
        dataStatus: 'SIMULATED',
      },
      {
        id: subMeter2Id,
        buildingId: spec.id,
        gatewayId: gwId,
        name: `${spec.code} Submeter Panel B`,
        kind: 'Submeter',
        modbusAddress: 3,
        rs485Bus: `RS485-${spec.code}-BUS1`,
        firmwareVersion: 'SUB-2.8-sim',
        registerMapVersion: 'REG-SUB-v1.4',
        pollingIntervalSec: 15,
        healthStatus: spec.code === 'BSN' ? 'Delayed' : 'Online',
        lastSeen:
          spec.code === 'BSN'
            ? '2026-12-08T22:45:00+05:30'
            : '2026-12-08T23:59:30+05:30',
        dataStatus: 'SIMULATED',
      }
    );

    channels.push({
      id: `CH-${spec.code}-MAIN`,
      meterId: mainMeterId,
      buildingId: spec.id,
      circuitId: `MAIN-${spec.code}`,
      channelNumber: 0,
      phase: '3-Phase',
      ctRatio: '400/5A',
      label: `${spec.code} Main Incomer`,
      isMainReference: true,
    });

    const floorIds: string[] = [];
    spec.floors.forEach((flName, fIdx) => {
      const flId = `FLR-${spec.code}-${fIdx}`;
      floorIds.push(flId);
      floors.push({
        id: flId,
        buildingId: spec.id,
        name: flName,
        level: fIdx,
      });
    });

    spec.circuits.forEach((cSpec, cIdx) => {
      const floorId = floorIds[cSpec.floorIdx] ?? floorIds[0];
      const areaId = `AREA-${spec.code}-${cIdx + 1}`;
      const circuitId = `CIR-${spec.code}-0${cIdx + 1}`;
      const meterId = cIdx < 2 ? subMeter1Id : subMeter2Id;
      const channelId = `CH-${spec.code}-0${cIdx + 1}`;

      areas.push({
        id: areaId,
        floorId,
        buildingId: spec.id,
        name: cSpec.areaName,
        areaType: cSpec.areaType,
        capacityBand: cSpec.areaType === 'Auditorium' ? '300-450' : '40-120',
      });

      circuits.push({
        id: circuitId,
        buildingId: spec.id,
        floorId,
        areaId,
        name: cSpec.name,
        category: cSpec.category,
        meterId,
        channelId,
        isSharedFeeder: cSpec.isShared,
        mappingStatus: cSpec.isShared ? 'Shared Feeder' : 'Synthetic Demo Mapping',
        ratedCapacityKw: cSpec.ratedKw,
        expectedDaytimeKw: cSpec.dayKw,
        expectedNightBaseloadKw: cSpec.nightKw,
        weekendFactor: cSpec.weekendFactor,
        notes: cSpec.isShared
          ? 'Shared distribution feeder; synthetic attribution across common zones.'
          : 'Synthetic demo circuit mapping; subject to physical breaker verification.',
        dataStatus: 'SIMULATED',
      });

      channels.push({
        id: channelId,
        meterId,
        buildingId: spec.id,
        circuitId,
        channelNumber: (cIdx % 2) + 1,
        phase: '3-Phase',
        ctRatio: cSpec.ratedKw > 30 ? '200/5A' : '100/5A',
        label: `${spec.code} Ch${cIdx + 1} - ${cSpec.name}`,
        isMainReference: false,
      });
    });
  });

  // Generate 7 days of 15-min readings ending at 2026-12-09T00:00:00+05:30
  const endMs = Date.parse(DEMO_ANCHOR_ISO);
  const startMs = endMs - DAYS_WINDOW * 24 * 60 * 60 * 1000;
  const totalSlots = DAYS_WINDOW * INTERVALS_PER_DAY; // 672
  const baseReadings: Reading[] = [];

  const cumulativeByCircuit = new Map<string, number>();
  circuits.forEach((c, idx) => cumulativeByCircuit.set(c.id, 1200 + idx * 340));

  for (let slot = 0; slot < totalSlots; slot++) {
    const slotMs = startMs + slot * 15 * 60 * 1000;
    const ts = formatIstIso(slotMs);
    const { dateStr, hour, minute, isWeekend } = getIstDateParts(ts);
    const timeDecimal = hour + minute / 60;

    // Daytime campus occupancy curve (peaks 10:00 - 16:30)
    let curve = 0;
    if (timeDecimal >= 8 && timeDecimal <= 18.5) {
      const norm = (timeDecimal - 8) / 10.5;
      curve = Math.sin(norm * Math.PI);
      curve = Math.max(0.25, curve);
    } else if (timeDecimal > 18.5 && timeDecimal < 19.0) {
      curve = 0.1;
    }

    for (const circuit of circuits) {
      const weekendMult = isWeekend ? circuit.weekendFactor : 1;
      const expectedKw = Number(
        (
          circuit.expectedNightBaseloadKw +
          (circuit.expectedDaytimeKw - circuit.expectedNightBaseloadKw) * curve * weekendMult
        ).toFixed(2)
      );

      // Normal slight stochastic variation +-8%
      const noise = 1 + (rand() - 0.5) * 0.14;
      let observedKw: number | null = Number(Math.max(0.1, expectedKw * noise).toFixed(2));
      let qualityFlag: Reading['qualityFlag'] = 'VALID';
      let scenarioTag: string | undefined;
      let derivedKw: number | null | undefined;
      let derivedKwh: number | null | undefined;
      let correctionReason: string | undefined;

      // Embed 6 coherent deterministic anomalies across the 5 buildings:
      // 1) After-hours persistence: Academic Block Classroom lighting on 2026-12-08 19:00-23:00 (4 hours @ 1.8 kW vs 0.3 kW idle => 6.0 kWh)
      if (
        circuit.id === 'CIR-ACA-01' &&
        dateStr === '2026-12-08' &&
        hour >= 19 &&
        hour < 23
      ) {
        observedKw = 1.8; // 1.8 kW * 4h = 7.2 kWh vs 0.3 kW * 4h = 1.2 kWh => 6.0 kWh potential
        scenarioTag = 'after_hours_persistence_aca';
      }

      // 2) Unoccupied-area demand: Architecture Block Studio lighting on 2026-12-08 13:00-15:30
      if (
        circuit.id === 'CIR-ARC-01' &&
        dateStr === '2026-12-08' &&
        hour >= 13 &&
        (hour < 15 || (hour === 15 && minute < 30))
      ) {
        observedKw = Number((6.4 + rand() * 0.4).toFixed(2));
        scenarioTag = 'unoccupied_area_demand_arc';
      }

      // 3) Unexpected demand spike: CV Raman Block Laboratory loads on 2026-12-08 15:00-15:45
      if (
        circuit.id === 'CIR-CVR-01' &&
        dateStr === '2026-12-08' &&
        hour === 15 &&
        minute < 45
      ) {
        observedKw = Number((41.8 + rand() * 2.1).toFixed(2));
        scenarioTag = 'unexpected_demand_spike_cvr';
      }

      // 4) Continuous base-load drift: BSN Block HVAC & fans nights of Dec 06, 07, 08 (00:00-05:30)
      if (
        circuit.id === 'CIR-BSN-02' &&
        (dateStr === '2026-12-06' || dateStr === '2026-12-07' || dateStr === '2026-12-08') &&
        hour >= 0 &&
        hour < 6
      ) {
        observedKw = Number((6.3 + rand() * 0.45).toFixed(2));
        scenarioTag = 'baseload_drift_bsn';
      }

      // 5) Schedule mismatch: Silver Jubilee Block Auditorium on 2026-12-08 19:30-21:00
      if (
        circuit.id === 'CIR-SJB-01' &&
        dateStr === '2026-12-08' &&
        ((hour === 19 && minute >= 30) || hour === 20)
      ) {
        observedKw = Number((22.4 + rand() * 1.1).toFixed(2));
        scenarioTag = 'schedule_mismatch_sjb';
      }

      // 6) Data-health anomalies: BSN Block Plug loads (CIR-BSN-03) missing/stale window Dec 08 22:45-23:45
      if (
        circuit.id === 'CIR-BSN-03' &&
        dateStr === '2026-12-08' &&
        ((hour === 22 && minute >= 45) || (hour === 23 && minute < 45))
      ) {
        observedKw = null;
        qualityFlag = minute === 45 && hour === 22 ? 'STALE' : 'MISSING';
        derivedKw = expectedKw;
        derivedKwh = Number((expectedKw * 0.25).toFixed(3));
        correctionReason = 'Capped linear counterfactual estimate stored in derived layer; raw remains null.';
        scenarioTag = 'data_health_bsn';
      }

      // Also inject 1 cumulative reset event on SJB Shared facilities on Dec 07 03:00
      if (
        circuit.id === 'CIR-SJB-04' &&
        dateStr === '2026-12-07' &&
        hour === 3 &&
        minute === 0
      ) {
        qualityFlag = 'CUMULATIVE_RESET';
        cumulativeByCircuit.set(circuit.id, 0);
        derivedKw = observedKw;
        derivedKwh = observedKw !== null ? Number((observedKw * 0.25).toFixed(3)) : null;
        correctionReason = 'Meter cumulative register reset detected; interval energy preserved from demand.';
      }

      // Historical verified scenario on Dec 06 19:00-23:00 in Academic Block (CIR-ACA-01) post-action low baseline
      if (
        circuit.id === 'CIR-ACA-01' &&
        dateStr === '2026-12-06' &&
        hour >= 19 &&
        hour < 23
      ) {
        observedKw = 0.3; // 0.3 kW * 4h = 1.2 kWh post-action measured!
        scenarioTag = 'verified_post_action_aca';
      }

      const intervalKwh = observedKw !== null ? Number((observedKw * 0.25).toFixed(3)) : null;
      const prevCum = cumulativeByCircuit.get(circuit.id) ?? 1000;
      const nextCum =
        intervalKwh !== null ? Number((prevCum + intervalKwh).toFixed(3)) : null;
      if (nextCum !== null) {
        cumulativeByCircuit.set(circuit.id, nextCum);
      }

      baseReadings.push({
        id: `RD-${circuit.id}-${slot}`,
        timestamp: ts,
        buildingId: circuit.buildingId,
        circuitId: circuit.id,
        meterId: circuit.meterId,
        channelId: circuit.channelId,
        activePowerKw: observedKw,
        energyKwh: intervalKwh,
        cumulativeKwh: nextCum,
        expectedBaselineKw: expectedKw,
        qualityFlag,
        isRawImmutable: true,
        derivedCorrectedKw: derivedKw,
        derivedCorrectedKwh: derivedKwh,
        correctionReason,
        scenarioTag,
        dataStatus: 'SIMULATED',
      });
    }
  }

  // Schedules across the 5 buildings for Dec 02 - Dec 09
  const schedules: Schedule[] = [];
  const dayDates = Array.from({ length: 8 }, (_, idx) => {
    const ms = startMs + idx * 24 * 60 * 60 * 1000;
    return getIstDateParts(formatIstIso(ms));
  });

  dayDates.forEach((dInfo) => {
    if (!dInfo.isWeekend) {
      schedules.push(
        {
          id: `SCH-ACA-1-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '08:30',
          end_time: '17:30',
          building: 'Academic Block',
          floor: 'First Floor',
          room_or_area: 'Lecture Wing A & B',
          section: 'CSE-3A / ECE-2B',
          session_type: 'Lecture',
          owner_role_optional: 'Academic Dean Office',
          special_session_flag: false,
          approved_override: false,
          notes: 'Regular daytime academic timetable',
        },
        {
          id: `SCH-ACA-2-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '09:00',
          end_time: '18:00',
          building: 'Academic Block',
          floor: 'Second Floor',
          room_or_area: 'CS Lab Complex 201',
          section: 'CSE-Labs',
          session_type: 'Lab',
          owner_role_optional: 'Lab Coordinator',
          special_session_flag: false,
          approved_override: false,
        },
        {
          id: `SCH-BSN-1-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '09:00',
          end_time: '17:00',
          building: 'BSN Block',
          floor: 'First Floor',
          room_or_area: 'North Classroom Bay',
          section: 'MBA-1 & BBA-2',
          session_type: 'Lecture',
          owner_role_optional: 'BSN Timetable Cell',
          special_session_flag: false,
          approved_override: false,
        },
        {
          id: `SCH-CVR-1-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '08:30',
          end_time: '19:00',
          building: 'CV Raman Block',
          floor: 'First Floor',
          room_or_area: 'Research Lab Suite 104',
          section: 'Physics & Electronics PG',
          session_type: 'Lab',
          owner_role_optional: 'Dr. R. Subramanian',
          special_session_flag: false,
          approved_override: false,
        },
        {
          id: `SCH-ARC-1-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '09:00',
          end_time: '12:30',
          building: 'Architecture Block',
          floor: 'Mezzanine Studio',
          room_or_area: 'North-Lit Design Studio',
          section: 'B.Arch Studio III',
          session_type: 'Studio',
          owner_role_optional: 'Studio Chair',
          special_session_flag: false,
          approved_override: false,
          notes: 'Afternoon break 12:30-15:30 vacant for jury setup',
        },
        {
          id: `SCH-SJB-1-${dInfo.dateStr}`,
          date: dInfo.dateStr,
          day: dInfo.dayName,
          start_time: '10:00',
          end_time: '17:00',
          building: 'Silver Jubilee Block',
          floor: 'Auditorium Level',
          room_or_area: 'Main Auditorium (450 Seats)',
          section: 'Guest Symposium',
          session_type: 'Seminar',
          owner_role_optional: 'Events Office',
          special_session_flag: false,
          approved_override: false,
        }
      );
    }
  });

  // Special approved overnight lab session in CV Raman Block on Dec 07
  schedules.push({
    id: 'SCH-CVR-OVR-2026-12-07',
    date: '2026-12-07',
    day: 'Mon',
    start_time: '20:00',
    end_time: '23:30',
    building: 'CV Raman Block',
    floor: 'First Floor',
    room_or_area: 'Research Lab Suite 104',
    section: 'Thermal Calibration Batch',
    session_type: 'Lab',
    owner_role_optional: 'Research Dean',
    special_session_flag: true,
    approved_override: true,
    notes: 'Approved overnight thermal chamber run',
  });

  const overrides: ScheduleOverride[] = [
    {
      id: 'OVR-CVR-001',
      building: 'CV Raman Block',
      floor: 'First Floor',
      room_or_area: 'Research Lab Suite 104',
      date: '2026-12-07',
      start_time: '20:00',
      end_time: '23:30',
      reason: 'Approved postgraduate thermal calibration run',
      approvedBy: 'Prof. N. Kulkarni (Administrator)',
      approvedAt: '2026-12-07T16:15:00+05:30',
      status: 'Approved',
    },
    {
      id: 'OVR-ARC-002',
      building: 'Architecture Block',
      floor: 'First Floor',
      room_or_area: 'CAD & Plotter Bay',
      date: '2026-12-09',
      start_time: '18:30',
      end_time: '22:00',
      reason: 'Final semester thesis jury portfolio printing',
      approvedBy: 'HOD Architecture',
      approvedAt: '2026-12-08T17:40:00+05:30',
      status: 'Approved',
    },
  ];

  // Occupancy observations (demonstrating PRESENT, ABSENT, COARSE OCCUPANCY BAND, UNKNOWN — never EMPTY)
  const occupancy: OccupancyObservation[] = [
    {
      id: 'OCC-ACA-01',
      timestamp: '2026-12-08T21:30:00+05:30',
      buildingId: 'BLD-ACA',
      areaId: 'AREA-ACA-1',
      areaName: 'Lecture Wing A & B',
      state: 'ABSENT',
      coarseBand: '0%',
      source: 'Timetable Proxy',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'OCC-ARC-01',
      timestamp: '2026-12-08T14:00:00+05:30',
      buildingId: 'BLD-ARC',
      areaId: 'AREA-ARC-1',
      areaName: 'North-Lit Design Studio',
      state: 'ABSENT',
      coarseBand: '0%',
      source: 'Simulated Room Sensor',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'OCC-CVR-01',
      timestamp: '2026-12-08T15:15:00+05:30',
      buildingId: 'BLD-CVR',
      areaId: 'AREA-CVR-1',
      areaName: 'Research Lab Suite 104',
      state: 'COARSE OCCUPANCY BAND',
      coarseBand: '26-60%',
      source: 'Simulated Room Sensor',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'OCC-BSN-02',
      timestamp: '2026-12-08T02:30:00+05:30',
      buildingId: 'BLD-BSN',
      areaId: 'AREA-BSN-2',
      areaName: 'Seminar & Office Wing',
      state: 'ABSENT',
      coarseBand: '0%',
      source: 'Timetable Proxy',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'OCC-SJB-01',
      timestamp: '2026-12-08T20:00:00+05:30',
      buildingId: 'BLD-SJB',
      areaId: 'AREA-SJB-1',
      areaName: 'Main Auditorium (450 Seats)',
      state: 'UNKNOWN',
      source: 'Unavailable',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'OCC-ACA-03',
      timestamp: '2026-12-08T11:00:00+05:30',
      buildingId: 'BLD-ACA',
      areaId: 'AREA-ACA-3',
      areaName: 'CS Lab Complex 201',
      state: 'PRESENT',
      coarseBand: '61-100%',
      source: 'Timetable Proxy',
      dataStatus: 'SIMULATED',
    },
  ];

  const tariff: Tariff = {
    id: 'TRF-2026-V1',
    name: 'Campus Commercial HT Marginal Tariff (Demo)',
    version: 'TARIFF-KA-HT-v2026.1',
    marginalRateInrPerKwh: 8.0,
    effectiveFrom: '2026-04-01',
    currency: 'INR',
    notes: 'Illustrative ₹8.00/kWh marginal rate from WattWise dossier.',
  };

  const emissionFactor: EmissionFactor = {
    id: 'EF-FY2526',
    name: 'India Grid Weighted-Average Emission Factor',
    version: 'CEA-CO2-v2025-26',
    fiscalYear: 'FY 2025–26',
    kgCo2PerKwh: 0.675,
    source: 'WattWise Dossier FY 2025–26 Weighted-Average Demonstration Default',
  };

  const thresholds: DetectionThresholds = {
    afterHoursDeviationPct: 65,
    unoccupiedKwThreshold: 2.5,
    spikeZScoreMultiplier: 1.65,
    baseloadDriftPct: 75,
    staleDataMinutes: 30,
    completenessTargetPct: 98,
  };

  const commercialAssumptions: CommercialAssumptions = {
    buildingCount: 5,
    annualElectricityBillInr: 4800000,
    annualSaasPerBuildingInr: 30000,
    performanceFeePct: 20,
    annualPerformanceFeeCapInr: 500000,
    selectedSavingsRatePct: 5,
    hardwareAndInstallCostInr: 0,
    hardwareAndInstallExclusionNote:
      'Default model sets Hardware & Installation to ₹0 (SaaS + verified savings fee only); enter capex above to model turnkey retrofit payback.',
  };

  const users: User[] = [
    {
      id: 'USR-01',
      name: 'Aarav Mehta',
      email: 'aarav.mehta@wattwise.demo',
      role: 'Administrator',
      department: 'Campus Energy Cell',
      active: true,
    },
    {
      id: 'USR-02',
      name: 'Priya Nair',
      email: 'priya.nair@wattwise.demo',
      role: 'Action Approver',
      department: 'Estate & Facilities',
      active: true,
    },
    {
      id: 'USR-03',
      name: 'Rohan Kulkarni',
      email: 'rohan.k@wattwise.demo',
      role: 'Reviewer',
      department: 'Operations Engineering',
      active: true,
    },
    {
      id: 'USR-04',
      name: 'Dr. Kavita Rao',
      email: 'kavita.rao@wattwise.demo',
      role: 'Viewer',
      department: 'Sustainability Committee',
      active: true,
    },
  ];

  // Pre-seeded illustrative Verified Action + Verification + Savings Passport + Green Ledger entries
  // Anchored to the dossier's 7.2 kWh -> 1.2 kWh = 6.0 kWh / ₹48 / 4.05 kg CO2 illustrative verification scenario!
  const initialActions: Action[] = [
    {
      id: 'ACT-WW-001',
      anomalyId: 'ANM-SEED-ACA-PREV',
      buildingId: 'BLD-ACA',
      buildingName: 'Academic Block',
      circuitId: 'CIR-ACA-01',
      circuitName: 'Classroom lighting',
      stage: 'Verification',
      priority: 'High',
      disposition: 'Valid issue',
      dispositionReason: 'Classroom lighting banks left energized 19:00–23:00 (4h @ 1.8 kW vs 0.3 kW idle) after evening sweep.',
      recommendedAction: 'Enforce 20:30 security sweep checklist and post-class breaker isolation check',
      owner: 'Ramesh S. (Electrical Supervisor)',
      reviewerName: 'Rohan Kulkarni',
      reviewedAt: '2026-12-06T09:40:00+05:30',
      status: 'Verified',
      createdAt: '2026-12-06T09:15:00+05:30',
      updatedAt: '2026-12-07T09:00:00+05:30',
      approvedBy: 'Priya Nair',
      approvedAt: '2026-12-06T10:30:00+05:30',
      completedAt: '2026-12-06T18:00:00+05:30',
      completionNotes: 'Security evening lockup sign-off deployed across Lecture Wings A & B.',
      dueDate: '2026-12-07',
      notes: 'Evening security walkthrough added for Lecture Wing A & B at 20:30 IST.',
      history: [
        {
          timestamp: '2026-12-06T09:15:00+05:30',
          stage: 'Alert created',
          actor: 'WattWise Rules Engine',
          role: 'Reviewer',
          summary: 'Detected 7.2 kWh evening draw vs 1.2 kWh expected baseline.',
        },
        {
          timestamp: '2026-12-06T09:40:00+05:30',
          stage: 'Disposition',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Classified as Valid issue — unscheduled lighting persistence.',
        },
        {
          timestamp: '2026-12-06T10:30:00+05:30',
          stage: 'Action approval',
          actor: 'Priya Nair',
          role: 'Action Approver',
          summary: 'Approved human walkthrough checklist (no automated switching).',
        },
        {
          timestamp: '2026-12-06T18:00:00+05:30',
          stage: 'Completion',
          actor: 'Ramesh S.',
          role: 'Reviewer',
          summary: 'Floor sweep protocol implemented before 20:30 lockup.',
        },
        {
          timestamp: '2026-12-07T09:00:00+05:30',
          stage: 'Verification',
          actor: 'WattWise M&V Engine',
          role: 'Action Approver',
          summary: 'Demo verification computed 6.0 kWh difference (₹48, 4.05 kg CO2) — SIMULATED.',
        },
      ],
      dataStatus: 'SIMULATED',
    },
    {
      id: 'ACT-WW-002',
      anomalyId: 'ANM-BSN-DRIFT-01',
      buildingId: 'BLD-BSN',
      buildingName: 'BSN Block',
      circuitId: 'CIR-BSN-02',
      circuitName: 'HVAC and fans',
      stage: 'Assignment',
      priority: 'High',
      disposition: 'Valid issue',
      dispositionReason: 'Overnight AHU damper/fan operation persisting 00:00–05:30 without occupancy.',
      recommendedAction: 'Inspect AHU timer schedule and verify damper manual override switch position',
      owner: 'Suresh K. (HVAC Technician)',
      reviewerName: 'Rohan Kulkarni',
      reviewedAt: '2026-12-08T09:15:00+05:30',
      status: 'In Progress',
      createdAt: '2026-12-08T08:45:00+05:30',
      updatedAt: '2026-12-08T14:00:00+05:30',
      approvedBy: 'Priya Nair',
      approvedAt: '2026-12-08T11:20:00+05:30',
      dueDate: '2026-12-10',
      notes: 'Inspection scheduled for BSN Seminar & Office Wing AHU controller.',
      history: [
        {
          timestamp: '2026-12-08T08:45:00+05:30',
          stage: 'Alert created',
          actor: 'WattWise Rules Engine',
          role: 'Reviewer',
          summary: 'Continuous base-load drift detected across 3 nights (+4.2 kW).',
        },
        {
          timestamp: '2026-12-08T09:15:00+05:30',
          stage: 'Human review',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Reviewer assigned & alert accepted against after-hours timetable.',
        },
        {
          timestamp: '2026-12-08T11:20:00+05:30',
          stage: 'Action approval',
          actor: 'Priya Nair',
          role: 'Action Approver',
          summary: 'Approved technician inspection and manual schedule verification.',
        },
        {
          timestamp: '2026-12-08T14:00:00+05:30',
          stage: 'Assignment',
          actor: 'Suresh K. (HVAC Technician)',
          role: 'Reviewer',
          summary: 'Field work started on BSN Seminar Wing AHU BMS timer.',
        },
      ],
      dataStatus: 'SIMULATED',
    },
    {
      id: 'ACT-WW-003',
      anomalyId: 'ANM-ARC-UNOCC-01',
      buildingId: 'BLD-ARC',
      buildingName: 'Architecture Block',
      circuitId: 'CIR-ARC-01',
      circuitName: 'Studio lighting',
      stage: 'Action approval',
      priority: 'Medium',
      disposition: 'Valid issue',
      dispositionReason: 'Midday drafting studio banks running despite scheduled studio recess (CO2/PIR ABSENT).',
      recommendedAction: 'Audit shared feeder sub-circuits and post energy shutdown signage',
      owner: 'Anita Rao (Building Coordinator)',
      reviewerName: 'Rohan Kulkarni',
      reviewedAt: '2026-12-07T16:15:00+05:30',
      status: 'Awaiting Approval',
      createdAt: '2026-12-07T16:00:00+05:30',
      updatedAt: '2026-12-07T16:15:00+05:30',
      dueDate: '2026-12-08',
      notes: 'Proposed zone-level light switch labelling for Third-Floor Architecture Studio.',
      history: [
        {
          timestamp: '2026-12-07T16:00:00+05:30',
          stage: 'Alert created',
          actor: 'WattWise Rules Engine',
          role: 'Reviewer',
          summary: 'Unoccupied-area demand persisting for 2h 30m in Studio Wing.',
        },
        {
          timestamp: '2026-12-07T16:15:00+05:30',
          stage: 'Disposition',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Proposed corrective signage & studio switch isolation protocol.',
        },
      ],
      dataStatus: 'SIMULATED',
    },
    {
      id: 'ACT-WW-004',
      anomalyId: 'ANM-SEED-CVR-SPIKE',
      buildingId: 'BLD-CVR',
      buildingName: 'CV Raman Block',
      circuitId: 'CIR-CVR-02',
      circuitName: 'Laboratory loads',
      stage: 'Verification',
      priority: 'Critical',
      disposition: 'Valid issue',
      dispositionReason: 'Simultaneous compressor + furnace startup produced 41.8 kW demand spike (+108%).',
      recommendedAction: 'Stagger high-draw laboratory equipment startup windows to prevent peak demand spike',
      owner: 'Dr. Vinay M. (Lab In-Charge)',
      reviewerName: 'Rohan Kulkarni',
      reviewedAt: '2026-12-08T16:05:00+05:30',
      status: 'Awaiting Verification',
      createdAt: '2026-12-08T15:50:00+05:30',
      updatedAt: '2026-12-09T08:30:00+05:30',
      approvedBy: 'Priya Nair',
      approvedAt: '2026-12-08T16:30:00+05:30',
      completedAt: '2026-12-09T08:15:00+05:30',
      completionNotes: 'Bench startup staggered into 15-minute lab batches (Bay A 09:00, Bay B 09:15); ready for M&V.',
      dueDate: '2026-12-10',
      notes: 'Field batching SOP posted inside High-Voltage Testing Lab.',
      history: [
        {
          timestamp: '2026-12-08T15:50:00+05:30',
          stage: 'Alert created',
          actor: 'WattWise Rules Engine',
          role: 'Reviewer',
          summary: 'Unexpected demand spike reached 41.8 kW vs 20.1 kW expected baseline.',
        },
        {
          timestamp: '2026-12-08T16:05:00+05:30',
          stage: 'Disposition',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Accepted spike alert; proposed staggered startup SOP.',
        },
        {
          timestamp: '2026-12-08T16:30:00+05:30',
          stage: 'Action approval',
          actor: 'Priya Nair',
          role: 'Action Approver',
          summary: 'Approved manual bench scheduling trial (no automated interlock change).',
        },
        {
          timestamp: '2026-12-09T08:15:00+05:30',
          stage: 'Completion',
          actor: 'Dr. Vinay M. (Lab In-Charge)',
          role: 'Reviewer',
          summary: 'Staggered startup SOP enacted across both bays.',
        },
        {
          timestamp: '2026-12-09T08:30:00+05:30',
          stage: 'Verification',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Verification initiated; awaiting counterfactual M&V window close.',
        },
      ],
      dataStatus: 'SIMULATED',
    },
    {
      id: 'ACT-WW-005',
      anomalyId: 'ANM-SJB-SCHED-01',
      buildingId: 'BLD-SJB',
      buildingName: 'Silver Jubilee Block',
      circuitId: 'CIR-SJB-01',
      circuitName: 'Auditorium and seminar loads',
      stage: 'Human review',
      priority: 'Medium',
      disposition: 'Needs more information',
      dispositionReason: 'Evening seminar AV & stage lighting active 19:30–21:00 IST with UNKNOWN occupancy and no override record.',
      recommendedAction: 'Verify occupancy & update timetable special-session / override log',
      owner: 'Meera Krishnan (Estates Desk)',
      reviewerName: 'Rohan Kulkarni',
      reviewedAt: '2026-12-08T21:25:00+05:30',
      status: 'Pending Review',
      createdAt: '2026-12-08T21:15:00+05:30',
      updatedAt: '2026-12-08T21:25:00+05:30',
      dueDate: '2026-12-10',
      notes: 'Checking Cultural Club event calendar before submitting for formal approval.',
      history: [
        {
          timestamp: '2026-12-08T21:15:00+05:30',
          stage: 'Alert created',
          actor: 'WattWise Rules Engine',
          role: 'Reviewer',
          summary: 'Schedule mismatch detected in Silver Jubilee Auditorium (+11.2 kW).',
        },
        {
          timestamp: '2026-12-08T21:25:00+05:30',
          stage: 'Human review',
          actor: 'Rohan Kulkarni',
          role: 'Reviewer',
          summary: 'Reviewer assigned; confirming if Cultural Club held an unregistered rehearsal.',
        },
      ],
      dataStatus: 'SIMULATED',
    },
  ];

  const initialVerifications: Verification[] = [
    {
      id: 'VER-WW-001',
      actionId: 'ACT-WW-001',
      anomalyId: 'ANM-SEED-ACA-PREV',
      buildingId: 'BLD-ACA',
      circuitId: 'CIR-ACA-01',
      measurementBoundary: 'Academic Block — First Floor — Lecture Wing A & B — Classroom lighting (CH-ACA-01)',
      baselinePeriodStart: '2026-12-05T19:00:00+05:30',
      baselinePeriodEnd: '2026-12-05T23:00:00+05:30',
      reportingPeriodStart: '2026-12-06T19:00:00+05:30',
      reportingPeriodEnd: '2026-12-06T23:00:00+05:30',
      unadjustedBaselineKwh: 7.4,
      scheduleAdjustmentKwh: -0.2,
      operatingHoursAdjustmentKwh: 0.0,
      weatherOrOccupancyAdjustmentKwh: 0.0,
      adjustedCounterfactualBaselineKwh: 7.2,
      postActionMeasuredEnergyKwh: 1.2,
      savingsKwh: 6.0,
      missingDataTreatment: 'Linear Interpolation (Capped 30m)',
      dataCompletenessPct: 100,
      tariffId: tariff.id,
      tariffRateInrPerKwh: 8.0,
      emissionFactorId: emissionFactor.id,
      emissionFactorKgPerKwh: 0.675,
      costImpactInr: 48.0,
      co2ImpactKg: 4.05,
      methodVersion: 'WW-MV-COUNTERFACTUAL-v1.0',
      resultStatus: 'Verified',
      verifiedAt: '2026-12-07T09:00:00+05:30',
      notes: 'Default illustrative M&V demonstration scenario (SIMULATED — not a real-world saving).',
      dataStatus: 'SIMULATED',
    },
  ];

  const initialPassports: SavingsPassport[] = [
    {
      id: 'PASS-WW-001',
      verificationId: 'VER-WW-001',
      ledgerEntryId: 'LDG-WW-001',
      anomalyId: 'ANM-SEED-ACA-PREV',
      building: 'Academic Block',
      circuit: 'Classroom lighting',
      meter: 'MTR-ACA-SUB1',
      channel: 'CH-ACA-01',
      measurementBoundary: 'Academic Block — First Floor — Lecture Wing A & B — Classroom lighting',
      sourceReadingCount: 16,
      timeWindow: '19:00 – 23:00 IST (4h · 16 × 15-min intervals)',
      observedEnergyKwh: 1.2,
      baselineEnergyKwh: 7.2,
      deviationKwh: 6.0,
      scheduleContext: 'Unscheduled / After-Hours (Classes ended 17:30 IST)',
      occupancyContext: 'ABSENT',
      dataQualitySummary: '100% completeness (8/8 intervals VALID, simulated)',
      reviewerRole: 'Reviewer',
      reviewTimestamp: '2026-12-06T09:40:00+05:30',
      disposition: 'Valid issue',
      severity: 'High',
      decisionReason: 'Classroom lighting banks left energized after evening academic schedule.',
      correctiveAction: 'Enforce 20:30 security sweep checklist and post-class breaker isolation check',
      owner: 'Ramesh S. (Electrical Supervisor)',
      approvalTimestamp: '2026-12-06T10:30:00+05:30',
      completionTimestamp: '2026-12-06T18:00:00+05:30',
      actionNotes: 'Evening security walkthrough added for Lecture Wing A & B at 20:30 IST.',
      baselinePeriod: '2026-12-05 19:00–23:00 IST',
      reportingPeriod: '2026-12-06 19:00–23:00 IST',
      adjustedBaselineEnergyKwh: 7.2,
      postActionEnergyKwh: 1.2,
      adjustmentsSummary: 'Schedule adjustment: -0.2 kWh; Operating hours: 0.0 kWh; Occupancy: ABSENT',
      calculationMethod: 'Counterfactual Baseline − Post-Action Measured Energy (WW-MV-COUNTERFACTUAL-v1.0)',
      resultStatus: 'Verified',
      tariffVersion: tariff.version,
      costImpactInr: 48.0,
      emissionFactorVersion: `${emissionFactor.version} (${emissionFactor.fiscalYear})`,
      co2ImpactKg: 4.05,
      calculationVersion: 'WW-MV-CALC-1.0.0',
      sourceReferences: ['RD-CIR-ACA-01-468..475', 'SCH-ACA-1-2026-12-05', 'OCC-ACA-01'],
      reviewerNotes: 'Illustrative demo verification record; retain SIMULATED disclaimer.',
      statusTransitionHistory: initialActions[0].history,
      dataStatus: 'SIMULATED',
    },
  ];

  const initialLedger: LedgerEntry[] = [
    {
      id: 'LDG-WW-001',
      buildingId: 'BLD-ACA',
      buildingName: 'Academic Block',
      circuitId: 'CIR-ACA-01',
      circuitName: 'Classroom lighting',
      anomalyId: 'ANM-SEED-ACA-PREV',
      actionId: 'ACT-WW-001',
      verificationId: 'VER-WW-001',
      passportId: 'PASS-WW-001',
      title: 'Academic Block Classroom Lighting After-Hours Sweep (Demo Verified)',
      ledgerStatus: 'Verified',
      potentialKwh: 6.0,
      estimatedKwh: 6.0,
      measuredDifferenceKwh: 6.0,
      verifiedDemoKwh: 6.0,
      financialImpactInr: 48.0,
      co2ImpactKg: 4.05,
      updatedAt: '2026-12-07T09:00:00+05:30',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'LDG-WW-002',
      buildingId: 'BLD-BSN',
      buildingName: 'BSN Block',
      circuitId: 'CIR-BSN-02',
      circuitName: 'HVAC and fans',
      anomalyId: 'ANM-BSN-DRIFT-01',
      actionId: 'ACT-WW-002',
      title: 'BSN Block Overnight HVAC Baseload Drift Isolation',
      ledgerStatus: 'Estimated',
      potentialKwh: 69.3,
      estimatedKwh: 62.0,
      measuredDifferenceKwh: 0,
      verifiedDemoKwh: 0,
      financialImpactInr: 496.0,
      co2ImpactKg: 41.85,
      updatedAt: '2026-12-08T11:20:00+05:30',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'LDG-WW-003',
      buildingId: 'BLD-ARC',
      buildingName: 'Architecture Block',
      circuitId: 'CIR-ARC-01',
      circuitName: 'Studio lighting',
      anomalyId: 'ANM-ARC-UNOCC-01',
      title: 'Architecture Studio Midday Unoccupied Lighting Shutoff',
      ledgerStatus: 'Potential',
      potentialKwh: 14.5,
      estimatedKwh: 0,
      measuredDifferenceKwh: 0,
      verifiedDemoKwh: 0,
      financialImpactInr: 116.0,
      co2ImpactKg: 9.79,
      updatedAt: '2026-12-08T16:00:00+05:30',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'LDG-WW-004',
      buildingId: 'BLD-SJB',
      buildingName: 'Silver Jubilee Block',
      circuitId: 'CIR-SJB-01',
      circuitName: 'Auditorium and seminar loads',
      anomalyId: 'ANM-SJB-SCHED-01',
      actionId: 'ACT-WW-005',
      title: 'Silver Jubilee Auditorium Unscheduled Evening Load Check',
      ledgerStatus: 'Inconclusive',
      potentialKwh: 31.5,
      estimatedKwh: 0,
      measuredDifferenceKwh: 0,
      verifiedDemoKwh: 0,
      financialImpactInr: 0,
      co2ImpactKg: 0,
      updatedAt: '2026-12-08T21:15:00+05:30',
      dataStatus: 'SIMULATED',
    },
    {
      id: 'LDG-WW-005',
      buildingId: 'BLD-CVR',
      buildingName: 'CV Raman Block',
      circuitId: 'CIR-CVR-02',
      circuitName: 'Laboratory loads',
      anomalyId: 'ANM-SEED-CVR-SPIKE',
      actionId: 'ACT-WW-004',
      title: 'CV Raman High-Voltage Lab Staggered Startup Difference',
      ledgerStatus: 'Measured Difference',
      potentialKwh: 21.7,
      estimatedKwh: 21.7,
      measuredDifferenceKwh: 18.4,
      verifiedDemoKwh: 0,
      financialImpactInr: 147.2,
      co2ImpactKg: 12.42,
      updatedAt: '2026-12-09T08:30:00+05:30',
      dataStatus: 'SIMULATED',
    },
  ];

  const initialNotifications: Notification[] = [
    {
      id: 'NTF-001',
      category: 'High-Severity Anomaly',
      title: 'Critical Spike in CV Raman Block',
      message: 'Laboratory loads peaked at 41.8 kW vs 20.1 kW expected baseline (+108%).',
      buildingName: 'CV Raman Block',
      timestamp: '2026-12-08T15:45:00+05:30',
      severity: 'critical',
      read: false,
      targetRoute: '/anomalies',
    },
    {
      id: 'NTF-002',
      category: 'Data Quality',
      title: 'Missing Telemetry in BSN Block Plug Loads',
      message: 'MTR-BSN-SUB2 reported 4 consecutive missing/stale intervals (22:45–23:45 IST).',
      buildingName: 'BSN Block',
      timestamp: '2026-12-08T23:45:00+05:30',
      severity: 'warning',
      read: false,
      targetRoute: '/data-quality',
    },
    {
      id: 'NTF-003',
      category: 'Unreviewed Alert',
      title: 'Schedule Mismatch in Silver Jubilee Block',
      message: 'Auditorium load active 19:30–21:00 IST with UNKNOWN occupancy and no override.',
      buildingName: 'Silver Jubilee Block',
      timestamp: '2026-12-08T21:05:00+05:30',
      severity: 'warning',
      read: false,
      targetRoute: '/anomalies',
    },
    {
      id: 'NTF-004',
      category: 'Completed Verification',
      title: 'Demo Verification Completed (PASS-WW-001)',
      message: 'Academic Block Classroom lighting demo check: 6.0 kWh / ₹48 / 4.05 kg CO2 (SIMULATED).',
      buildingName: 'Academic Block',
      timestamp: '2026-12-07T09:00:00+05:30',
      severity: 'success',
      read: true,
      targetRoute: '/ledger',
    },
  ];

  const initialAuditEvents: AuditEvent[] = [
    {
      id: 'AUD-001',
      timestamp: '2026-12-07T09:00:00+05:30',
      actor: 'WattWise M&V Engine',
      role: 'Action Approver',
      entityType: 'Verification',
      entityId: 'VER-WW-001',
      action: 'Demo Verification Recorded',
      details: 'Verified simulated difference of 6.0 kWh (7.2 baseline - 1.2 post-action) for ACT-WW-001.',
    },
    {
      id: 'AUD-002',
      timestamp: '2026-12-08T11:20:00+05:30',
      actor: 'Priya Nair',
      role: 'Action Approver',
      entityType: 'Action',
      entityId: 'ACT-WW-002',
      action: 'Action Approved',
      details: 'Approved HVAC damper/timer inspection in BSN Block.',
    },
  ];

  const initialSimulation: SimulationState = {
    simulatedNow: DEMO_ANCHOR_ISO,
    isPaused: true,
    tickCount: 0,
    activeInjections: [],
  };

  return {
    campus,
    buildings,
    floors,
    areas,
    circuits,
    meters,
    channels,
    gateways,
    baseReadings,
    schedules,
    overrides,
    occupancy,
    tariff,
    emissionFactor,
    thresholds,
    commercialAssumptions,
    users,
    initialActions,
    initialVerifications,
    initialPassports,
    initialLedger,
    initialNotifications,
    initialAuditEvents,
    initialSimulation,
  };
}
