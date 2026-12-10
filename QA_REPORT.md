# WattWise — Functional & Data-Integrity QA Audit Report

**Product:** WattWise (*Find the Waste. Explain the Cause. Prove the Saving.*)  
**Team:** Crimson Protocol | **Event:** CodeRed '26  
**Audit Date:** 2026-12-09 (IST)  
**Verification Method:** Automated TypeScript/Vite SSR execution of domain services (`qa_audit.ts`), static inspection of all 15 route components and store wiring, `npm run typecheck`, and `npm run build`.  
**Important Browser Note:** Live headless/DevTools Chrome inspection could not connect (`ENOENT: C:\Users\ayank\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`), so live DOM rendering/responsive pixel inspection in Chrome remains unexecuted and is recorded under **Failed / Blocked Checks** and **Remaining Limitations**.

---

## 1. Routes Inspected (All 15 Application Routes)

Verified route declarations in `src/App.tsx`, navigation links in `src/components/layout/AppShell.tsx`, shared data binding via `useWattWise()` in `src/store/WattWiseContext.tsx`, and TypeScript compilation across all 15 pages:

| # | Route | Page Component | Nav Group | Status |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `/` | `CampusOverviewPage` | Campus Intelligence | Verified (code + shared store + build) |
| 2 | `/explorer` | `CampusExplorerPage` | Campus Intelligence | Verified (code + shared store + build) |
| 3 | `/monitoring` | `EnergyMonitoringPage` | Campus Intelligence | Verified (code + shared store + build) |
| 4 | `/timetable` | `TimetableOccupancyPage` | Campus Intelligence | Verified (code + CSV/XLSX parser test + build) |
| 5 | `/anomalies` | `AnomalyDetectionPage` | Detection & Action Loop | Verified (code + 6-category engine test + build) |
| 6 | `/ai-insights` | `AiInsightsPage` | Detection & Action Loop | Verified (code + local fallback & demo ML test + build) |
| 7 | `/actions` | `ActionWorkspacePage` | Detection & Action Loop | Verified (code + HITL workflow test + build) |
| 8 | `/ledger` | `GreenLedgerPage` | Ledger & Verification | Verified (code + ledger math test + build) |
| 9 | `/mv-engine` | `MvEnginePage` | Ledger & Verification | Verified (code + M&V math test + build) |
| 10 | `/reports` | `ReportsAnalyticsPage` | Ledger & Verification | Verified (code + totals reconciliation + build) |
| 11 | `/hardware` | `HardwareGatewayPage` | Telemetry & Operations | Verified (code + 5 gateways/15 meters + build) |
| 12 | `/data-quality` | `DataQualityPage` | Telemetry & Operations | Verified (code + quality engine test + build) |
| 13 | `/commercial` | `CommercialCalculatorPage` | Telemetry & Operations | Verified (code + 2%/5%/8% & ₹5L cap test + build) |
| 14 | `/admin` | `AdminConfigPage` | Telemetry & Operations | Verified (code + role guard & config checks + build) |
| 15 | `/demo-controls` | `DemoControlCentrePage` | Telemetry & Operations | Verified (code + 6 injectors & reset flow + build) |

---

## 2. Workflows & Data-Integrity Checks Tested

| Requirement | Workflow / Invariant | Verification Result | Observed Evidence |
| :--- | :--- | :--- | :--- |
| **1–2** | 15 routes & primary navigation links | **Passed** | All 15 routes match between `App.tsx` and `AppShell.tsx`. |
| **3** | Five exact campus buildings everywhere | **Passed** | `Academic Block`, `BSN Block`, `CV Raman Block`, `Architecture Block`, `Silver Jubilee Block`. |
| **4** | Shared dataset coherence (no contradictory totals) | **Passed (after Bug 3 fix)** | `campusTotal = 16485.9 kWh`, sum of 5 buildings = `16485.9 kWh`. |
| **5** | Building selection & filtering | **Passed (logic + code)** | `computeCampusTotals` and `filterReadings` scope KPIs, timelines, anomalies, actions, and ledger by building & date range. |
| **6** | Synthetic reading generator | **Passed** | Deterministic Mulberry32 generator produces `13,440` readings (`7 days × 96 intervals × 20 circuits`) + live-tick generator produces 20 circuit readings per 15-min step. |
| **7** | All 6 anomaly categories detected without duplicates | **Passed** | Detected 13 deduplicated anomalies spanning all 6 categories; re-run yields identical count (`13 === 13`). |
| **8** | Approved timetable overrides | **Passed (after Bug 2 fix)** | `resolveTimetableState` returns `'Approved Override'` for both seeded (`OVR-CVR-001`) and Demo Control injected overnight sessions. |
| **9** | Missing occupancy remains `UNKNOWN` | **Passed** | Explicit `OCC-SJB-01` and unmapped fallback intervals return `'UNKNOWN'` (never `EMPTY`). |
| **10** | Missing telemetry never interpreted as zero | **Passed** | `MISSING` (3) and `STALE` (1) intervals retain `activePowerKw: null` and `energyKwh: null`; `overallCompletenessPct = 99.97%`. |
| **11** | Anomaly review, rejection, approval & completion | **Passed** | `createActionFromAnomaly`, `transitionAction` (`Approved`, `Rejected`, `In Progress`, `Completed`, `Verified`, `Closed`), and `auditEvents` verified. |
| **12** | LocalStorage persistence & demo reset | **Passed (code audit)** | `demoDataService.ts` persists under `wattwise_demo_state_v1` (bounded `extraReadings` to avoid quota overflow); `resetDemo()` clears storage and restores `buildDeterministicSeed()`. |
| **13** | Green Ledger calculations & tier separation | **Passed** | Separates `Potential`, `Estimated`, `Measured Difference`, `Verified` (Demo), and `Inconclusive`. |
| **14** | Savings Passport evidence & calculation match | **Passed** | Both seeded `PASS-WW-001` and freshly minted `runCounterfactualVerification` output match `Verification` and `LedgerEntry` fields with `SIMULATED` status. |
| **15** | Role switching & demonstration permissions | **Passed** | `getRolePermissions` enforces `Viewer < Reviewer < Action Approver < Administrator` gates in UI; clearly labelled prototype-only RBAC (not production auth). |
| **16** | Demo Control Centre injection & reset | **Passed (after Bug 2 fix)** | Verified `after_hours_classroom`, `demand_spike`, `approved_overnight_lab`, `meter_offline`, `missing_occupancy`, `baseload_drift`, `simulateCorrectiveActionDemo`, clock fast-forward, and reset. |
| **17** | CSV and XLSX timetable import | **Passed (after Bug 1 fix)** | CSV parser (`1 valid, 1 error` on mixed test file) and SheetJS `.xlsx` parser (`1 valid, 0 errors`) both pass. |
| **18** | Reports & exports | **Passed (code audit)** | All 8 report tabs read from shared store and invoke `downloadCsv` / `window.print()`. |
| **19** | Chart axes, units, date ranges & building labels | **Passed (code audit)** | ECharts configured with explicit `kW`, `kWh`, `₹`, IST timestamps, and exact 5 building names. |
| **20** | Responsive layout at laptop resolution | **Not Run in Live Browser** | Tailwind responsive grids (`sm:`, `lg:`, `xl:`) inspected in code; visual screenshot check blocked by missing Chrome remote debugging port. |
| **21** | Browser console errors & broken imports | **Partial** | Zero TypeScript/Vite import/bundle errors (`tsc --noEmit` & `vite build` exit 0); live Chrome DevTools console check blocked (`DevToolsActivePort` ENOENT). |

---

## 3. Numerical Acceptance Validation Results

Executed via Vite SSR service runner against `seedGenerator.ts`, `anomalyService.ts`, `baselineService.ts`, `financialService.ts`, `carbonService.ts`, and `verificationService.ts`:

| Check | Expected Value | Observed Value | Status |
| :--- | :--- | :--- | :--- |
| Observed power (`CIR-ACA-01` Dec 08 19:00–23:00) | `1.8 kW` | `1.8 kW` | **PASS** |
| Expected idle power | `0.3 kW` | `0.3 kW` | **PASS** |
| Duration | `4 hours` (`240 min`) | `240 min` (`4 hours`) | **PASS** |
| Potential opportunity | `6 kWh` | `6 kWh` | **PASS** |
| Adjusted counterfactual baseline | `7.2 kWh` | `7.2 kWh` | **PASS** |
| Post-action energy | `1.2 kWh` | `1.2 kWh` | **PASS** |
| Calculated difference (`7.2 − 1.2`) | `6 kWh` | `6 kWh` | **PASS** |
| Illustrative tariff | `₹8/kWh` | `₹8/kWh` | **PASS** |
| Cost impact | `₹48` | `₹48` | **PASS** |
| Emission factor (`FY 2025–26`) | `0.675 kg CO2/kWh` | `0.675 kg CO2/kWh` | **PASS** |
| Estimated CO2 impact | `4.05 kg` | `4.05 kg` | **PASS** |
| Commercial 5% sensitivity (5 bldgs, ₹48L bill) | Gross ₹2.4L / SaaS ₹1.5L / Perf ₹48k / Retained ₹42k | Exact match (`isCapApplied: false`) | **PASS** |
| Commercial ₹5L performance fee cap (high bill case) | Capped at `₹5,00,000` | `500000` (`isCapApplied: true`) | **PASS** |

---

## 4. Passed & Failed Tests Summary

- **Passed Automated Checks:** `20 / 20` assertions in final QA run (`qa_audit.ts`) + `npm run typecheck` (exit `0`) + `npm run build` (exit `0`, 2,847 modules transformed in `1.59s`).
- **Initial Failures Found & Fixed During Audit:**
  1. CSV timetable import initially returned `valid=0, errors=2` because SheetJS auto-converted ISO dates in CSV to Excel numeric serials.
  2. `XLSX.SSF.parse_date_code` threw `TypeError` in ESM SSR bundle interop.
  3. `campusTotal` vs sum of 5 buildings differed by `0.5 kWh` due to intermediate 15-min rounding.
  4. `approved_overnight_lab` demo injection placed readings at `00:00 IST` outside its own `20:00–23:59` override.
- **Blocked / Unexecuted Test:**
  - Live Chrome browser rendering & console capture via `chrome_devtools` MCP failed to connect (`Could not find DevToolsActivePort at C:\Users\ayank\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`).

---

## 5. Runtime, Console & Build Issues

- **Initial TypeScript/Build:** Clean (`0` errors after `npm run typecheck` and `npm run build`).
- **SSR Runtime Bug Discovered & Fixed:** `XLSX.SSF` was `undefined` when imported under Vite SSR ESM interop; replaced with deterministic UTC Excel serial-date arithmetic.
- **Live Browser Console:** Not directly observed because Chrome remote debugging was unavailable.

---

## 6. Bugs Fixed During Audit

1. **CSV & XLSX Date Parsing (`src/services/contextService.ts`):**
   - Added `normalizeDate()` supporting Excel 1900 serial date numbers (`(val - 25569) * 86400 * 1000`), `Date` objects, `YYYY-MM-DD`, and `DD/MM/YYYY` strings without relying on `XLSX.SSF`.
2. **Approved Overnight Lab Injection Window (`src/services/readingService.ts`):**
   - Anchored `approved_overnight_lab` injected readings to `21:00–22:00 IST` inside the created `20:00–23:59` override window so `resolveTimetableState` accurately resolves `'Approved Override'`. Also anchored `demand_spike` to `14:00 IST` daytime so it does not collide with night-time persistence rules.
3. **Campus vs Building Total Precision (`src/services/readingService.ts`):**
   - Preserved full floating precision in `aggregateMainMeterTimeline` interval `energyKwh` so campus totals (`16485.9 kWh`) match the sum of all five buildings (`16485.9 kWh`) with zero rounding drift.
4. **4-Hour Classroom Lighting Acceptance Alignment (`src/data/seedGenerator.ts`, `src/services/baselineService.ts`, `src/pages/MvEnginePage.tsx`):**
   - Aligned `CIR-ACA-01` idle baseline to `0.3 kW`, evening baseline taper to end at `19:00 IST`, Dec 08 anomaly window to `19:00–23:00 IST` (4 hours @ `1.8 kW` observed vs `0.3 kW` idle = `6.0 kWh` opportunity), Dec 06 post-action window to `19:00–23:00 IST` (`0.3 kW` = `1.2 kWh`), and `ACT-WW-001`/`VER-WW-001`/`PASS-WW-001`/`MvEnginePage` periods to match.
5. **UI Input & Select Guards (`src/pages/ActionWorkspacePage.tsx`, `src/pages/AdminConfigPage.tsx`):**
   - Prevented stale anomaly ID selection when `openAnomalies` shrinks in `ActionWorkspacePage`, and guarded tariff / emission-factor numeric inputs in `AdminConfigPage` against `NaN` or negative values.

---

## 7. Remaining Limitations

1. **Live Browser Verification Pending Chrome Remote Debugging:** Automated Chrome DevTools verification could not attach because `DevToolsActivePort` was absent. Visual chart layout and live browser console output should be spot-checked in Chrome at `http://localhost:5173/`.
2. **All Data Remains `SIMULATED`:** No physical ESP32 gateways, RS485 Modbus RTU meters, or utility bills are connected. All readings, hardware statuses, and M&V savings are simulated.
3. **Prototype Role Switcher Only:** The top-bar role switcher (`Viewer`, `Reviewer`, `Action Approver`, `Administrator`) demonstrates UI permission gating only and is not production authentication or security.
4. **Simulated AI & ML Outputs:** No Gemini API secret is bundled in frontend code; AI explanations use a deterministic evidence-bounded local fallback unless connected to a server-side proxy. Isolation Forest and XGBoost panels display demonstration-only estimates, not trained models.
5. **Vite Bundle Chunk Warning:** `vite build` reports a single main JS chunk (`~1,997 kB` unminified-split / `632 kB` gzipped) due to bundling ECharts and SheetJS together; code-splitting can be added later if desired.
