# WattWise — Frontend UI/UX Audit & Enhancement Plan

**Scope:** Visual polish, UX hierarchy, global shell consistency, code-splitting, accessibility, and Presentation Mode walkthrough across all 15 routes — preserving all domain calculations, LocalStorage persistence, 5 campus buildings, and `SIMULATED` data-integrity disclaimers.

---

## 1. Existing Strengths

1. **Complete 15-route functional coverage** connected to a single `WattWiseContext` store and deterministic 13,440-reading dataset.
2. **Strict data-integrity labeling** (`SIMULATED`, `DERIVED`, `ESTIMATED`, `VERIFIED`, `PROPOSED`) present across badges and disclaimers.
3. **Working domain engines** (6-category anomaly detector, M&V counterfactual engine, CSV/XLSX parser, 8-stage HITL action workflow, printable Savings Passport).
4. **Zero TypeScript or Vite build errors** (`tsc --noEmit` & `vite build` exit `0`).

---

## 2. Visual Inconsistencies & UX Gaps Identified

| Area | Current Gap / Inconsistency | Target Enhancement |
| :--- | :--- | :--- |
| **Page Background & Surface Hierarchy** | `main` uses plain `bg-white` (`AppShell.tsx:285`) while cards mix `bg-white` and `bg-slate-50/70`, flattening visual depth. | Use very light grey page canvas (`bg-slate-50`) with crisp `bg-white` content cards, subtle `border-slate-200`, and uniform `shadow-xs` tokens. |
| **Global Filters & Breadcrumbs** | Building filter (`selectedBuildingId`) and date range (`dateRangeDays`) live locally inside `CampusOverviewPage` and are disconnected from the header / other screens; no breadcrumbs exist. | Add **global building filter**, **global date-range filter**, **breadcrumbs**, and **collapsible sidebar nav groups** into `AppShell` + `WattWiseContext`, synced across Overview, Monitoring, Anomalies, Ledger, and Explorer. |
| **KPI Hierarchy on Campus Overview** | Currently displays 9 KPI cards in two rows (5 + 4), diluting primary executive focus. | Establish clear **2-tier KPI hierarchy**: 4 primary hero KPIs (Total Energy, Current/Peak Demand, Est. Cost & CO2, Open Anomalies & Opportunities) + compact operational strip (Action Completion, Verified-Demo Savings, Gateway Health, Data Completeness) + Quick Actions bar. |
| **Campus Explorer Depth** | Clicking a building shows hierarchy cards, but lacks an inline **building energy trend chart**, direct quick-jump links to Monitoring/Anomalies, and refined schematic node states. | Add per-building ECharts 7-day/24h trend chart, demand/consumption/meter-health/anomaly summary strip, and polished interactive SVG campus topology. |
| **Energy Monitoring Charts** | Timeline shows observed vs baseline, but lacks **highlighted anomaly periods** (`markArea`) and **timetable context bands** (scheduled operating hours). | Add ECharts `markArea` bands for operating timetable windows (`08:30–18:30 IST`) and detected anomaly windows, enriched hover tooltips with kW/kWh & deviation, and synchronized global building/date filters. |
| **Anomaly Detection Layout** | Inbox cards and detail panel lack an explicit **Review Status filter** dropdown and inline **Quick Approve / Create Action** ergonomics. | Add Review Status filter alongside Search, Severity, Building, Category, and Date; refine two-panel investigation layout with clear metric strip, timetable/occupancy/meter/mapping context cards, and human approval controls. |
| **Green Ledger & Savings Passport** | Ledger jumps straight to table without a **lifecycle visual** explaining progression (`Potential → Estimated → Measured Difference → Verified / Inconclusive`). Savings Passport modal uses basic slate boxes. | Add clean 5-stage Green Ledger lifecycle diagram and redesign `SavingsPassportModal` into an audit-grade printable certificate/report layout with structured evidence, counterfactual equation breakdown, boundary, reviewer, action, and transition log. |
| **Bundle Performance** | All 15 routes, `echarts`, and `xlsx` load eagerly in a single `1,997 kB` JS bundle. | Use `React.lazy()` + `Suspense` route code-splitting and dynamic `import('xlsx')` inside `contextService` + `vite.config.ts` manual chunking (`echarts`, `react-vendor`). |
| **Keyboard Accessibility & Focus States** | Inputs and buttons lack unified `:focus-visible` ring styling and modal Escape-key closing. | Add accessible focus-visible rings in `index.css`, standardized UI primitives (`ui.ts` / shared classes), Escape-key closing for modals/drawers, and `aria-current`/`aria-expanded` attributes. |
| **Presentation Mode** | No guided 10-step hackathon walkthrough exists for live stage demos. | Add a replayable **Presentation Mode** (`PresentationOverlay.tsx`) guiding presenters across all 10 steps (Campus Overview → Academic Block → Classroom 101 anomaly → Timetable context → AI Explanation → Human Approval → Corrective Action → Savings Verification → Green Ledger → Savings Passport). |

---

## 3. Screens Targeted for Redesign / Standardization

- **Global Shell & Tokens:** `index.css`, `AppShell.tsx`, `PageHeader.tsx`, `KpiCard.tsx`, `StatusBadge.tsx`, `App.tsx` (lazy routes).
- **Tier-1 Redesigns:** `CampusOverviewPage.tsx`, `CampusExplorerPage.tsx`, `EnergyMonitoringPage.tsx`, `AnomalyDetectionPage.tsx`, `GreenLedgerPage.tsx`, `SavingsPassportModal.tsx`.
- **Standardization & Polish:** `ActionWorkspacePage.tsx`, `AiInsightsPage.tsx`, `TimetableOccupancyPage.tsx`, `HardwareGatewayPage.tsx`, `DataQualityPage.tsx`, `ReportsAnalyticsPage.tsx`, `CommercialCalculatorPage.tsx`, `AdminConfigPage.tsx`, `DemoControlCentrePage.tsx`.

---

## 4. Risks to Existing Functionality & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Breaking deterministic calculations or numerical acceptance checks (`1.8 kW / 0.3 kW / 4h -> 6 kWh; 7.2 - 1.2 = 6 kWh, ₹48, 4.05 kg CO2`) | Do NOT alter `seedGenerator.ts`, `baselineService.ts`, `anomalyService.ts`, `financialService.ts`, `carbonService.ts`, or `verificationService.ts`. Re-run `qa_audit.ts` after phases. |
| Making `parseTimetableFile` dynamic `import('xlsx')` could change SSR/browser behavior | Keep exact same `parseTimetableFile(file: File)` async signature and verify with `qa_audit.ts` CSV & XLSX tests. |
| Adding global building/date filters in `WattWiseContext` might break pages with local filters | Initialize pages from global context filter while allowing local overrides or keeping both synchronized cleanly. |

---

## 5. Incremental Execution Log

- **Phase A:** Design tokens, accessible focus rings, collapsible sidebar groups, breadcrumbs, global building & date-range filters, lazy routes, `xlsx` dynamic import — **Completed** (`index.css`, `AppShell.tsx`, `PageHeader.tsx`, `KpiCard.tsx`, `EmptyState.tsx`, `App.tsx`, `vite.config.ts`, `contextService.ts`)
- **Phase B:** Campus Overview & Campus Explorer redesign — **Completed** (2-tier KPI hierarchy, quick workflows bar, per-building trend chart in Explorer)
- **Phase C:** Energy Monitoring (anomaly & timetable `markArea` bands) & Anomaly Detection two-panel investigation (6 filters incl. Review Status + `EmptyState`) — **Completed**
- **Phase D:** Action Workspace, Green Ledger 5-stage lifecycle visual, & audit-grade Savings Passport masthead/equation strip — **Completed**
- **Phase E:** Remaining 9 screens standardized (`PageHeader` breadcrumbs, `globalBuildingId` sync in AI Insights & Timetable) + 10-step replayable Presentation Mode (`PresentationOverlay.tsx`) — **Completed**
- **Phase F:** TypeScript check (`tsc --noEmit`: 0 errors), Vite code-split production build (`vite build`: 1.16s, entry chunk `127.32 kB` / `36.12 kB` gzip), & 20-point QA audit (`qa_audit.ts`: 20/20 passed) — **Completed**
