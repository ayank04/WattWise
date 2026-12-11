# WattWise — Phase D Live Browser QA & Visual Regression Report

**Audit Date:** 2026-12-10  
**Target URL:** `http://localhost:5173/` (Vite `v8.4.2`)  
**Browser & Automation Method:** Google Chrome `158.0.8127.108` launched with isolated temporary `--user-data-dir` profiles, remote debugging ports (`9222`/`9223`), and `playwright-core` over CDP (user's existing Edge/Chrome profiles untouched). WebGL tests ran under Chromium ANGLE SwiftShader (`--enable-webgl --use-gl=angle --use-angle=swiftshader`); 2D fallback was tested cleanly by stubbing `HTMLCanvasElement.prototype.getContext` to return `null` for `webgl`/`webgl2`/`experimental-webgl`.  
**Domain & Data Integrity:** All metrics remain explicitly labelled `SIMULATED`, `DERIVED`, `ESTIMATED`, or `Verified (Demo)`. Zero physical campus claims or live meter integrations added.

---

## 1. Routes Verified (15 / 15)

Every route rendered non-empty content, expected headings, active navigation state, zero console errors, zero uncaught page errors, and zero horizontal overflow (`scrollWidth === innerWidth`) at both **`1920×1080`** and **`1366×768`**:

| Route | Heading Observed | 1920×1080 Overflow | 1366×768 Overflow | Status |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `WattWise Campus Overview` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/explorer` | `3D Campus Explorer` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/monitoring` | `Energy Monitoring` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/timetable` | `Timetable & Occupancy` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/anomalies` | `Unusual Consumption Investigation` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/ai-insights` | `AI Insights & Forecasting` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/actions` | `Action Workspace & Accountability` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/ledger` | `Green Ledger & Financial Audit` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/mv-engine` | `Savings Verification (M&V Engine)` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/hardware` | `Infrastructure & Gateway Monitoring` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/data-quality` | `Data Quality & Reading Availability` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/reports` | `Reports` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/admin` | `Administration` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/commercial` | `Financial & Commercial Calculator` | None (`1920/1920`) | None (`1366/1366`) | Pass |
| `/demo-controls` | `Demo Control Centre` | None (`1920/1920`) | None (`1366/1366`) | Pass |

---

## 2. Theme & Sidebar Verification (Light / Dark / Collapsed / Persistence)

- **Light Mode (Expanded `250px`, `mainLeft: 282px`):** Sidebar `rgb(255, 255, 255)`, ink `rgb(23, 38, 61)`, active pill `rgb(8, 127, 120)` (`#087F78`), body canvas `rgb(245, 247, 248)`.
- **Dark Mode (Expanded `250px` + Reload Persistence):** `html.dark`, `data-theme="dark"`, `localStorage.wattwise_theme_v1="dark"` persisted cleanly across full reload; sidebar `rgb(15, 23, 42)` (`#0F172A`), ink `rgb(241, 245, 249)`, header `rgb(19, 28, 46)`, body `rgb(11, 18, 32)`, active pill `rgb(13, 148, 136)`.
- **Collapsed Sidebar (`76px`, `mainLeft: 108px`):** Tested in both Dark and Light themes and verified persisted Light + Collapsed state across page reload (`asideWidth: 76`, `mainLeft: 108`, `asideBg: rgb(255, 255, 255)`).
- **Mobile Navigation Drawer (`390×844`):**
  - Opens cleanly in Light and Dark (`rgb(15, 23, 42)`) modes with legible contrast and complete `"CRIMSON PROTOCOL · CODERED '26"` header.
  - Auto-closes cleanly upon navigating to `/anomalies` (`drawerAutoClosedOnNav: true`).
- **Timing Note:** Under SwiftShader software WebGL load on `/`, rapid CSS theme-switch sampling (`450–650ms`) caught mid-transition computed values before settling; without SwiftShader overhead (`probe.mjs`), CSS custom properties and computed backgrounds converged within `50ms`.

---

## 3. Responsive Matrix (`1366×768`, `1280×720`, `768×1024`, `390×844`)

Checked across representative data-heavy and 3D routes (`/`, `/anomalies`, `/actions`, `/ledger`, `/demo-controls`, `/explorer`):

| Viewport | Routes Checked | Horizontal Overflow (`scrollWidth > innerWidth + 1`) | Notes |
| :--- | :--- | :--- | :--- |
| `1366×768` | All 15 routes | `0 / 15` | Clean desktop layout; right-panel 3D view & tables fit cleanly |
| `1280×720` | 6 core routes | `0 / 6` | No clipping or horizontal scrollbars |
| `768×1024` | 6 core routes | `0 / 6` | Responsive grid stacking intact |
| `390×844` | 6 core routes | `0 / 6` | Single-column KPI cards & slide-in drawer work cleanly |

---

## 4. 3D Campus & 2D Fallback Verification (`/explorer`)

- **WebGL Scene Load:** Mounted `<canvas>` (`612×658` with docked right panel at `1366×768`).
- **Orbit & Zoom:** Executed canvas pointer-drag orbit and scroll-wheel zoom without exceptions.
- **Powerhouse & Feeders:** Clicking `Powerhouse` opens `WattWise Campus Powerhouse` panel with `40.3 kW` total simulated load, substation zone table, and clickable `FEEDER-ACA` row.
- **Building Selector:** Selecting `BSN Block` (`BLD-BSN`) updates the right-hand detail panel with circuits, consumption, and monitoring links.
- **Visualization Presets & Camera Controls:** Tested `Power Infrastructure View`, `Energy Intensity` (updates legend), `Normal Campus`, `Top`, `Reset`, and `3D Navigation Help` popover cleanly.
- **Fullscreen:** Invoked `Toggle Fullscreen` handler without runtime errors (`fullscreenTriggeredInHeadless: false` — expected because headless Chromium declines `requestFullscreen()` without an OS user activation window).
- **2D Fallback (`CampusFallback2D`):** Verified with WebGL context stubbed to `null`; displays the unobstructed amber fallback banner, interactive 5-building + Powerhouse schematic (`6` clickable nodes), and red dashed feeder routes.

---

## 5. End-to-End Simulated Workflow Validation

Executed full HITL flow in live Chrome:
1. **`/demo-controls`:** Clicked `Inject Classroom After-Hours` -> simulation banner & alerts updated (`SIMULATED`).
2. **`/anomalies`:** Filtered `"Classroom"` -> verified `1.8 kW` observed demand vs `0.3 kW` idle baseline -> opened `Assign to Operator` form and submitted corrective action (`assignedActionCreated: true`).
3. **`/actions`:** Approved queued action via sequential transition controls (`Approved -> Assigned`).
4. **`/ledger` & `PASS-WW-001`:** Verified `Green Ledger & Financial Audit` and opened `PASS-WW-001` Savings Passport certificate confirming consistent values (`7.2 kWh` adjusted baseline, `1.2 kWh` post-action, `6 kWh` difference, `₹48.00` indicative cost, `4.05 kg CO2`, `TARIFF-KA-HT-v2026.1`, `CEA-CO2-v2025-26`, `SIMULATED · DEMO RECORD`).

---

## 6. Defects Found & Fixed During Phase D

| # | Severity | Route / Viewport | Defect Description | Root Cause & Component Fix | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Medium | Global Header (`1920×1080`, `1366×768`) | Clicking Theme Toggle or Start Presentation left focus on the icon button, keeping `"Switch to light mode"` tooltip stuck visible on screen. | `src/components/ui/Tooltip.tsx`: Restricted focus display to `:focus-visible` via `matches(':focus-visible')` and dismissed on click. | Re-captured `overview-dark-1920.png`; tooltip no longer sticks. |
| 2 | Low | `/ledger` (`1366×768`) | `"Est. Carbon"` / `"41.85 kg CO2"` wrapped onto two lines in 5-column cards. | `src/pages/GreenLedgerPage.tsx`: Shortened labels to `"Cost"` / `"Est. CO2"` with `whitespace-nowrap`. | Re-captured `ledger-dark-1366.png`; single-line alignment confirmed. |
| 3 | Low | `/actions` (`1366×768`) | `"New Action from Anomaly"` wrapped onto two lines and `"Owner: All"` select clipped slightly on the right. | `src/pages/ActionWorkspacePage.tsx`: Added `shrink-0 whitespace-nowrap` and `min-w-0` container constraints. | Re-captured `actions-light-1366.png`; clean fit. |
| 4 | **High** | `/` & `/explorer` -> `/demo-controls` (`All`) | Unmounting 3D canvas across route navigation triggered `"Attempted to synchronously unmount a root while React was already rendering"` console errors and an uncaught `NotFoundError: removeChild` exception; floating meter/building pills also overlapped `z-20` camera HUD. | Replaced `@react-three/drei`'s internal `<Html>` (`createRoot` portal unmount race) with a native React 19 external DOM overlay registry (`src/components/campus3d/SceneHtml.tsx` + `SceneOverlayLayer` at `z-10` inside `Campus3DViewer.tsx`) and updated `BuildingStatusMarker.tsx`, `CampusLabels.tsx`, `CampusMeterCabinet.tsx`, and `CampusPowerhouse.tsx`. | Re-ran QA Part 1 & Part 2: `consoleErrors: []`, `pageErrors: []`, badges cleanly layered beneath `z-20` HUD (`explorer-powerhouse-1366.png`). |
| 5 | Medium | `/explorer` (2D Fallback) (`1366×768`) | When WebGL was unavailable or errored, 3D floating camera controls (`CampusCameraControls`) and layer bar rendered on top of `CampusFallback2D`'s amber notice and bottom SVG `POWERHOUSE` box. | `src/components/campus3d/Campus3DViewer.tsx`: Added `webglError` state wired to `CanvasErrorBoundary.onError` and gated the 3D HUD & layer bars behind `webglSupported && !webglError`. | Verified in `explorer-2d-fallback-1366.png`; clean fallback banner & schematic. |
| 6 | Medium | Mobile Drawer (`390×844`) | Offscreen drawer stayed exposed to visibility/focus checks via `opacity-0 -translate-x-full` without `invisible`; `"CRIMSON PROTOCOL · CODERED '26"` clipped at `CODEREI`. | `src/components/layout/AppShell.tsx`: Added `visible`/`invisible` utility classes on drawer container, widened drawer to `w-[292px]`, and applied `truncate` + `flex-1 min-w-0` spacing. | Verified in `mobile-drawer-dark-390.png` and `drawerAutoClosedOnNav: true`. |
| 7 | Low | `/` Initial Load | Browser logged `404 (Not Found)` for `/favicon.ico`. | `index.html`: Added inline SVG data-URI `<link rel="icon">`. | Re-ran QA Part 1 & Part 2: zero `404` console errors. |

---

## 7. Key Inspected Screenshots (Scratch Verification Archive)

All screenshots below were inspected directly during Phase D:
- `overview-light-1920.png` & `overview-dark-1920.png` — Expanded Light/Dark overview parity, ECharts dark axes/legends, sticky-tooltip resolved.
- `collapsed-dark-1920.png` — `76px` collapsed dark sidebar with `mainLeft: 108px`.
- `overview-mobile-390.png` & `mobile-drawer-dark-390.png` — Responsive mobile overview & dark slide-in drawer with unclipped Crimson Protocol header.
- `explorer-light-1366.png`, `explorer-dark-1366.png`, `explorer-powerhouse-1366.png` — 3D digital twin, docked Powerhouse/Building panels, and `z-10` SceneHtml badges beneath `z-20` HUD.
- `explorer-2d-fallback-1366.png` — WebGL-disabled 2D campus schematic fallback with zero HUD collision.
- `anomalies-light-1366.png` & `anomalies-dark-1366.png` — 3-panel investigation console & evidence timeline.
- `ledger-dark-1366.png`, `actions-light-1366.png`, `passport-light-1440.png` — Dark Green Ledger, Light Action Workspace, and `PASS-WW-001` audit certificate (`6 kWh`, `₹48.00`, `4.05 kg CO2`).

---

## 8. Final Post-Fix Verification Results

- **`npm run typecheck` (`tsc --noEmit`):** Passed (`exit 0`, zero errors).
- **`npm run build` (`vite build`):** Passed (`exit 0`, 3,434 modules built in `1.18s`).
- **`qa_audit.ts` (21-point automated domain & math suite):** `21 / 21` checks passed (including `1.8 kW / 0.3 kW / 4h -> 6 kWh`, `7.2 - 1.2 -> 6 kWh / ₹48 / 4.05 kg CO2`, 5-building sum `16485.9 kWh`, missing != zero telemetry, `UNKNOWN` occupancy, CSV & XLSX parsers, and 3D `buildingId` telemetry joins).
- **Live Chrome QA Part 1 & Part 2:** Passed with `consoleErrors: []` and `pageErrors: []`.

---

## 9. Remaining Limitations

- **Desktop `250px` Sidebar Subtitle:** While the `292px` mobile drawer displays `"CRIMSON PROTOCOL · CODERED '26"` completely, the expanded `250px` desktop sidebar still truncates the trailing `'26` (`CRIMSON PROTOCOL · CODERED ...`) cleanly with ellipsis (`text-overflow: ellipsis`) to keep the sidebar compact.
- **Headless Software WebGL & Fullscreen API:** Automated Chrome ran under ANGLE SwiftShader (`--use-angle=swiftshader`), which throttles frame rates slightly relative to hardware GPU WebGL and rejects `Element.requestFullscreen()` in headless mode without an interactive desktop window gesture.
- **Simulated Telemetry Only:** All readings, feeder flows, anomalies, Gemini fallback explanations, ML experiment scores, and M&V savings certificates are simulated LocalStorage datasets with no active hardware meter polling.
