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
 * Editable conceptual Campus Powerhouse & electrical distribution topology.
 * Positions sit cleanly in the southeastern peripheral utility compound (x: 35, z: 25)
 * with underground feeders routed beneath roads and walkways to individual building meters.
 * All electrical topology is conceptual and data-driven from SIMULATED WattWise metrics.
 */
export const CAMPUS_POWERHOUSE_SPEC: PowerhouseSpec = {
  id: 'POWERHOUSE-MAIN',
  title: 'WattWise Campus Powerhouse',
  subtitle: '11 kV Utility Intake · Step-Down Transformers · Main Distribution Bus',
  x: 35,
  z: 25,
  width: 16,
  depth: 14,
  mainBusOrigin: [28.2, -0.55, 23.0],
  utilityIntakePoint: [48, 5.2, 27.5],
  backupPowerReference: '500 kVA Conceptual Reference (Institution-Published Campus Facility Spec)',
  conceptualDisclaimer:
    'Conceptual demonstration substation & underground feeder topology; physical cable trenches, transformer ratings, and backup generator capacity are not verified field surveys.',
};

export const BUILDING_FEEDERS: BuildingFeederSpec[] = [
  {
    feederId: 'FEEDER-ACA',
    label: 'Feeder 01 · Academic Block',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-A',
    destinationBuildingId: 'BLD-ACA',
    destinationBuildingName: 'Academic Block',
    buildingMeterId: 'MTR-ACA-MAIN',
    breakerPanelLabel: 'Academic Block Main LT Panel',
    cabinetPosition: [-3.5, 0, 8.8],
    cabinetRotationY: 0,
    waypoints: [
      [28.2, -0.55, 22.0],
      [23.4, -0.7, 22.0],
      [23.4, -0.7, 15.6],
      [-3.5, -0.7, 15.6],
      [-3.5, -0.65, 8.8],
      [-8.5, -0.5, 4.5],
    ],
    junctions: [
      { id: 'JB-ACA-1', label: 'East-South Trench Bend', x: 23.4, z: 15.6 },
      { id: 'JB-ACA-2', label: 'Quad Feeder Chamber', x: -3.5, z: 15.6 },
    ],
  },
  {
    feederId: 'FEEDER-BSN',
    label: 'Feeder 02 · BSN Block',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-B',
    destinationBuildingId: 'BLD-BSN',
    destinationBuildingName: 'BSN Block',
    buildingMeterId: 'MTR-BSN-MAIN',
    breakerPanelLabel: 'BSN Atrium Switchboard',
    cabinetPosition: [18.8, 0, -2.5],
    cabinetRotationY: -Math.PI / 2,
    waypoints: [
      [28.2, -0.55, 22.7],
      [24.2, -0.7, 22.7],
      [24.2, -0.7, -2.5],
      [18.8, -0.65, -2.5],
      [15.0, -0.5, -5.0],
    ],
    junctions: [{ id: 'JB-BSN-1', label: 'BSN Road Tee Chamber', x: 24.2, z: -2.5 }],
  },
  {
    feederId: 'FEEDER-CVR',
    label: 'Feeder 03 · CV Raman Block',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-C',
    destinationBuildingId: 'BLD-CVR',
    destinationBuildingName: 'CV Raman Block',
    buildingMeterId: 'MTR-CVR-MAIN',
    breakerPanelLabel: 'CV Raman Lab & Classroom MDS',
    cabinetPosition: [25.2, 0, -22.2],
    cabinetRotationY: -Math.PI / 2,
    waypoints: [
      [28.2, -0.55, 23.4],
      [25.2, -0.7, 23.4],
      [25.2, -0.7, -22.2],
      [21.0, -0.5, -26.5],
    ],
    junctions: [{ id: 'JB-CVR-1', label: 'North Lab Feeder Pit', x: 25.2, z: -13.0 }],
  },
  {
    feederId: 'FEEDER-ARC',
    label: 'Feeder 04 · Architecture Block',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-D',
    destinationBuildingId: 'BLD-ARC',
    destinationBuildingName: 'Architecture Block',
    buildingMeterId: 'MTR-ARC-MAIN',
    breakerPanelLabel: 'Architecture Studio Panel',
    cabinetPosition: [-0.8, 0, 23.5],
    cabinetRotationY: -Math.PI / 2,
    waypoints: [
      [28.2, -0.55, 24.1],
      [23.8, -0.7, 24.1],
      [23.8, -0.7, 36.6],
      [0.8, -0.7, 36.6],
      [-0.8, -0.65, 23.5],
      [-6.0, -0.5, 23.8],
    ],
    junctions: [
      { id: 'JB-ARC-1', label: 'South Avenue Pit', x: 23.8, z: 36.6 },
      { id: 'JB-ARC-2', label: 'Studio Feeder Vault', x: 0.8, z: 36.6 },
    ],
  },
  {
    feederId: 'FEEDER-SJB',
    label: 'Feeder 05 · Silver Jubilee Block',
    sourceNode: 'POWERHOUSE-MAIN / LT-BUS-E',
    destinationBuildingId: 'BLD-SJB',
    destinationBuildingName: 'Silver Jubilee Block',
    buildingMeterId: 'MTR-SJB-MAIN',
    breakerPanelLabel: 'Auditorium & Seminar Main Board',
    cabinetPosition: [-31.5, 0, 1.8],
    cabinetRotationY: Math.PI / 2,
    waypoints: [
      [28.2, -0.55, 24.8],
      [22.6, -0.7, 24.8],
      [22.6, -0.7, 17.0],
      [-28.5, -0.7, 17.0],
      [-31.5, -0.65, 1.8],
      [-35.5, -0.5, -3.0],
    ],
    junctions: [
      { id: 'JB-SJB-1', label: 'West Cross Trench', x: -16.0, z: 17.0 },
      { id: 'JB-SJB-2', label: 'Silver Jubilee Vault', x: -28.5, z: 17.0 },
    ],
  },
];
