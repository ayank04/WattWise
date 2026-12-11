# WattWise — Phase E Official BMSIT&M Campus Map-Based 3D Reconstruction Report

**Completion Date:** 2026-12-10  
**Primary Spatial Reference:** Official BMSIT&M Campus Map Signboard Photograph (`media_1796932833937_0e12361b.jpg`)  
**3D Engine & Stack:** React 19 + TypeScript + Three.js (`0.187.0`) + React Three Fiber (`@react-three/fiber@^9.8.2`) + Instanced Vegetation/Props + React-native `SceneHtml` DOM Overlay Registry  
**Verification Method:** `npm run typecheck`, `npm run build`, 21-point `qa_audit.ts`, and live Chrome `158.0.8127.108` WebGL (SwiftShader) Top-Down Aerial, Angled `1920×1080`, Dark Mode (`1366×768`), and Mobile (`390×844`) inspections.

---

## 1. Map Analysis & Spatial Mapping Decisions

Using the official BMSIT&M Campus Map board (North at top `-Z`, South main gate entrance at bottom `+Z`, West left `-X`, East right `+X`), the campus layout was reconstructed on an expanded proportional coordinate grid spanning `X: [-58, +64]` and `Z: [-55, +55]` (`124 × 112` world-unit inner grounds inside a `195 × 165` perimeter base).

### Confirmed WattWise Monitored Block Mappings & Safeguards

| WattWise ID | WattWise Name | Official BMSIT&M Map Match | Coordinates `(x, z)` & Dimensions | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `BLD-BSN` | BSN Block | **#2 B S Narayan Block** | `(7, -9)`, `15 × 22 × 12.6`, `rotY: 0.02` | Central-east vertical rectangular courtyard block with central skylight & roof garden |
| `BLD-CVR` | CV Raman Block | **#3 Sir CV Raman Block** | `(36, 2)`, `26 × 9.2 × 12.0`, `rotY: -1.81` | Sweeping eastern curved crescent facing campus with stepped southern green terrace |
| `BLD-SJB` | Silver Jubilee Block | **#6 Silver Jubilee Block** | `(-10, -43)`, `24 × 10.5 × 12.6`, `rotY: 0` | Top-center northernmost rear academic/auditorium wing behind #7 |
| `BLD-ACA` | Academic Block | Unlabelled Annex Precinct *(Preserved ID)* | `(-24.5, -35.5)`, `10.2 × 8.8 × 10.4`, `rotY: 0.04` | Placed on west annex adjacent to #7 Sir M V Block & #8 BMSSA Block-2 without renaming or merging #7 |
| `BLD-ARC` | Architecture Block | NW Studio Precinct *(Preserved ID)* | `(-29, -16.5)`, `11.4 × 6.2 × 8.4`, `rotY: -0.06` | Placed in NW courtyard precinct between #8 BMSSA Block-2 & #9 BMSSA Block-1 without silently merging BMSSA buildings |

### Additional Official BMSIT&M Landmarks (Non-Metered, Clickable Directory Only)

| Map # | Landmark Name | Type / Geometry | Coordinates `(x, z)` | Directory Info (Zero Fabricated Watts) |
| :--- | :--- | :--- | :--- | :--- |
| **#1** | Car Parking | Angled `26 × 20` lot (`rotY: 0.42`) + bay stripes + instanced cars | `(25.5, 31)` | Lower-right southeastern visitor/staff parking |
| **#4** | Playground | Irregular tapered earthen quad `ExtrudeGeometry` field + ring & pitch | `(32, -28)` | Upper-right northeastern campus sports field |
| **#5** | Boys' Hostel | 4-storey hostel block (`13.5 × 8.8 × 11.4`) w/ dark roof penthouse & tanks | `(37.5, -48)` | Extreme upper-right residential wing above Playground |
| **#7** | Sir M V Block | Semicircular south-facing crescent (`22.5 × 8.4 × 12.2`) w/ grand portico | `(-10, -32.8)` | Principal Office, Admissions, CoE, Accounts, ECE, ME, EEE, Seminar Halls, Health Center, Stationery |
| **#8** | BMSSA Block-2 | Diagonal NW curved academic wing (`20.5 × 7.4 × 10.6`, `rotY: 0.64`) | `(-39, -28.5)` | MBA, MCA, CSE Class Rooms |
| **#9** | BMSSA Block-1 | Rectangular architectural block (`11.2 × 14.5 × 10.2`) w/ green terrace roof | `(-40.5, -6.5)` | BMS School of Architecture (BMSSA), Indian Bank |
| **#10** | Volleyball & Basketball Court | Dual cobalt-blue Basketball + terracotta Volleyball courts w/ hoops & net | `(-39.5, 14.5)` | Lower-left campus outdoor athletics courts |
| **#11** | Kaapi Kuteera | Octagonal open-air pavilion (`9.8 × 9.8 × 4.8`) w/ pitched terracotta roof | `(-39.5, 35)` | Southwestern shaded garden café / canteen pavilion |
| **#12** | Bike Parking | Long paved N–S bay (`4.6 × 23`) w/ stalls & 15 instanced two-wheelers | `(-22.5, 19)` | Dedicated motorcycle corridor beside #10 Courts |
| **Gate** | Main Entrance Gate | Twin-archway structure flanking central landscaped planter & security cabin | `(-6, 52.5)` | Southern gateway spanning dual entry/exit lanes (`BMSSA` / `BMSIT&M`) |

---

## 2. Structural, Road, Powerhouse & Architectural Changes

- **Spatial Configuration ([campusLayout.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/campusLayout.ts)):** Replaced clustered Phase 13 placeholders with map-faithful coordinates, added `CAMPUS_LANDMARKS`, `CAMPUS_ROAD_CURVES`, `CAMPUS_CAMERA_PRESETS` (`Full Campus`, `Top View`, `Academic Wing`, `Sports Area`, `Parking Area`, `Powerhouse`), and map directory fields.
- **Curved Roadways, Grounds & Facilities ([CampusTerrain.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusTerrain.tsx)):** Implemented smooth `CatmullRomCurve3` extruded ribbon carriageways & pedestrian walkways with concrete kerbs (`main-boulevard-stem`, `central-west-avenue`, `nw-bmssa-loop`, `east-perimeter-sweep`, `parking-access-link`), compound boundary walls, twin-arch entrance gate, tapered `#4 Playground`, rotated `#1 Car Parking`, dual `#10` Basketball/Volleyball courts, and `#12 Bike Parking` strip.
- **Architectural Upgrades ([CampusBuilding.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusBuilding.tsx), [CampusLandmarkBuilding.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusLandmarkBuilding.tsx), [CampusLandmarkPanel.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusLandmarkPanel.tsx)):** Added `#2 B S Narayan` roof terrace greenery, `#3 Sir CV Raman` green-roofed south wing (curved mullions + labs), `#7 Sir M V` crescent portico colonnade, `#9 BMSSA Block-1` green roof garden, `#11 Kaapi Kuteera` octagonal timber gazebo, scaled rooftop props for `BLD-ACA`/`BLD-ARC`, and dedicated click/hover directory cards for non-metered landmarks without inventing wattage.
- **Vegetation & Environment Props ([CampusTrees.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusTrees.tsx), [CampusEnvironmentProps.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusEnvironmentProps.tsx)):** Re-anchored instanced multi-species tree clusters, columnar Ashoka boulevard trees, hedges, `20` instanced parked cars inside `#1 Car Parking` (`rotY: 0.42`), `15` instanced two-wheelers inside `#12 Bike Parking`, roadside LED streetlamps, campus map kiosk, pedestrian benches, and waste bins cleanly outside building/court/road envelopes.
- **Powerhouse & Underground Feeders ([electricalNetwork.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/electricalNetwork.ts)):** Positioned `WattWise Campus Powerhouse` cleanly at `(54, 18)` in the eastern utility service yard outside `#3 CV Raman` and the perimeter road, and re-routed all five `CatmullRomCurve3` feeders (`FEEDER-ACA` through `FEEDER-SJB`) and `MTR-*-MAIN` pedestals cleanly to each monitored block.
- **Camera, 2D Fallback & HUD Controls ([CampusScene.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusScene.tsx), [Campus3DViewer.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/Campus3DViewer.tsx), [CampusCameraControls.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusCameraControls.tsx), [CampusHoverPanel.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusHoverPanel.tsx), [CampusFallback2D.tsx](file:///c:/Users/ayank/Coding/projects/wattwise/src/components/campus3d/CampusFallback2D.tsx)):** Upgraded directional shadow frustum (`2048×2048`, `[-85..+85]`) and lighting balance, added `Camera View Preset` selector, ensured Landmark Selection & Building Close work cleanly even with `/explorer`'s default selection, fixed Dark Mode cyan HUD pill contrast, and updated `CampusFallback2D` SVG coordinates cleanly to match the official BMSIT&M map.

---

## 3. Verification & Build Results

- **`npm run typecheck` (`tsc --noEmit`):** Passed (`exit 0`).
- **`npm run build` (`vite build`):** Passed (`exit 0`, 3,436 modules in `1.39s`).
- **`qa_audit.ts`:** `21 / 21` checks passing (including updated Check #21 confirming official map spatial ordering and exact 5-building `buildingId` telemetry joins).
- **Live Chrome `158` Inspection (`qa_phase_e.mjs` + `capture_2d_fallback.mjs`):**
  - Top-Down (`1366×768`), Angled Full Campus (`1920×1080`), Dark Mode Power Infrastructure View (`1366×768`), and Mobile (`390×844`, zero horizontal overflow) captured and visually verified against `map_crop.png`.
  - Camera presets (`academic`, `sports`, `parking`, `powerhouse`, `full`, `top`), `BLD-BSN` (`BSN Block`) selection, `#7 Sir M V Block` non-metered landmark click & directory panel, Powerhouse panel (`40.3 kW SIMULATED`), and WebGL-disabled 2D fallback (`6` interactive building/Powerhouse nodes) all passed cleanly.
  - **`consoleErrors: []`** and **`pageErrors: []`**.

---

## 4. Inspected Screenshots (Scratch Verification Archive)

- `phase_e_angled_3d_1920.png` — Light mode `1920×1080` full campus view showing all 12 official landmarks (`#1`–`#12`), twin-arch gate, 5 WattWise monitored blocks, and eastern Powerhouse compound.
- `phase_e_top_view_1366.png` — Top-down orthographic-angle inspection matching BMSIT&M signboard orientation (`#4` Playground NE, `#1` Car Parking SE, `#10` Courts SW, `#11` Kaapi Kuteera bottom-left, `#12` Bike strip, `#2` BSN center-east, `#3` CV Raman east curve, `#6/#7` top-center).
- `phase_e_dark_3d_1366.png` — Dark mode Power Infrastructure View focused on Powerhouse & `MTR-CVR-MAIN` with crisp `slate-900/90` HUD badge contrast.
- `phase_e_mobile_390.png` — Responsive mobile `/explorer` view (`overflowX: false`).
- `explorer-2d-fallback-1366.png` — Updated Phase E official-map 2D SVG fallback when WebGL is unavailable.

---

## 5. Remaining Approximations & Scope Boundaries

- **Proportional Estimate (Not Surveyed CAD):** Building widths, depths, storey heights, road curvature radii, and compound boundary distances are proportionally estimated visually from the signboard campus map (`CAMPUS_LAYOUT_PROVISIONAL = true`), never claimed as laser-surveyed architectural dimensions.
- **Preserved Legacy WattWise IDs (`BLD-ACA`, `BLD-ARC`):** Maintained as distinct non-merged interactive structures adjacent to `#7 Sir M V Block` / `#8–#9 BMSSA` so existing 5-building simulated circuit telemetry, anomaly rules, and M&V workflows stay 100% intact.
- **Simulated Energy & Power Flow:** All feeder demand, anomaly states, meter telemetry, and Powerhouse figures remain clearly marked `SIMULATED`.
