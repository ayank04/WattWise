import type { BuildingName } from '../types/domain';

export interface FeederJunctionSpec {
  id: string;
  label: string;
  x: number;
  z: number;
}

export interface BuildingFeederSpec {
  feederId: 'FEEDER-ACA' | 'FEEDER-BSN' | 'FEEDER-CVR' | 'FEEDER-ARC' | 'FEEDER-SJB';
  label: string;
  sourceNode: string;
  destinationBuildingId: 'BLD-ACA' | 'BLD-BSN' | 'BLD-CVR' | 'BLD-ARC' | 'BLD-SJB';
  destinationBuildingName: BuildingName;
  buildingMeterId: string;
  breakerPanelLabel: string;
  cabinetPosition: [number, number, number];
  cabinetRotationY: number;
  /** Smooth 3D underground cable waypoints [x, y, z] starting at Powerhouse Main Distribution Bus */
  waypoints: Array<[number, number, number]>;
  junctions: FeederJunctionSpec[];
}

export interface PowerhouseSpec {
  id: 'POWERHOUSE-MAIN';
  title: string;
  subtitle: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  mainBusOrigin: [number, number, number];
  utilityIntakePoint: [number, number, number];
  backupPowerReference: string;
  conceptualDisclaimer: string;
}

/**
 * Relocated Campus Powerhouse behind unified curved BMSSA Block-2 (#8) and adjacent to
 * the Volleyball & Basketball Court (#10) in the Western Utility Service Compound (-56, +2.5).
 * Accessed via the dedicated Powerhouse Service Spur along z=2.5.
 * All electrical topology is conceptual and data-driven from SIMULATED WattWise metrics.
 */
export const CAMPUS_POWERHOUSE_SPEC: PowerhouseSpec = {
  id: 'POWERHOUSE-MAIN',
  title: 'WattWise Campus Powerhouse',
  subtitle: '11 kV Utility Intake · Step-Down Transformers · Main Distribution Bus',
  x: -56,
  z: 2.5,
  width: 14,
  depth: 13,
  mainBusOrigin: [-49.5, -0.55, 2.5],
  utilityIntakePoint: [-66, 5.2, 2.5],
  backupPowerReference: '500 kVA Conceptual Reference (Institution-Published Campus Facility Spec)',
  conceptualDisclaimer:
    'Conceptual demonstration substation & underground feeder topology; physical cable trenches, transformer ratings, and backup generator capacity are not verified field surveys.',
};

export const BUILDING_FEEDERS: BuildingFeederSpec[] = [
  {
    feederId: 'FEEDER-ARC',
    label: 'Feeder 04 · BMSSA Block-2 (Legacy BLD-ARC)',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-D',
    destinationBuildingId: 'BLD-ARC',
    destinationBuildingName: 'Architecture Block',
    buildingMeterId: 'MTR-ARC-MAIN',
    breakerPanelLabel: 'BMSSA Block-2 Studio & Workshop Panel',
    cabinetPosition: [-29.2, 0, -15.5],
    cabinetRotationY: Math.PI / 2,
    waypoints: [
      [-49.5, -0.55, 2.0],
      [-26.5, -0.7, 2.0],
      [-26.0, -0.7, -15.5],
      [-29.2, -0.65, -15.5],
      [-34.0, -0.5, -15.5],
    ],
    junctions: [
      { id: 'JB-ARC-1', label: 'Powerhouse Spur Tee', x: -26.5, z: 2.0 },
      { id: 'JB-ARC-2', label: 'BMSSA Plaza Feeder Vault', x: -26.0, z: -15.5 },
    ],
  },
  {
    feederId: 'FEEDER-ACA',
    label: 'Feeder 01 · Sir M V Block (Legacy BLD-ACA)',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-A',
    destinationBuildingId: 'BLD-ACA',
    destinationBuildingName: 'Academic Block',
    buildingMeterId: 'MTR-ACA-MAIN',
    breakerPanelLabel: 'Sir M V Block Main LT Switchboard',
    cabinetPosition: [-15.2, 0, -27.2],
    cabinetRotationY: 0,
    waypoints: [
      [-49.5, -0.55, 2.3],
      [-26.5, -0.7, 2.3],
      [-25.5, -0.7, -23.5],
      [-15.2, -0.65, -23.5],
      [-15.2, -0.6, -27.2],
      [-10.0, -0.5, -31.0],
    ],
    junctions: [
      { id: 'JB-ACA-1', label: 'NW Loop Distribution Pit', x: -25.5, z: -23.5 },
      { id: 'JB-ACA-2', label: 'Forecourt Feeder Chamber', x: -15.2, z: -23.5 },
    ],
  },
  {
    feederId: 'FEEDER-SJB',
    label: 'Feeder 05 · Silver Jubilee Block (#6)',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-E',
    destinationBuildingId: 'BLD-SJB',
    destinationBuildingName: 'Silver Jubilee Block',
    buildingMeterId: 'MTR-SJB-MAIN',
    breakerPanelLabel: 'Silver Jubilee Auditorium & Gym Sub-MDS',
    cabinetPosition: [-19.5, 0, -40.5],
    cabinetRotationY: Math.PI / 2,
    waypoints: [
      [-49.5, -0.55, 2.6],
      [-26.5, -0.7, 2.6],
      [-25.5, -0.7, -24.5],
      [-21.5, -0.7, -40.5],
      [-19.5, -0.65, -40.5],
      [-14.0, -0.5, -43.5],
    ],
    junctions: [{ id: 'JB-SJB-1', label: 'North Complex Service Vault', x: -21.5, z: -40.5 }],
  },
  {
    feederId: 'FEEDER-BSN',
    label: 'Feeder 02 · B S Narayan Block (#2)',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-B',
    destinationBuildingId: 'BLD-BSN',
    destinationBuildingName: 'BSN Block',
    buildingMeterId: 'MTR-BSN-MAIN',
    breakerPanelLabel: 'B S Narayan Switchboard',
    cabinetPosition: [1.5, 0, 12.0],
    cabinetRotationY: Math.PI / 2,
    waypoints: [
      [-49.5, -0.55, 2.9],
      [-26.5, -0.7, 2.9],
      [-26.5, -0.7, 19.5],
      [-4.0, -0.7, 19.5],
      [1.5, -0.65, 19.5],
      [1.5, -0.6, 12.0],
      [6.5, -0.5, 8.0],
    ],
    junctions: [
      { id: 'JB-BSN-1', label: 'West-South Trench Junction', x: -26.5, z: 19.5 },
      { id: 'JB-BSN-2', label: 'BSN South Spine Vault', x: 1.5, z: 19.5 },
    ],
  },
  {
    feederId: 'FEEDER-CVR',
    label: 'Feeder 03 · Sir CV Raman Block (#3)',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-C',
    destinationBuildingId: 'BLD-CVR',
    destinationBuildingName: 'CV Raman Block',
    buildingMeterId: 'MTR-CVR-MAIN',
    breakerPanelLabel: 'Sir CV Raman Main Distribution Board',
    cabinetPosition: [29.8, 0, 1.0],
    cabinetRotationY: Math.PI / 2,
    waypoints: [
      [-49.5, -0.55, 3.2],
      [-26.5, -0.7, 3.2],
      [-26.5, -0.7, 20.3],
      [22.5, -0.7, 20.3],
      [22.5, -0.7, 1.0],
      [29.8, -0.65, 1.0],
      [35.0, -0.5, 0.0],
    ],
    junctions: [
      { id: 'JB-CVR-1', label: 'Central-East Spine Tee', x: 22.5, z: 20.3 },
      { id: 'JB-CVR-2', label: 'CV Raman Road Crossing Chamber', x: 22.5, z: 1.0 },
    ],
  },
];

export const POWERHOUSE_ZONES: Array<{
  zoneId: string;
  label: string;
  status: string;
  detail: string;
}> = [
  {
    zoneId: 'ZONE-UTILITY-INTAKE',
    label: 'Main Utility Intake',
    status: 'Energized (Simulated)',
    detail: '11 kV overhead utility termination & isolator bay feeding primary transformer bank',
  },
  {
    zoneId: 'ZONE-TRANSFORMER-YARD',
    label: 'Transformer Bank & LT Bus',
    status: 'Active (No Fault)',
    detail: 'Oil-cooled step-down distribution transformers with radiator fins & enclosed LV bus duct',
  },
  {
    zoneId: 'ZONE-SWITCHGEAR',
    label: 'HT / LT Switchgear Room',
    status: 'Monitoring Only',
    detail: '5 outgoing feeder breakers (FEEDER-ACA through FEEDER-SJB) with conceptual protection relays',
  },
  {
    zoneId: 'ZONE-BACKUP-POWER',
    label: 'Backup DG / UPS Facility',
    status: 'Standby (Reference)',
    detail: '500 kVA institution-published backup-power reference enclosure + ATS/UPS room (conceptual)',
  },
];
