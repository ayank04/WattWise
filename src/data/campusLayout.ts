import type { BuildingName } from '../types/domain';

export type BuildingFootprintType =
  | 'curved_arc'
  | 'courtyard_square'
  | 'crescent_academic'
  | 'stepped_auditorium'
  | 'curved_unified_bmssa';

export interface BuildingLayoutSpec {
  buildingId: 'BLD-ACA' | 'BLD-BSN' | 'BLD-CVR' | 'BLD-ARC' | 'BLD-SJB';
  /** Legacy internal domain name preserved in store; do not alter without data migration */
  buildingName: BuildingName;
  /** Visible physical campus identity shown in the 3D environment */
  shortLabel: string;
  mapNumber: number;
  officialMapTitle: string;
  /** Discloses legacy WattWise telemetry association cleanly without conflicting names */
  legacyTelemetryNote: string;
  /** Normalized campus X coordinate (West = negative, East = positive) */
  x: number;
  /** Normalized campus Z coordinate (North = negative, South = positive) */
  z: number;
  /** Y-axis rotation in radians */
  rotationY: number;
  footprintType: BuildingFootprintType;
  /** Illustrative visual massing dimensions (proportional estimate from map, not surveyed) */
  width: number;
  depth: number;
  height: number;
  floorsVisual: number;
  facadeToneHex: string;
  trimToneHex: string;
  cameraOffset: [number, number, number];
  spatialNote: string;
  mapDirectoryItems: string[];
}

export interface CampusLandmarkSpec {
  landmarkId: string;
  mapNumber: number;
  name: string;
  category: 'hostel' | 'dining';
  footprintKind: 'hostel_block' | 'octagonal_pavilion';
  x: number;
  z: number;
  rotationY: number;
  width: number;
  depth: number;
  height: number;
  floorsVisual: number;
  facadeToneHex: string;
  trimToneHex: string;
  directoryItems: string[];
  description: string;
}

export interface CampusZoneSpec {
  id: string;
  mapNumber?: number;
  label: string;
  kind:
    | 'playground'
    | 'vb_bb_court'
    | 'car_parking'
    | 'bike_parking'
    | 'lawn'
    | 'main_gate';
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
}

export interface RoadCurveSpec {
  id: string;
  kind: 'road' | 'walkway';
  width: number;
  points: Array<[number, number]>;
}

export interface RoadSegmentSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
  kind: 'road' | 'walkway';
}

export interface TreeRowSpec {
  id: string;
  start: [number, number];
  end: [number, number];
  count: number;
  species?: 'canopy' | 'ashoka';
}

export interface TreeClusterSpec {
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  count: number;
}

export interface CameraPresetSpec {
  id: 'full' | 'top' | 'academic' | 'bmssa' | 'sports' | 'parking' | 'powerhouse';
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

/**
 * Phase E2 Spatial Specification aligned to the official BMSIT&M Campus Map.
 * Coordinate Grid: North = -Z, South = +Z, West = -X, East = +X.
 * Inner grounds span X: [-64, +60], Z: [-58, +56].
 * Note: Proportional visual reconstruction from the campus map board (not surveyed CAD).
 */
export const CAMPUS_LAYOUT_PROVISIONAL = true;
export const CAMPUS_MAP_REFERENCE_LABEL =
  'Official BMSIT&M Campus Map (Phase E2 Corrected Layout)';

export const CAMPUS_BUILDINGS_LAYOUT: BuildingLayoutSpec[] = [
  {
    buildingId: 'BLD-BSN',
    buildingName: 'BSN Block',
    shortLabel: '2 · B S Narayan Block',
    mapNumber: 2,
    officialMapTitle: 'B S Narayan Block (#2)',
    legacyTelemetryNote: 'Direct 1:1 WattWise building mapping (BLD-BSN / MTR-BSN-MAIN).',
    x: 11,
    z: 4,
    rotationY: 0,
    footprintType: 'courtyard_square',
    width: 15,
    depth: 19,
    height: 12.6,
    floorsVisual: 4,
    facadeToneHex: '#f4f2ec',
    trimToneHex: '#64748b',
    cameraOffset: [-22, 20, 22],
    spatialNote:
      'Foreground academic courtyard building (#2) positioned directly in front of Sir CV Raman Block (#3) across the Central-East Avenue.',
    mapDirectoryItems: [
      'Library',
      'E-Studio',
      'Artificial Intelligence & Machine Learning',
      'Computer Science & Business Systems',
      'Chemistry',
      'Physics',
    ],
  },
  {
    buildingId: 'BLD-CVR',
    buildingName: 'CV Raman Block',
    shortLabel: '3 · Sir CV Raman Block',
    mapNumber: 3,
    officialMapTitle: 'Sir CV Raman Block (#3)',
    legacyTelemetryNote: 'Direct 1:1 WattWise building mapping (BLD-CVR / MTR-CVR-MAIN).',
    x: 38,
    z: -1,
    rotationY: -Math.PI / 2 - 0.14,
    footprintType: 'curved_arc',
    width: 24,
    depth: 9.2,
    height: 12.0,
    floorsVisual: 4,
    facadeToneHex: '#f1efe8',
    trimToneHex: '#57534e',
    cameraOffset: [-26, 22, 18],
    spatialNote:
      'Positioned directly behind B S Narayan Block (#2) from the main campus approach, separated by a 14-unit gap and the Central-East Road.',
    mapDirectoryItems: [
      'Civil Engineering',
      'Mechanical Engineering Labs',
      'Food Court',
      'B S Narayan Auditorium',
      'Incubation Centre - BICEP',
      'Career Development Centre',
      'Computer Science & Engineering',
      'AICTE IDEA Lab',
      'Badminton Court',
      'Cyber Wellness Clinic',
    ],
  },
  {
    buildingId: 'BLD-SJB',
    buildingName: 'Silver Jubilee Block',
    shortLabel: '6 · Silver Jubilee Block',
    mapNumber: 6,
    officialMapTitle: 'Silver Jubilee Block (#6)',
    legacyTelemetryNote: 'Direct 1:1 WattWise building mapping (BLD-SJB / MTR-SJB-MAIN).',
    x: -6,
    z: -43.5,
    rotationY: 0,
    footprintType: 'stepped_auditorium',
    width: 24,
    depth: 10.5,
    height: 12.6,
    floorsVisual: 4,
    facadeToneHex: '#eef1f5',
    trimToneHex: '#475569',
    cameraOffset: [16, 24, 28],
    spatialNote:
      'Northernmost top-center rear academic wing situated immediately north behind Sir M V Block (#7).',
    mapDirectoryItems: ['Mathematics', 'Amphitheatre', 'Gym / Indoor Sports'],
  },
  {
    buildingId: 'BLD-ACA',
    buildingName: 'Academic Block',
    shortLabel: '7 · Sir M V Block',
    mapNumber: 7,
    officialMapTitle: 'Sir M V Block (#7)',
    legacyTelemetryNote:
      'Retained internal WattWise telemetry feed BLD-ACA (Academic Block synthetic classroom/lab circuits) without spawning an extra duplicate annex building.',
    x: -6,
    z: -31.8,
    rotationY: 0,
    footprintType: 'crescent_academic',
    width: 23,
    depth: 9.0,
    height: 12.2,
    floorsVisual: 4,
    facadeToneHex: '#eef2f6',
    trimToneHex: '#334155',
    cameraOffset: [14, 22, 26],
    spatialNote:
      'Flagship crescent-fronted main academic & administrative wing facing south down the central boulevard in front of Silver Jubilee Block (#6).',
    mapDirectoryItems: [
      'Principal Office',
      'Admission Section',
      'Controller of Examinations',
      'Accounts Section',
      'Electronics & Communication Engineering',
      'Mechanical Engineering',
      'Electrical & Electronics Engineering',
      'Seminar Hall - 1, 2',
      'Health Center',
      'Stationery',
    ],
  },
  {
    buildingId: 'BLD-ARC',
    buildingName: 'Architecture Block',
    shortLabel: '8 · BMSSA Block-2',
    mapNumber: 8,
    officialMapTitle: 'BMSSA Block-2 (#8 · Unified Western Curved Wing)',
    legacyTelemetryNote:
      'Retained internal WattWise telemetry feed BLD-ARC (Architecture Block synthetic studio circuits) cleanly attached without rendering a separate redundant building.',
    x: -36.5,
    z: -15.5,
    rotationY: -Math.PI / 2 - 0.1,
    footprintType: 'curved_unified_bmssa',
    width: 27,
    depth: 8.6,
    height: 11.2,
    floorsVisual: 3,
    facadeToneHex: '#f1ebe0',
    trimToneHex: '#85583f',
    cameraOffset: [26, 20, 14],
    spatialNote:
      'Unified single inward-facing curved crescent building (concave facade & entrance colonnade opening East toward the central campus road, convex rear toward the western perimeter & Powerhouse).',
    mapDirectoryItems: [
      'BMS School of Architecture (BMSSA)',
      'MBA Department',
      'MCA Department',
      'CSE Class Rooms',
      'Indian Bank Campus Branch',
    ],
  },
];

/**
 * Remaining non-metered campus building landmarks (official map locations #5 and #11).
 * Zero electricity wattage is invented for these non-metered landmarks.
 */
export const CAMPUS_LANDMARKS: CampusLandmarkSpec[] = [
  {
    landmarkId: 'LM-BOYS-HOSTEL',
    mapNumber: 5,
    name: "Boys' Hostel",
    category: 'hostel',
    footprintKind: 'hostel_block',
    x: 37,
    z: -50.5,
    rotationY: 0,
    width: 18,
    depth: 8.5,
    height: 11.4,
    floorsVisual: 4,
    facadeToneHex: '#f1ede6',
    trimToneHex: '#475569',
    directoryItems: ['Student Residential Wing (Northeast Corner)'],
    description:
      'Multi-storey residential hostel block positioned north of the Square Cricket Ground (#4) with direct access via the North-East Campus Road.',
  },
  {
    landmarkId: 'LM-KAAPI-KUTEERA',
    mapNumber: 11,
    name: 'Kaapi Kuteera',
    category: 'dining',
    footprintKind: 'octagonal_pavilion',
    x: -36.5,
    z: 38.5,
    rotationY: 0,
    width: 9.8,
    depth: 9.8,
    height: 4.8,
    floorsVisual: 1,
    facadeToneHex: '#f5efe6',
    trimToneHex: '#b45309',
    directoryItems: ['Campus Canteen & Outdoor Coffee Pavilion'],
    description:
      'Octagonal shaded garden café pavilion in the southwestern quadrant south of the Volleyball & Basketball Court (#10).',
  },
];

export const CAMPUS_ZONES: CampusZoneSpec[] = [
  {
    id: 'ZONE-PLAYGROUND',
    mapNumber: 4,
    label: '4 · Cricket Ground & Playground',
    kind: 'playground',
    x: 37,
    z: -31,
    width: 22,
    depth: 22,
    rotationY: 0,
  },
  {
    id: 'ZONE-CAR-PARKING',
    mapNumber: 1,
    label: '1 · Car Parking',
    kind: 'car_parking',
    x: 29,
    z: 34,
    width: 30,
    depth: 22,
    rotationY: 0,
  },
  {
    id: 'ZONE-VB-BB-COURT',
    mapNumber: 10,
    label: '10 · Volleyball & Basketball Court',
    kind: 'vb_bb_court',
    x: -36.5,
    z: 17.5,
    width: 14.5,
    depth: 20,
  },
  {
    id: 'ZONE-BIKE-PARKING',
    mapNumber: 12,
    label: '12 · Bike Parking',
    kind: 'bike_parking',
    x: -22.5,
    z: 20,
    width: 4.8,
    depth: 22,
  },
  {
    id: 'ZONE-CENTRAL-PARK',
    label: 'Central Campus Quad & Garden',
    kind: 'lawn',
    x: -11.5,
    z: -6,
    width: 12,
    depth: 26,
  },
  {
    id: 'ZONE-MAIN-GATE',
    label: 'BMSIT&M Main Entrance Gate',
    kind: 'main_gate',
    x: -4,
    z: 54,
    width: 50,
    depth: 5.5,
  },
];

/**
 * Connected campus road & pedestrian network. Every junction shares exact corridor coordinates
 * so all buildings, parking, sports facilities, and the Powerhouse connect seamlessly.
 */
export const CAMPUS_ROAD_CURVES: RoadCurveSpec[] = [
  // 1. Main Entry Boulevard (Twin-Arch Gate z=54 straight to Forecourt Roundabout z=-22.5)
  {
    id: 'main-boulevard',
    kind: 'road',
    width: 4.8,
    points: [
      [-4, 56],
      [-4, 48],
      [-4, 34],
      [-4, 20],
      [-4, 4],
      [-4, -15.5],
      [-6, -22.5],
    ],
  },
  // 2. Forecourt Loop & Silver Jubilee / Sir M V Connector
  {
    id: 'forecourt-roundabout',
    kind: 'road',
    width: 4.0,
    points: [
      [-18, -22.5],
      [-6, -22.5],
      [8, -22.5],
      [22.5, -15.5],
    ],
  },
  // 3. Lower East-West Spine (West Junction -> Car Parking North Gate -> East Perimeter)
  {
    id: 'lower-access-spine',
    kind: 'road',
    width: 4.2,
    points: [
      [-26.5, 20],
      [-17.5, 20],
      [-4, 20],
      [11, 20],
      [29, 20],
      [44, 20],
      [52, 20],
    ],
  },
  // 4. West Campus Loop Road serving Bike Parking (#12), Courts (#10) & Unified BMSSA Block-2 (#8)
  {
    id: 'west-bmssa-loop',
    kind: 'road',
    width: 3.8,
    points: [
      [-26.5, 29],
      [-26.5, 20],
      [-26.5, 10],
      [-26.5, 2.5],
      [-26.0, -8],
      [-26.0, -18],
      [-25.5, -24.5],
      [-18, -22.5],
    ],
  },
  // 5. Dedicated Powerhouse Service Spur (branches off West Loop at z=2.5 straight to Powerhouse Gate)
  {
    id: 'powerhouse-service-spur',
    kind: 'road',
    width: 3.4,
    points: [
      [-26.5, 2.5],
      [-37, 2.5],
      [-49, 2.5],
    ],
  },
  // 6. Central-East Academic Road passing directly BETWEEN BS Narayan (#2) & CV Raman (#3), up along Cricket Ground (#4)
  {
    id: 'central-east-academic-road',
    kind: 'road',
    width: 4.4,
    points: [
      [22.5, 20],
      [22.5, 10],
      [22.5, 0],
      [22.5, -15.5],
      [22.5, -31],
      [22.5, -45],
    ],
  },
  // 7. North-East Academic & Cricket Ground Cross Road (z=-15.5 connecting Main Blvd, Central-East Rd & East Perimeter)
  {
    id: 'north-east-cross-road',
    kind: 'road',
    width: 4.0,
    points: [
      [-4, -15.5],
      [11, -15.5],
      [22.5, -15.5],
      [38, -15.5],
      [52, -15.5],
    ],
  },
  // 8. North Perimeter Road serving Boys' Hostel (#5) & wrapping behind Silver Jubilee (#6)
  {
    id: 'north-hostel-road',
    kind: 'road',
    width: 3.8,
    points: [
      [22.5, -45],
      [37, -45],
      [52, -45],
    ],
  },
  // 9. Outer East & South Perimeter Ring serving Car Parking East/South Exit back to Main Gate Plaza
  {
    id: 'east-south-perimeter',
    kind: 'road',
    width: 4.2,
    points: [
      [52, -45],
      [52, -31],
      [52, -15.5],
      [52, 2],
      [52, 20],
      [52, 34],
      [52, 48],
      [29, 48],
      [-4, 48],
    ],
  },
  // Dedicated Pedestrian Walkways
  {
    id: 'walkway-kaapi-court',
    kind: 'walkway',
    width: 2.4,
    points: [
      [-26.5, 29],
      [-31, 31],
      [-36.5, 33.5],
    ],
  },
  {
    id: 'walkway-bsn-front',
    kind: 'walkway',
    width: 2.6,
    points: [
      [-4, 4],
      [3.0, 4],
    ],
  },
  {
    id: 'walkway-bmssa-plaza',
    kind: 'walkway',
    width: 3.6,
    points: [
      [-26.0, -15.5],
      [-31.2, -15.5],
      [-36.5, -15.5],
    ],
  },
  {
    id: 'walkway-parking-pedestrian',
    kind: 'walkway',
    width: 2.4,
    points: [
      [11.5, 22],
      [11.5, 34],
      [11.5, 46],
    ],
  },
];

export const CAMPUS_ROADS_AND_PATHS: RoadSegmentSpec[] = [
  // Direct Car Parking Entry Apron (North z=20->23) & South/East Exit Apron
  { x: 29, z: 21.5, width: 5.2, depth: 3.5, kind: 'road' },
  { x: 29, z: 46.5, width: 5.2, depth: 3.5, kind: 'road' },
  // Pedestrian walkway apron around Cricket Ground (#4) & Sir M V forecourt
  { x: -6, z: -26.2, width: 12, depth: 2.4, kind: 'walkway' },
  { x: 24.8, z: -31, width: 2.0, depth: 22, kind: 'walkway' },
];

/**
 * Structured roadside avenues and clear green-zone tree clusters (validated against building,
 * road, court, cricket-pitch, parking, and Powerhouse bounds).
 */
export const CAMPUS_TREE_ROWS: TreeRowSpec[] = [
  { id: 'blvd-west', start: [-7.4, 46], end: [-7.4, 24], count: 4, species: 'ashoka' },
  { id: 'blvd-east', start: [-0.6, 46], end: [-0.6, 24], count: 4, species: 'ashoka' },
  { id: 'east-ring', start: [56.2, 46], end: [56.2, -44], count: 10, species: 'canopy' },
  { id: 'south-ring', start: [6, 51.5], end: [50, 51.5], count: 6, species: 'canopy' },
  { id: 'parking-north-edge', start: [14, 17.2], end: [43, 17.2], count: 4, species: 'ashoka' },
  { id: 'parking-south-edge', start: [15, 45.8], end: [43, 45.8], count: 4, species: 'ashoka' },
  { id: 'cricket-east-edge', start: [49.4, -20], end: [49.4, -42], count: 4, species: 'ashoka' },
  { id: 'central-east-ave', start: [19.8, -11], end: [19.8, 15], count: 4, species: 'ashoka' },
  { id: 'west-perimeter', start: [-50, 44], end: [-50, 13], count: 5, species: 'canopy' },
  { id: 'nw-perimeter', start: [-48, -12], end: [-48, -42], count: 5, species: 'canopy' },
  { id: 'north-wall', start: [-42, -52.5], end: [22, -52.5], count: 7, species: 'canopy' },
];

export const CAMPUS_TREE_CLUSTERS: TreeClusterSpec[] = [
  // Structured central quad park grove (between West Loop and Main Boulevard)
  { centerX: -12, centerZ: -6, radiusX: 3.6, radiusZ: 9.5, count: 10 },
  // Landscaped buffer west of South Avenue / south of Bike Parking
  { centerX: -14, centerZ: 34, radiusX: 5.5, radiusZ: 7.5, count: 10 },
  // Shaded grove around Kaapi Kuteera (#11)
  { centerX: -46, centerZ: 38, radiusX: 3.5, radiusZ: 6.5, count: 9 },
  { centerX: -36, centerZ: 48, radiusX: 7.0, radiusZ: 2.5, count: 7 },
  // Green buffer between CV Raman (#3) and Lower Access Spine
  { centerX: 36, centerZ: 14.5, radiusX: 7.5, radiusZ: 2.0, count: 6 },
];

export const CAMPUS_CAMERA_PRESETS: CameraPresetSpec[] = [
  {
    id: 'full',
    label: 'Full Campus',
    position: [-8, 86, 102],
    target: [0, 0, 2],
  },
  {
    id: 'top',
    label: 'Top View',
    position: [-2, 162, 4],
    target: [-2, 0, 1],
  },
  {
    id: 'academic',
    label: 'Main Academic (BSN → CVR)',
    position: [-14, 28, 22],
    target: [22, 2, 0],
  },
  {
    id: 'bmssa',
    label: 'BMSSA Block-2 (Curved)',
    position: [0, 32, -2],
    target: [-35, 3, -15],
  },
  {
    id: 'sports',
    label: 'Sports Area (Cricket & Courts)',
    position: [26, 46, 8],
    target: [22, 0, -24],
  },
  {
    id: 'parking',
    label: 'Parking Area',
    position: [29, 28, 62],
    target: [29, 0, 34],
  },
  {
    id: 'powerhouse',
    label: 'Powerhouse (West Service Yard)',
    position: [-30, 24, 24],
    target: [-52, 2, 4],
  },
];

export const DEFAULT_CAMERA_POSITION: [number, number, number] = CAMPUS_CAMERA_PRESETS[0].position;
export const DEFAULT_CAMERA_TARGET: [number, number, number] = CAMPUS_CAMERA_PRESETS[0].target;
export const TOP_DOWN_CAMERA_POSITION: [number, number, number] = CAMPUS_CAMERA_PRESETS[1].position;
export const TOP_DOWN_CAMERA_TARGET: [number, number, number] = CAMPUS_CAMERA_PRESETS[1].target;
export const POWERHOUSE_CAMERA_POSITION: [number, number, number] = CAMPUS_CAMERA_PRESETS[6].position;
export const POWERHOUSE_CAMERA_TARGET: [number, number, number] = CAMPUS_CAMERA_PRESETS[6].target;
