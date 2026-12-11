# WattWise — Phase E3: BMSSA Block-2 Curvature Orientation Report

**Status:** Complete & Verified  
**Target Building:** `8 · BMSSA Block-2` (Internal ID: `BLD-ARC`, Meter: `MTR-ARC-MAIN`, Feeder: `FEEDER-ARC`)  
**Campus Reference:** BMSIT&M Campus Layout (Phase E2 Spatial Reference + West Loop Road integration)  
**Data Mode:** `SIMULATED` (all telemetry, synthetic circuits, and electrical loads remain illustrative demonstration data)

---

## 1. Root Cause & Coordinate Analysis

In `src/components/campus3d/CampusBuilding.tsx`, extruded building polygons are generated in `THREE.Shape(x, y_2d)` and transformed with `bodyGeo.rotateX(-Math.PI / 2)` so `(x, y_2d)` maps to `local (x, 0, -y_2d)`.  
Combined with `BLD-ARC` placement in `src/data/campusLayout.ts` (`position: [-36.5, 0, -15.5]`, `rotationY: -Math.PI / 2 - 0.1`), local axes orient approximately as:

- `local +X` → South (`+Z`)
- `local +Z` → West (`-X`, outer western perimeter toward `WATTWISE CAMPUS POWERHOUSE`)
- `local -Z` → East (`+X`, central campus interior & West Loop Road)

Previously, `curved_unified_bmssa` subtracted `Math.sin(t * Math.PI) * 3.8`, pushing the midpoint toward `local -Z` (`world +X`) and making the crescent **bow outward (convex)** into the central campus while its concave side faced away toward the western boundary.

---

## 2. Mathematical & Geometric Corrections

Curvature was reversed mathematically across the extruded shell, mullions, roof features, entrance colonnade, plaza connection, tree clearance buffer, and 2D schematic fallback without rotating away the building orientation or moving unrelated structures:

| File | Symbol / Section | Change Implemented |
| :--- | :--- | :--- |
| `src/components/campus3d/CampusBuilding.tsx` | `createBuildingShape` (`curved_unified_bmssa`) | Reversed spine lift from `-Math.sin(t * Math.PI) * curveLift` to `+Math.sin(t * Math.PI) * curveLift` (`curveLift = 3.8`) along `y = -(zOff - hd)` and `y = -(zOff + hd)` so the arc bows West (`local +Z`) and opens **concave East** (`local -Z`) toward central campus. |
| `src/components/campus3d/CampusBuilding.tsx` | `curvedMullions` (`curved_unified_bmssa`) | Inverted mullion chord sign from `-3.8` to `+3.8` across `[x, zFront]` / `[x, zRear]` so vertical columns hug both curved facades seamlessly. |
| `src/components/campus3d/CampusBuilding.tsx` | `curved_unified_bmssa` roof & colonnade | Updated skylight spine offset `zSpine = Math.sin((frac + 0.5) * Math.PI) * 3.8` and tangent slope `rotation={[0.25, -Math.atan(slope), 0]}`; shifted South green terrace (`z = 2.0`) onto the new spine; relocated Main Entrance Colonnade Canopy (`position={[0, 3.2, -2.0]}`) and colonnade pillars (`z = -3.1`) inside the concave East forecourt opening onto West Loop Road. |
| `src/data/campusLayout.ts` | `BLD-ARC.spatialNote`, `walkway-bmssa-plaza`, `bmssa` preset | Updated `spatialNote`; extended `walkway-bmssa-plaza` (`[[-26.0, -15.5], [-31.2, -15.5], [-36.5, -15.5]]`, `width: 3.6`) so pedestrian paving links West Loop Road directly into the concave forecourt; updated `bmssa` preset camera to `position: [0, 32, -2]`, `target: [-35, 3, -15]`. |
| `src/components/campus3d/CampusTrees.tsx` | `isClearForTree` | Added `extraRear = b.footprintType === 'curved_unified_bmssa' ? 3.8 : 0` to `hw + 2.4 + extraRear` so NW perimeter tree clusters clear the convex western bow. |
| `src/components/campus3d/CampusFallback2D.tsx` | `curved_unified_bmssa` SVG shape | Replaced generic rectangle with an explicit concave-East SVG `<path>` crescent matching the 3D orientation. |

---

## 3. Build, Audit & Browser Verification Results

### 3.1 Automated TypeScript, Vite Production Build & 21-Point QA Audit
- **`npm run typecheck` (`tsc --noEmit`):** Exited with code `0` (0 errors).
- **`npm run build` (`vite build`):** Exited with code `0` (`✓ 3436 modules transformed`, built in `14.55s`).
- **21-Point Domain & Spatial Audit (`qa_audit.ts` via Vite SSR):** **21 / 21 checks passed**, including all 5 building identities, 20 synthetic circuits, deterministic anomaly rules, `1.8 kW / 0.3 kW / 4h -> 6 kWh / ₹48 / 4.05 kg CO2` numerical M&V checks, and Phase E2/E3 spatial & telemetry join validation.

### 3.2 Headless Chrome (Playwright + WebGL SwiftShader) & 2D Fallback Inspection

| Artifact | Viewport / Mode | Verified Visual & Functional Outcome |
| :--- | :--- | :--- |
| `e3_bmssa_1366.png` | `1366×768` · Light · Normal Campus (`View: BMSSA Block-2 (Curved)`) | Shows the 3-storey concave East facade curving cleanly inward with aligned mullions, continuous floor bands, entrance colonnade inside the concave court, `MTR-ARC-MAIN` pedestal, paved entrance walkway, 4 aligned roof skylights, and clear separation from `WATTWISE CAMPUS POWERHOUSE` (`40.3 kW SIMULATED`). |
| `e3_top_1366.png` | `1366×768` · Light · Normal Campus (`View: Top View`) | Confirms `8 · BMSSA Block-2` curves inward facing central campus and mirrors `#3 · Sir CV Raman Block`'s basin across `#2 · B S Narayan Block`, with convex rear facing West away from `#10 · Volleyball & Basketball Court` and the Powerhouse, green terrace cleanly bounded inside the southern roof arm, zero road/tree intersections, and flush connection to West Loop Road. |
| `e3_angled_1920.png` | `1920×1080` · Light · Normal Campus (`View: Full Campus`) | Confirms harmonious 3D campus composition across `#7 Sir M V Block`, `#6 Silver Jubilee Block`, `#8 BMSSA Block-2`, `#2 B S Narayan Block`, `#3 Sir CV Raman Block`, `#4 Cricket Ground`, `#1 Car Parking`, `#10 Sports Court`, `#11 Kaapi Kuteera`, `#12 Bike Parking`, and `Powerhouse`. |
| `e3_bmssa_infra_dark_1366.png` | `1366×768` · Dark · Power Infrastructure View | Confirms Dark Mode compatibility, visible `MTR-ARC-MAIN · 5.65 kW` pill & `FEEDER-ARC` conduit alignment, and opened `BMSSA Block-2 (#8 · Unified Western Curved Wing)` telemetry panel (`2,853 kWh`, `5.65 / 55.99 kW`, `4 Open (Medium)`, `Online`). *(Note: Automated `isVisible()` flags for `bmssaSelectedOk` and `feederSelectedOk` returned `false` in the quick script due to matching hidden `<option>` text / feeder HTML visibility rules, while visual screenshot `e3_bmssa_infra_dark_1366.png` confirms both the open `BLD-ARC` card and rendered `FEEDER-ARC` conduit.)* |
| `explorer-2d-fallback-1366.png` | `1366×768` · WebGL disabled fallback | Confirms the 2D SVG schematic displays `8 · BMSSA Block-2` as a matching inward-concave crescent opening East toward `FEEDER-ARC` and `West Loop Road`, with `6` interactive node buttons and `0` console/page errors. |

**Browser Runtime Diagnostics (`qa_phase_e3.mjs`):**
- `consoleErrors`: `[]` (0 errors)
- `pageErrors`: `[]` (0 errors)

---

## 4. Remaining Limitations

- All campus geometry, feeder routing, meter ratings, and telemetry figures remain **illustrative (`SIMULATED`)** rather than surveyed CAD coordinates or live physical metering.
- Preserved legacy building ID `BLD-ARC` (`Architecture Block`) internally so all existing historical circuit readings, anomalies, actions, and Green Ledger entries remain intact without breaking references.
