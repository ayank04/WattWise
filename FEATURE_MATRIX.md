# WattWise — Repository Audit & Feature Implementation Matrix

**Product:** WattWise — *Find the Waste. Explain the Cause. Prove the Saving.*  
**Team:** Crimson Protocol | **Event:** CodeRed '26  
**Campus Identity:** WattWise Demo Campus (`Asia/Kolkata`, 5 Buildings, 5 Main Meters, 20 Circuits)

---

## 1. Repository Audit

| Item | Finding |
| :--- | :--- |
| **Workspace Path** | `c:\Users\ayank\Coding\projects\wattwise` |
| **Existing Files** | None (empty directory) |
| **Existing Technology Stack** | None pre-installed; Node `v22.22.2` and npm `10.9.7` available |
| **Components Worth Retaining** | N/A (greenfield prototype) |
| **Missing Dependencies** | `react`, `react-dom`, `react-router-dom`, `lucide-react`, `echarts`, `xlsx`, `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite` (or PostCSS setup) |

---

## 2. Proposed Application Structure

Designed as a modular TypeScript SPA whose service interfaces and canonical schemas map cleanly to a future **Python FastAPI + PostgreSQL** backend without rewriting UI components:

```text
wattwise/
├── FEATURE_MATRIX.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── types/
    │   └── domain.ts              # Canonical Campus→Reading, Anomaly, Action, M&V, Passport, Gateway, Audit schemas
    ├── data/
    │   └── seedGenerator.ts       # Deterministic 7-day 15-min Asia/Kolkata dataset (5 buildings, 5 main meters, 20 circuits)
    ├── services/
    │   ├── demoDataService.ts     # LocalStorage-backed state & reset service (FastAPI-replaceable boundary)
    │   ├── readingService.ts      # Reading queries, immutable raw vs derived separation, live-tick simulation
    │   ├── dataQualityService.ts  # Missing, duplicate, stale, invalid, out-of-order, rollover, implausible checks
    │   ├── baselineService.ts     # Detection baselines vs M&V counterfactual baselines (kept strictly separate)
    │   ├── contextService.ts      # Schedule, override, and occupancy (PRESENT/ABSENT/COARSE/UNKNOWN) resolution
    │   ├── anomalyService.ts      # Deterministic 6-category rules engine (deduplicated, reproducible IDs)
    │   ├── explanationService.ts  # Evidence-bounded natural-language generator + Gemini API readiness boundary
    │   ├── actionService.ts       # 8-stage HITL workflow (role-gated, no autonomous switching)
    │   ├── verificationService.ts # IPMVP-inspired counterfactual M&V engine & Savings Passport builder
    │   ├── financialService.ts    # Tariff & commercial SaaS + 20% perf fee (₹5L cap) + 2%/5%/8% sensitivity
    │   ├── carbonService.ts       # FY 2025-26 weighted-average emission factor calculations
    │   └── exportService.ts       # CSV downloads & printable Savings Passport / report support
    ├── store/
    │   └── WattWiseContext.tsx    # Connected reactive application state + simulation clock + role switcher
    ├── components/
    │   ├── layout/                # Navy sidebar, top header with role switcher, status pills, notifications drawer
    │   ├── common/                # StatusBadge (SIMULATED/DERIVED/ESTIMATED/VERIFIED/PROPOSED), EChartsWrapper, KpiCard
    │   └── ...                    # Modals, Passport printable view, Demo Control quick bar
    └── pages/
        ├── CampusOverviewPage.tsx
        ├── CampusExplorerPage.tsx
        ├── EnergyMonitoringPage.tsx
        ├── TimetableOccupancyPage.tsx
        ├── AnomalyDetectionPage.tsx
        ├── AiInsightsPage.tsx
        ├── ActionWorkspacePage.tsx
        ├── GreenLedgerPage.tsx
        ├── MvEnginePage.tsx
        ├── HardwareGatewayPage.tsx
        ├── DataQualityPage.tsx
        ├── ReportsAnalyticsPage.tsx
        ├── AdminConfigPage.tsx
        ├── CommercialCalculatorPage.tsx
        └── DemoControlCentrePage.tsx
```

---

## 3. Complete Feature Implementation Matrix

| ID | Feature / Section | Application Location | Implementation Method | Data Dependency | Functional Acceptance Test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A** | Campus Overview | `/` (`CampusOverviewPage`) | KPI cards, ECharts trend/comparison/top-circuits charts, alerts & connectivity summary, building & date range filters | Canonical readings, anomalies, actions, ledger, gateways | Selecting any of the 5 buildings or changing date range updates KPIs, charts, and alerts coherently | Implemented (SIMULATED data) |
| **B** | Campus Explorer | `/explorer` (`CampusExplorerPage`) | Interactive 5-building cards, schematic block diagram (non-geographic), drill-down hierarchy Campus→Building→Floor→Area→Circuit→Channel | Hierarchy entities, readings, anomalies, gateways | Clicking any building opens Floor/Area/Circuit/Channel hierarchy and meter metrics | Implemented (SIMULATED data) |
| **C** | Energy Monitoring | `/monitoring` (`EnergyMonitoringPage`) | Main-meter & submeter switcher, 5 ECharts visualizations, shared vs dedicated filter, per-circuit detail drawer/panel | 15-min readings, detection baselines, circuits | Inspecting any of 20 circuits shows kW, kWh, expected vs observed, weekday/weekend, shared status | Implemented (SIMULATED data) |
| **D** | Timetable & Occupancy | `/timetable` (`TimetableOccupancyPage`) | CSV & XLSX parser (`xlsx`), schema validation, error reporting, preview, overrides, coarse occupancy (`PRESENT`/`ABSENT`/`COARSE OCCUPANCY BAND`/`UNKNOWN`) | Schedules, overrides, occupancy observations | Upload valid/invalid CSV or XLSX; missing occupancy shows `UNKNOWN` (never `EMPTY`); create override | Implemented |
| **E** | Anomaly Detection | `/anomalies` (`AnomalyDetectionPage`) | Deterministic 6-category rules engine, deduplicated IDs, severity/building/category/date/search filters, detail drawer, review status | Readings, baselines, schedules, occupancy, data quality | Filters narrow inbox; all 6 categories represented; detail view lists evidence & checks without duplicate spam | Implemented (SIMULATED data) |
| **F** | AI Insights & Forecasting | `/ai-insights` (`AiInsightsPage`) | Evidence-bounded deterministic local NL explanation fallback + Gemini server-proxy hook; clearly labelled demonstration-only Isolation Forest & XGBoost panels + chronological validation note | Anomalies, readings, tariff, emission factor | Explanation cites only observed anomaly JSON fields; Gemini secret never in frontend; ML panels clearly labelled demo-only | Simulated (local fallback & demo ML estimates) |
| **G** | Action Workspace | `/actions` (`ActionWorkspacePage`) | 8-stage HITL pipeline, 4 dispositions, owner assignment, corrective action selection, approval/rejection, completion & timestamps, audit trail | Anomalies, actions, users/roles, audit events | Role-gated approve/reject/complete transitions update action state, audit log, and linked Green Ledger status | Implemented |
| **H** | WattWise Green Ledger | `/ledger` (`GreenLedgerPage`) | Distinguishes `Potential`, `Estimated`, `Measured Difference`, `Verified` (Demo), `Inconclusive`; summary KPIs, filterable ledger table, opens Savings Passport | Ledger entries, verifications, passports | Ledger totals match underlying entries; selecting any record opens full Savings Passport | Implemented (SIMULATED data) |
| **I** | Measurement & Verification | `/mv-engine` (`MvEnginePage`) | Counterfactual M&V calculator (`Adjusted Baseline - Post-Action`), separate from detection baselines; includes default 7.2 → 1.2 kWh (6.0 kWh, ₹48, 4.05 kg CO2) scenario & custom runs | Verification records, readings, schedules, tariff, emission factor | Default scenario computes 6.0 kWh / ₹48 / 4.05 kg CO2; changing period/adjustments updates reproducible output | Implemented (SIMULATED M&V) |
| **J** | Savings Passport | `/ledger` & `/mv-engine` (`SavingsPassportModal`) | Complete 7-group structured record (Identity, Evidence, Decision, Action, M&V, Financial/Env, Audit), print CSS view & CSV export | Passport, anomaly, action, verification, audit trail | Printing opens clean layout; CSV export downloads complete passport fields | Implemented |
| **K** | Hardware & Gateway Monitoring | `/hardware` (`HardwareGatewayPage`) | 5 simulated ESP32 gateways, RS485/Modbus RTU/MQTT-WiFi telemetry, heartbeat, firmware, register map, buffer status, Online/Offline/Delayed/Warning badges | Gateway & meter health records | Displays 5 gateways & 25 meter endpoints with explicit "Physical meter integration not yet active" banner | Simulated |
| **L** | Data Quality & Reliability | `/data-quality` (`DataQualityPage`) | Detects missing, duplicate, invalid timestamp, stale, out-of-order, implausible, cumulative reset, rollover, gateway disconnect; raw immutable vs derived view | Raw readings, derived readings, gateways | Missing ≠ Zero verified; injecting meter offline updates completeness %, stale/missing counters, and meter health | Implemented (SIMULATED telemetry) |
| **M** | Reports & Analytics | `/reports` (`ReportsAnalyticsPage`) | Daily, weekly, building comparison, circuit comparison, anomaly, action completion, savings, environmental impact tabs + CSV/print export | All domain datasets | Switching report tabs renders consistent campus metrics and exports valid CSVs | Implemented |
| **N** | Administration & Configuration | `/admin` (`AdminConfigPage`) | Editable campus/buildings/floors/areas/circuits/main-meters, detection thresholds, tariff (₹8/kWh default), FY 2025-26 emission factor (0.675 kg/kWh), roles, data-source status | All config & hierarchy entities | Editing circuit name or tariff/emission factor persists in LocalStorage and recalculates affected views | Implemented |
| **O** | User & Role Management | Header Role Switcher + `/admin` | Demonstration role switcher (`Viewer`, `Reviewer`, `Action Approver`, `Administrator`) enforcing UI action gates | Current user & role permissions | Switching to `Viewer` disables review/approval/admin edits; `Approver` unlocks action approval | Implemented (Prototype demo RBAC) |
| **P** | Notification Centre | Header Bell Drawer | Live notifications for high-severity alerts, unreviewed alerts, pending approvals, overdue actions, meter offline, missing telemetry, data quality, completed M&V | Anomalies, actions, gateways, data quality | Read/unread toggle and Mark All Read persist; injecting demo events pushes new notifications | Implemented |
| **Q** | Financial & Commercial Calculator | `/commercial` (`CommercialCalculatorPage`) | Interactive SaaS (₹30,000/bldg/yr) + 20% verified savings fee (₹5,00,000 cap) + 2%/5%/8% sensitivity chart & payback | Commercial scenario inputs & ledger context | Changing building count, bill, or rate recalculates gross savings, capped fee, net customer value, ROI | Implemented (Proposed assumptions) |
| **R** | Demo Control Centre | `/demo-controls` (`DemoControlCentrePage`) | Building selector + 6 scenario injectors + simulate corrective action + fast-forward time + pause/resume clock + full reset | Full WattWise store | Injecting any scenario updates readings, anomalies, data quality, notifications & overview; Reset restores deterministic baseline | Implemented |
| **S** | Presentation & Demonstration Mode (Enhancement 06) | `AppShell` + `PresentationOverlay` + `CampusOverviewPage` | Full-screen distraction-free mode hiding chrome, prominent `"Start Presentation"` CTA, 12-step hackathon walkthrough (`Step 1` Campus → `Step 12` `PASS-WW-001`), Pause/Auto-Play toggle, live Action simulation CTA, `resetDemo()` restart & keyboard navigation | Full WattWise store | Steps 1–12 navigate target routes, apply building focus, open `PASS-WW-001`, and restore scenario via Restart | Implemented |
| **T** | Phase 13: Interactive 3D Campus Digital Twin | `/` (`CampusOverviewPage`) & `/explorer` (`CampusExplorerPage`) via `src/components/campus3d/*` & `src/data/campusLayout.ts` | Procedural Three.js / React Three Fiber v9 (`@react-three/fiber@^9.8.2`, `@react-three/drei@^10.7.9`) 5-building extruded campus, instanced trees, hover/click issue cards, layers, camera controls, 3D tour, and 2D WebGL fallback | `WattWiseContext` (exact `buildingId` joins), `campusLayout.ts` | All 5 blocks join by `buildingId`; responsive HUD and non-overlapping layer/camera controls across desktop/tablet/mobile | Implemented (Provisional layout) |
| **U** | Phase 14: Global Dark Mode & Design Tokens | `ThemeContext` (`src/store/ThemeContext.tsx`) + `index.html` + `src/index.css` + `EChartsWrapper` + `CampusScene` | Synchronous FOUC-free LocalStorage (`wattwise_theme_v1`) + first-visit OS `prefers-color-scheme` detection; Sun/Moon toggle in Command Centre header with Tooltip; CSS variable tokens (`--ww-*`) across all 15 routes, inputs, modals & tables; live ECharts & Three.js sky theming without scene remount | `ThemeContext` (isolated from telemetry store) | Zero TypeScript/Vite errors; charts re-apply theme via `setOption` without `dispose()` | Implemented (Live browser test pending Chrome DevTools) |
| **V** | Phase 14: Floating Collapsible Sidebar & Mobile Drawer | `src/components/layout/AppShell.tsx` | Desktop fixed floating rounded (`18px`) navy sidebar (`250px` / `76px` collapsed, `16px` margin) with persisted state (`wattwise_sidebar_collapsed_v1`), auto-adjusting main padding (`282px` / `108px`), independent sidebar scroll, and dedicated mobile/tablet slide-in drawer with body scroll-lock & Escape close | `localStorage` + `AppShell` | Verified cleanly in build and code structure; desktop/mobile viewport visual checks pending live browser | Implemented (Live browser test pending Chrome DevTools) |
| **W** | Phase 14: Scrolling & Restrained Micro-Interactions | `src/index.css` + `ScrollToTopButton` + `KpiCard` + `Modal` + `SavingsPassportModal` + `ReportsAnalyticsPage` | Floating `ScrollToTopButton` (`window.scrollY > 320`), smooth CSS transitions (`150ms–200ms`), route entrance transitions, modal scale/fade, `kpi-value-enter` on metric changes, non-colour `SeverityBadge` symbols, `@media (prefers-reduced-motion: reduce)`, and debounced LocalStorage persistence | UI shell & Shared components | `npm run typecheck`, `npm run build`, and 21-point QA audit pass cleanly | Implemented |
| **X** | Phase 15: Realistic 3D Architecture & Campus Environment | `CampusBuilding` + `CampusTerrain` + `CampusTrees` + `CampusEnvironmentProps` + `campusLayout.ts` | Multi-storey recessed curtain-wall glazing, concrete chhajja slabs, curved mullions (`CV Raman` & `Architecture`), colonnade (`Academic`), atrium skylight dome (`BSN`), vaulted auditorium (`Silver Jubilee`), sawtooth studio roof lights (`Architecture`), asphalt lane markings/curbs/crosswalks/security gate, multi-species instanced trees/ashokas/shrubs, instanced vehicles & streetlamps | `campusLayout.ts`, `ThemeContext` | Curved wings geometrically curved; multi-draw instancing; terrain cutaway toggles cleanly in Power Infrastructure View | Implemented (Conceptual layout; live WebGL inspection pending browser) |
| **Y** | Phase 15: WattWise Campus Powerhouse & Underground Feeder Network | `CampusPowerhouse` + `CampusPowerNetwork` + `CampusMeterCabinet` + `electricalNetwork.ts` + `CampusPowerhousePanel` + `CampusMeterPanel` | Interactive SE utility compound (`x: 35, z: 25`) with 11 kV intake gantry, dual finned transformers, HT/LT switchgear & control room, 500 kVA institution-referenced conceptual DG canopy & UPS shelter, earthing grid & perimeter fence; 5 underground `CatmullRomCurve3`/`TubeGeometry` feeders (`FEEDER-ACA`..`SJB`) + inspection chambers; demand-reactive instanced pulses; 5 clickable `MTR-*-MAIN` meter cabinets; 6 visual mode presets + 8-step Power-Flow Demo | `WattWiseContext` (`buildingId`/`meterId` exact joins) & `electricalNetwork.ts` | `PHASE_15_CHECK`: 5 feeders verified (`40.3 kW` exact aggregate); offline meter stops feeder flow & switches to `#64748b`; clickable Powerhouse/Meter/Building panels | Implemented (SIMULATED POWER FLOW; live WebGL visual check pending browser) |
| **Z** | Phase A: Product Simplification & Information Architecture | `AppShell.tsx`, `CampusOverviewPage.tsx`, `DisclosureSection.tsx`, all 15 route components | Five-section navigation (`CAMPUS`, `MONITORING`, `INTELLIGENCE`, `SAVINGS & REPORTS`, `SYSTEM`) with nested disclosure children (`/mv-engine` under `Green Ledger`, `/data-quality` under `Infrastructure & Health`); Campus Overview streamlined to 5 headline KPIs + Sections A–D; plain-language terminology applied consistently (`Expected Energy Use`, `Unusual Consumption`, `Reading Availability`, `Device Connection`, `Savings Verification`, `CO2 Conversion Factor`, `Connected Area`, `Minimum Detection Duration`) while preserving technical details inside `<DisclosureSection>` across all modules | Existing `WattWiseContext` & calculation services unchanged | All 15 routes remain direct-accessible, 5 KPIs live from store, 3-bucket Action tabs, 5-tab Reports, and zero regressions in `qa_audit.ts` | Implemented |
| **B** | Phase B: Complete Visual Redesign & Enterprise SaaS Polish | `src/index.css`, `src/components/ui/*`, `src/components/common/*`, `src/components/campus3d/*`, all 15 page components | Centralised Phase B design tokens (`#17263D` primary navy, `#087F78` primary teal, `#159B77` secondary teal, `#F5F7F8` canvas, `#FFFFFF` surfaces, `#E4E9ED` borders, tabular numerals & Inter scale) made theme-ready for Phase C; redesigned `WattWise Campus Overview` with architectural block SVG thumbnails, `3D Campus Explorer` HUD & docked detail panels, `Energy Monitoring` scoped strip, `Anomaly Investigation` priority list, `Green Ledger` separated outcome tiers + expandable formula/inputs, audit-grade `Savings Passport`, `Action Workspace` task cards, and uniform polish across all remaining routes | Unchanged shared store & calculation services | `npm run typecheck`, `npm run build`, and 21/21 `qa_audit.ts` checks passed; Chrome DevTools live browser inspection blocked (`DevToolsActivePort` ENOENT) | Implemented (Live browser inspection pending Chrome DevTools) |

---

## 4. Phase A Navigation & Progressive Disclosure Mapping

| Old Navigation Group / Item | New Phase A Section / Item | Existing Route | Disclosed / Reorganised Features |
| :--- | :--- | :--- | :--- |
| `CAMPUS INTELLIGENCE` → Overview | `CAMPUS` → Overview | `/` | 5 headline KPIs + 3D Campus + Sections A–D (`Campus Energy Performance`, `Your Campus`, `Priority Attention`, `Savings Overview`); secondary alerts feed, 7-day building bar chart & shortcuts moved to `Secondary Analytics & Quick Shortcuts` `<DisclosureSection>` |
| `CAMPUS INTELLIGENCE` → 3D Campus Explorer | `CAMPUS` → 3D Campus Explorer | `/explorer` | Unchanged direct route |
| `CAMPUS INTELLIGENCE` → Energy Monitoring | `MONITORING` → Energy Monitoring | `/monitoring` | Main-meter & area selector + primary 7-day & expected-vs-actual charts upfront; sorted distribution, weekday/weekend load profile, operating-state split & shared-feeder summary moved to `Advanced Energy Analytics & Connected Area Breakdown` `<DisclosureSection>` |
| `CAMPUS INTELLIGENCE` → Timetable & Occupancy | `MONITORING` → Timetable & Occupancy | `/timetable` | Operating Schedules, Approved Overrides & Coarse Occupancy upfront; CSV/XLSX import & Override submission form revealed via header toggles & `<DisclosureSection>` |
| `DETECTION & OPERATIONS` → Anomaly Detection | `INTELLIGENCE` → Unusual Consumption | `/anomalies` | Building, Connected Area, issue summary, severity, Observed vs Expected & triage actions upfront; 7-stage `IncidentEvidenceTimeline`, Meter Health & Area Mapping confidence moved to `<DisclosureSection>` |
| `DETECTION & OPERATIONS` → AI Insights | `INTELLIGENCE` → AI Insights | `/ai-insights` | 4-question Insights Card (`What happened?`, `Why was it flagged?`, `What should be checked?`, `What is still unknown?`) upfront; experimental XGBoost & Isolation Forest panels moved to `<DisclosureSection>` |
| `DETECTION & OPERATIONS` → Action Workspace | `INTELLIGENCE` → Action Workspace | `/actions` | Streamlined to 3 primary summary buckets (`Pending`, `In Progress`, `Completed`); 9-stage `ActionAccountabilityTimeline` & persisted LocalStorage Audit Events moved to `Approval History & Audit Trail` `<DisclosureSection>` |
| `SAVINGS & REPORTING` → Green Ledger | `SAVINGS & REPORTS` → Green Ledger | `/ledger` | Remains primary savings interface separating Potential, Estimated, Measured Difference, Verified (Demo) & Inconclusive |
| `SAVINGS & REPORTING` → M&V Engine | `SAVINGS & REPORTS` → `Green Ledger` → Savings Verification *(nested)* | `/mv-engine` | Linked as nested child under Green Ledger & accessible via direct URL; terminology aligned (`Expected Energy Use`, `Savings Verification`) |
| `SAVINGS & REPORTING` → Savings Passports | `SAVINGS & REPORTS` → Savings Passports | `/ledger?tab=passports` | Printable & CSV-exportable Passports under Savings & Reports |
| `SAVINGS & REPORTING` → Reports | `SAVINGS & REPORTS` → Reports | `/reports` | Consolidated from 8 tabs into 5 selectors (`Energy Performance` [Daily/Weekly], `Building Comparison` [Building/Connected Area], `Anomaly Summary`, `Corrective Actions`, `Savings Report`) |
| `INFRASTRUCTURE` → Hardware & Gateways | `SYSTEM` → Infrastructure & Health | `/hardware` | Gateway cards (`Device Connection`) upfront; Modbus RTU / RS485 / firmware / register map inventory table moved to `<DisclosureSection>` |
| `INFRASTRUCTURE` → Data Quality | `SYSTEM` → `Infrastructure & Health` → Data Quality & Telemetry *(nested)* | `/data-quality` | Linked under Infrastructure & Health; KPI & labels updated to `Reading Availability`; `Flagged Telemetry Audit` table moved to `<DisclosureSection>` |
| `INFRASTRUCTURE` → Administration | `SYSTEM` → Administration | `/admin` | Everyday settings (`Campus Identity`, `Tariff`, `CO2 Conversion Factor`, `User Roles`) upfront; `Minimum Detection Duration` rules, Main Meter refs, Floor/Area builder & 20 Connected Area mappings moved to `Advanced System Configuration` `<DisclosureSection>` |
| `INFRASTRUCTURE` → Commercial Calculator | `SYSTEM` → Commercial Calculator | `/commercial` | Placed in `SYSTEM` section as advanced business modeling module |
| `INFRASTRUCTURE` → Demo Control Centre | `SYSTEM` → Demo Control Centre | `/demo-controls` | Framed cleanly as a secondary simulation & presentation reset utility |

---

## 5. Limitations & Sprint Scope Notes

- **Physical Hardware & Telemetry:** RS485, Modbus RTU, ESP32 gateways, and MQTT/Wi-Fi telemetry are deterministic simulations. No live campus meters are connected (`SIMULATED` status throughout).
- **Gemini AI & ML Experiments:** No API keys are placed in frontend code. Gemini integration is modeled via an optional server-side proxy endpoint interface (`/api/ai/explain`, not active without a backend); the prototype uses an evidence-bounded deterministic local explanation engine clearly labelled as simulated. Isolation Forest and XGBoost panels present demonstration-only outputs with chronological evaluation methodology documentation.
- **Persistence:** State persists in browser `LocalStorage` under `wattwise_demo_v1`, designed for drop-in replacement by FastAPI + PostgreSQL APIs.
