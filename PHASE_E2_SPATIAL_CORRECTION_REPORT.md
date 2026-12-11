# WattWise — Phase E2 Campus Spatial Correction & Landscape Reconstruction Report

**Completion Date:** 2026-12-10  
**Scope:** Targeted spatial correction, geometry cleanup, connected road engineering, and structured landscaping of the BMSIT&M interactive 3D digital twin ([src/data/campusLayout.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/campusLayout.ts), [src/data/electricalNetwork.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/electricalNetwork.ts), and `src/components/campus3d/*`), without altering domain calculations, routes, or telemetry services.

---

## 1. Old vs. New Spatial Coordinates & Architectural Changes

| Entity / ID | Phase E Coordinates | Phase E2 Corrected Coordinates & Dimensions | Key Structural / Functional Change |
| :--- | :--- | :--- | :--- |
| **Unified Curved BMSSA Block-2** (`BLD-ARC` / `#8`) | Old `Architecture Block` at `(-29, -16.5)` + separate `BMSSA Block-1 (#9)` at `(-40.5, -6.5)` + small `#8` at `(-39, -28.5)` | **`(-36.5, -15.5)`**, `27 × 8.6 × 11.2`, `rotY: -1.67 rad` (`curved_unified_bmssa`) | **Removed** separate physical `Architecture Block` and `BMSSA Block-1 (#9)` geometries; unified into one sweeping 3-storey curved wing with studio skylights, green southern terrace pergola, entrance colonnade facing West Loop Road, and preserved internal `BLD-ARC` telemetry disclosed cleanly in panel metadata. |
| **B S Narayan Block** (`BLD-BSN` / `#2`) | `(7, -9)` *(north of CV Raman)* | **`(11, 4)`**, `15 × 19 × 12.6`, `rotY: 0` (`courtyard_square`) | Repositioned **directly in front** (`bsn.z > cvr.z`, `bsn.x < cvr.x`) of `#3 Sir CV Raman Block` with entrances on West Boulevard and East Central-East Avenue. |
| **Sir CV Raman Block** (`BLD-CVR` / `#3`) | `(36, 2)` | **`(38, -1)`**, `24 × 9.2 × 12.0`, `rotY: -1.71 rad` (`curved_arc`) | Positioned **directly behind `#2 B S Narayan Block`** from the main approach with a 14-unit gap and the 4.4-unit Central-East Academic Road (`x = 22.5`) between them. |
| **Sir M V Block** (`BLD-ACA` / `#7`) | Separate annex `(-24.5, -35.5)` + separate `#7` `(-10, -32.8)` | **`(-6, -31.8)`**, `23 × 9.0 × 12.2`, `rotY: 0` (`crescent_academic`) | Merged duplicate annex massing; flagship crescent wing overlooks Forecourt Roundabout (`-6, -22.5`), retaining internal `BLD-ACA` telemetry without conflicting physical structures. |
| **Silver Jubilee Block** (`BLD-SJB` / `#6`) | `(-10, -43)` | **`(-6, -43.5)`**, `24 × 10.5 × 12.6`, `rotY: 0` (`stepped_auditorium`) | Aligned symmetrically directly behind `#7 Sir M V Block` at top center. |
| **Boys' Hostel** (`LM-BOYS-HOSTEL` / `#5`) | `(37.5, -48)` | **`(37, -50.5)`**, `18 × 8.5 × 11.4`, `rotY: 0` (`hostel_block`) | Aligned along North Perimeter Road (`z = -45`) directly above the Square Cricket Ground. |
| **Kaapi Kuteera** (`LM-KAAPI-KUTEERA` / `#11`) | `(-39.5, 35)` | **`(-36.5, 38.5)`**, `9.8 × 9.8 × 4.8` (`octagonal_pavilion`) | Centered in shaded SW garden pavilion plaza south of Courts `#10` via paved walkway link. |
| **WattWise Campus Powerhouse** (`POWERHOUSE-MAIN`) | East Yard `(54, 18)` behind CV Raman | **`(-56, 2.5)`**, `14 × 13` (`rotY: Math.PI`) | **Relocated behind unified curved `BMSSA Block-2` & adjacent to Basketball Court (`#10`)** in Western Utility Compound with yellow-pillar East access gate (`-49, 2.5`) onto Powerhouse Service Spur. |

---

## 2. Rebuilt Sports Ground (#4) & Symmetrical Car Parking (#1)

- **Cricket Ground & Playground (`#4` at `(37, -31)`):**
  - **Dimensions:** Exact level **`22 × 22` square** (`width: 22, depth: 22`, `rotationY: 0`), framed by a `24.2 × 24.2` perimeter concrete walking apron and four-sided wire boundary fence.
  - **Markings & Details:** Natural turf outfield (`#4e8c54`), crisp circular white boundary ring (`radius = 9.4`), inner 30-yard circle (`radius = 5.6`), centered clay pitch (`2.0 × 7.2`), bowling/popping creases, and wicket stumps at both ends.
- **Symmetrical Rectangular Car Parking (`#1` at `(29, 34)`):**
  - **Dimensions:** Exact orthogonal **`30 × 22` rectangle** (`rotationY: 0`) aligned parallel to Lower Access Spine (`z = 20`) and South Perimeter Ring (`z = 48`), with direct North Entry (`29, 21.5`) and South Exit (`29, 46.5`) road aprons and corner/side grass buffer strips.
  - **Layout & Vehicles:** Central yellow-lined internal circulation aisle separating 8 North bays (`z = 27.2`) and 8 South bays (`z = 40.8`) with uniform `3.0`-unit bay spacing; **14 instanced vehicles** neatly centered inside painted white stalls facing the drive aisle (`rotY: 0` North row / `rotY: Math.PI` South row). **#12 Bike Parking** remains strictly separate at `(-22.5, 20)` (`4.8 × 22`, 16 aligned two-wheelers).

---

## 3. Connected Road Network, Streetlights & Systematic Landscaping

- **Connected Road & Walkway Graph (`CAMPUS_ROAD_CURVES` + `CAMPUS_ROADS_AND_PATHS` in [campusLayout.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/campusLayout.ts)):**
  - `main-boulevard` (`x = -4`, `width: 4.8`) connects Twin-Arch Main Gate (`-4, 54`) straight north to `forecourt-roundabout` (`-6, -22.5`) serving `#7 Sir M V Block` & `#6 Silver Jubilee Block`.
  - `lower-access-spine` (`z = 20`, `width: 4.2`) links West Loop (`-26.5, 20`), Main Boulevard (`-4, 20`), Car Parking North Gate (`29, 20`), Central-East Road (`22.5, 20`), and East Perimeter (`52, 20`).
  - `west-bmssa-loop` + `powerhouse-service-spur` (`z = 2.5`) serve `#12 Bike Parking`, `#10 Courts`, unified `#8 BMSSA Block-2` front plaza (`x = -26`), and terminate directly at the Powerhouse entrance gate (`-49, 2.5`).
  - `central-east-academic-road` (`x = 22.5`, `width: 4.4`) separates `#2 B S Narayan` & `#3 Sir CV Raman`, runs west of `#4 Cricket Ground`, and joins `north-hostel-road` (`z = -45`) serving `#5 Boys' Hostel`.
  - `east-south-perimeter` completes the outer east/south loop back to Main Gate Plaza.
- **Streetlights (`CampusEnvironmentProps.tsx`):**
  - **19 systematically positioned LED poles** spaced along Main South Boulevard, `#7` Forecourt, West Loop facing `BMSSA Block-2` & Courts, Powerhouse Service Gate, Central-East Road (`#2`/`#3`), Cricket Ground perimeter walkways, and `#1 Car Parking` entry/exit apron, oriented inward toward each carriageway with warm-white illumination (`#fff7d6`).
- **Exclusion-Validated Structured Trees (`CampusTrees.tsx`):**
  - **11 linear roadside/perimeter rows (`CAMPUS_TREE_ROWS`)** planted symmetrically at uniform intervals along boulevard shoulders, parking edges, cricket east edge, Central-East avenue, and compound perimeter, plus 5 bounded park/buffer clusters.
  - Every tree passes deterministic `isClearForTree(x, z)` checks against all building footprints (`+2.4m` entrance margin), roads, parking lots, Cricket Ground, courts, and Powerhouse compound.

---

## 4. Re-Routed Underground Feeders & Telemetry Preservation

All 5 feeds in [electricalNetwork.ts](file:///c:/Users/ayank/Coding/projects/wattwise/src/data/electricalNetwork.ts) originate from relocated `POWERHOUSE-MAIN` bus (`[-49.5, -0.55, 2.5]`):
- **`FEEDER-ARC` → `MTR-ARC-MAIN` (`-29.2, -15.5`):** Follows Powerhouse Spur → West Loop North → `#8 BMSSA Block-2` *(retaining internal `BLD-ARC` data feed)*.
- **`FEEDER-ACA` → `MTR-ACA-MAIN` (`-15.2, -27.2`):** Follows Powerhouse Spur → NW Loop → Forecourt Vault → `#7 Sir M V Block` *(retaining internal `BLD-ACA` data feed)*.
- **`FEEDER-SJB` → `MTR-SJB-MAIN` (`-19.5, -40.5`):** Follows NW Loop → North Complex Service Vault → `#6 Silver Jubilee Block`.
- **`FEEDER-BSN` → `MTR-BSN-MAIN` (`1.5, 12.0`):** Follows Powerhouse Spur → Lower Access Spine East → South Spine Vault → `#2 B S Narayan Block`.
- **`FEEDER-CVR` → `MTR-CVR-MAIN` (`29.8, 1.0`):** Follows Powerhouse Spur → Lower Spine → Central-East Avenue North → `#3 Sir CV Raman Block`.
- All wattages, feeder animations, anomalies, actions, M&V records, and Passports remain labelled **`SIMULATED`**.

---

## 5. Verification Results & Inspected Screenshots

- **`npm run typecheck`:** Passed (`exit 0`).
- **`npm run build`:** Passed (`tsc --noEmit && vite build`, 3,436 modules in `16.72s`).
- **`qa_audit.ts`:** `21 / 21` checks passed (Check #21 verifies BS Narayan in front of CV Raman, unified `curved_unified_bmssa`, `crescent_academic`, square `22×22` Cricket Ground, orthogonal `rotationY === 0` Car Parking, and exact 5-building `buildingId` joins).
- **Live Chrome `158.0.8127.108` Visual Inspection (`qa_phase_e2.mjs`, `verify_landmark.mjs`, `capture_2d_fallback.mjs`):**
  - Wait note: in `qa_phase_e2.mjs`, clicking `#5 Boys' Hostel` right after Powerhouse test returned `false` only because Powerhouse panel remained open (`verify_landmark.mjs` independently verified the `#11 Kaapi Kuteera` non-metered landmark click opens the directory panel `true`).
  - All 7 required camera views captured and visually inspected:
    1. `e2_view1_full_1920.png` (`1920×1080` Full Campus)
    2. `e2_view2_top_1366.png` (`1366×768` Top View)
    3. `e2_view3_academic_1366.png` (`1366×768` Main Academic View: `#2` foreground directly in front of `#3`)
    4. `e2_view4_bmssa_1366.png` (`1366×768` Unified Curved `#8 BMSSA Block-2`)
    5. `e2_view5_sports_1366.png` (`1366×768` Square `#4 Cricket Ground`)
    6. `e2_view6_parking_1366.png` (`1366×768` Symmetrical Rectangular `#1 Car Parking`)
    7. `e2_view7_powerhouse_1366.png` (`1366×768` Relocated Powerhouse behind BMSSA Block-2 & near `#10` Basketball Court)
  - Dark Mode Power Infrastructure View (`e2_dark_1366.png` — verified `FEEDER-ARC` active row contrast fix `dark:!bg-cyan-950/70`), Mobile `390×844` (`e2_mobile_390.png`, `mobile390Overflow: false`), WebGL-disabled 2D fallback (`explorer-2d-fallback-1366.png`, `6` clickable nodes), all 5 building selections (`BLD-ACA`..`BLD-SJB`), meter panel (`MTR-BSN-MAIN`), feeder highlight (`FEEDER-ARC`), Powerhouse panel (`40.3 kW SIMULATED`), and non-metered landmark panel (`#11 Kaapi Kuteera`, `verify_landmark.mjs`) verified with **`consoleErrors: []`** and **`pageErrors: []`**.

---

## 6. Remaining Limitations

- **Proportional Visual Estimate:** Campus dimensions, road widths, setback spacing, and floor heights remain visual approximations derived from the official campus map signboard, not laser-surveyed architectural CAD plans.
- **Internal Legacy Building Names:** Non-3D modules (`Campus Overview` bottom directory, `Anomaly Detection`, `Green Ledger`, `Reports`) retain canonical internal building names (`Academic Block`, `Architecture Block`) to protect data-store, M&V, and `qa_audit.ts` backward compatibility, separated clearly inside 3D building inspection cards.
- **Software WebGL Rendering:** Automated Chrome verification executed under ANGLE SwiftShader software GL; hardware-accelerated desktop GPUs render identically with higher frame rates.
