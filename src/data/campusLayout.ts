import type { BuildingName } from '../types/domain';

export type BuildingFootprintType =
  | 'curved_arc'
  | 'courtyard_square'
  | 'multi_wing'
  | 'stepped_auditorium'
  | 'curved_ribbon';

export interface BuildingLayoutSpec {
  buildingId: 'BLD-ACA' | 'BLD-BSN' | 'BLD-CVR' | 'BLD-ARC' | 'BLD-SJB';
  buildingName: BuildingName;
  shortLabel: string;
  /** Normalized campus X coordinate (West = negative, East = positive) */
  x: number;
  /** Normalized campus Z coordinate (North = negative, South = positive) */
  z: number;
  /** Y-axis rotation in radians */
  rotationY: number;
  footprintType: BuildingFootprintType;
  /** Illustrative visual massing dimensions (not surveyed architectural heights) */
  width: number;
  depth: number;
  height: number;
  floorsVisual: number;
  facadeToneHex: string;
  trimToneHex: string;
  cameraOffset: [number, number, number];
  spatialNote: string;
}

/**
 * Editable spatial configuration anchored to Phase 15 relative BMSIT campus specification.
 * NOTE: public/assets/campus-aerial-reference.webp was not present in the repo; positions
 * are editable conceptual coordinates matching the required 5-building relative layout.
 * North is -Z, South is +Z, West is -X, East is +X.
 */
export const CAMPUS_LAYOUT_PROVISIONAL = true;

export const CAMPUS_BUILDINGS_LAYOUT: BuildingLayoutSpec[] = [
  {
    buildingId: 'BLD-CVR',
    buildingName: 'CV Raman Block',
    shortLabel: 'CV Raman Block',
    x: 8,
    z: -28,
    rotationY: 0.04,
    footprintType: 'curved_arc',
    width: 36,
    depth: 9.5,
    height: 11.8,
    floorsVisual: 4,
    facadeToneHex: '#eef2f6',
    trimToneHex: '#64748b',
    cameraOffset: [10, 24, 28],
    spatialNote: 'Topmost northern edge; connected elongated curved wings with curved roofline.',
  },
  {
    buildingId: 'BLD-BSN',
    buildingName: 'BSN Block',
    shortLabel: 'BSN Block',
    x: 10,
    z: -9,
    rotationY: 0.02,
    footprintType: 'courtyard_square',
    width: 17,
    depth: 16,
    height: 10.6,
    floorsVisual: 3,
    facadeToneHex: '#f3efe8',
    trimToneHex: '#78716c',
    cameraOffset: [16, 20, 22],
    spatialNote: 'Directly south / in front of CV Raman Block; square courtyard atrium structure.',
  },
  {
    buildingId: 'BLD-ACA',
    buildingName: 'Academic Block',
    shortLabel: 'Academic Block',
    x: -16,
    z: -2,
    rotationY: -0.04,
    footprintType: 'multi_wing',
    width: 24,
    depth: 22,
    height: 13.4,
    floorsVisual: 4,
    facadeToneHex: '#f1f5f9',
    trimToneHex: '#475569',
    cameraOffset: [20, 24, 24],
    spatialNote: 'Large western landmark with irregular multi-wing massing and colonnade entrance.',
  },
  {
    buildingId: 'BLD-SJB',
    buildingName: 'Silver Jubilee Block',
    shortLabel: 'Silver Jubilee Block',
    x: -38,
    z: -8,
    rotationY: 0.08,
    footprintType: 'stepped_auditorium',
    width: 14,
    depth: 17,
    height: 10.4,
    floorsVisual: 3,
    facadeToneHex: '#ece9e4',
    trimToneHex: '#57534e',
    cameraOffset: [16, 20, 22],
    spatialNote: 'Extreme western side behind Academic Block; distinct auditorium/seminar massing.',
  },
  {
    buildingId: 'BLD-ARC',
    buildingName: 'Architecture Block',
    shortLabel: 'Architecture Block',
    x: -16,
    z: 24,
    rotationY: -0.1,
    footprintType: 'curved_ribbon',
    width: 30,
    depth: 9.0,
    height: 9.4,
    floorsVisual: 3,
    facadeToneHex: '#f5f2eb',
    trimToneHex: '#71717a',
    cameraOffset: [16, 20, 24],
    spatialNote: 'Southern/bottom-left elongated curved studio building with sawtooth north-lit skylights.',
  },
];

export interface CampusZoneSpec {
  id: string;
  label: string;
  kind: 'sports_ground' | 'sports_court' | 'parking' | 'lawn' | 'security_gate';
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
}

export const CAMPUS_ZONES: CampusZoneSpec[] = [
  {
    id: 'ZONE-SPORTS-GROUND',
    label: 'Campus Sports Ground',
    kind: 'sports_ground',
    x: -35,
    z: -29,
    width: 24,
    depth: 16,
    rotationY: 0.02,
  },
  {
    id: 'ZONE-PARKING-NE',
    label: 'North-East Parking Area',
    kind: 'parking',
    x: 35,
    z: -23,
    width: 18,
    depth: 15,
  },
  {
    id: 'ZONE-SPORTS-COURT',
    label: 'Outdoor Basketball & Sports Court',
    kind: 'sports_court',
    x: 35,
    z: 3,
    width: 15,
    depth: 12,
  },
  {
    id: 'ZONE-CENTRAL-LAWN',
    label: 'Central Campus Quad & Planters',
    kind: 'lawn',
    x: -1,
    z: 8,
    width: 16,
    depth: 17,
  },
  {
    id: 'ZONE-SECURITY-GATE',
    label: 'Main Security Gate & Cabin',
    kind: 'security_gate',
    x: 24,
    z: 36,
    width: 9,
    depth: 5,
  },
];

export interface RoadSegmentSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
  kind: 'road' | 'walkway';
}

export const CAMPUS_ROADS_AND_PATHS: RoadSegmentSpec[] = [
  // Perimeter & main campus roads
  { x: 0, z: 38, width: 116, depth: 5.2, kind: 'road' },
  { x: 48, z: 0, width: 5.0, depth: 82, kind: 'road' },
  { x: 0, z: -40, width: 116, depth: 4.5, kind: 'road' },
  { x: -50, z: 0, width: 4.5, depth: 82, kind: 'road' },
  // Internal campus access drives
  { x: 24, z: -1, width: 3.6, depth: 74, kind: 'road' },
  { x: 4, z: 16, width: 44, depth: 3.2, kind: 'road' },
  // Internal paved walkways & plaza paths linking the 5 blocks
  { x: -16, z: 10, width: 2.4, depth: 24, kind: 'walkway' },
  { x: -27, z: -5, width: 14, depth: 2.2, kind: 'walkway' },
  { x: -3, z: -6, width: 16, depth: 2.2, kind: 'walkway' },
  { x: 9, z: -19, width: 2.4, depth: 12, kind: 'walkway' },
  { x: -3, z: -20, width: 26, depth: 2.0, kind: 'walkway' },
  { x: 27, z: 25, width: 6, depth: 2.2, kind: 'walkway' }, // Access walkway to Powerhouse
];

export interface TreeClusterSpec {
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  count: number;
}

export const CAMPUS_TREE_CLUSTERS: TreeClusterSpec[] = [
  // Lush peripheral tropical greenery & courtyard pockets (clear of buildings & Powerhouse at 35, 25)
  { centerX: -45, centerZ: -20, radiusX: 3.5, radiusZ: 6.5, count: 16 },
  { centerX: -45, centerZ: 12, radiusX: 3.5, radiusZ: 14, count: 22 },
  { centerX: -32, centerZ: 22, radiusX: 7, radiusZ: 8, count: 18 },
  { centerX: 8, centerZ: 28, radiusX: 10, radiusZ: 5, count: 18 },
  { centerX: 46, centerZ: 34, radiusX: 3.5, radiusZ: 3.5, count: 10 },
  { centerX: 44, centerZ: -6, radiusX: 3, radiusZ: 8, count: 14 },
  { centerX: -14, centerZ: -34, radiusX: 7, radiusZ: 3, count: 14 },
  { centerX: 28, centerZ: -34, radiusX: 7, radiusZ: 2.8, count: 14 },
  { centerX: -2, centerZ: 6, radiusX: 5, radiusZ: 5.5, count: 10 },
  { centerX: -28, centerZ: 6, radiusX: 3.8, radiusZ: 5.5, count: 12 },
];

export const DEFAULT_CAMERA_POSITION: [number, number, number] = [8, 56, 68];
export const DEFAULT_CAMERA_TARGET: [number, number, number] = [-2, 0, -1];
export const TOP_DOWN_CAMERA_POSITION: [number, number, number] = [-2, 95, 2];
export const TOP_DOWN_CAMERA_TARGET: [number, number, number] = [-2, 0, -1];
export const POWERHOUSE_CAMERA_POSITION: [number, number, number] = [52, 19, 41];
export const POWERHOUSE_CAMERA_TARGET: [number, number, number] = [35, 2.5, 25];
