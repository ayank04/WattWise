# WattWise Phase A1 — Product Simplification & Information Architecture Audit

**Objective:** Reduce cognitive overload, navigation fragmentation, and duplicate metrics across the 15-route WattWise platform while keeping **100% of existing routes, calculations, 3D digital twin features, and domain capabilities intact** via progressive disclosure and clearer terminology.

---

## 1. Navigation Mapping: Old Navigation → New Navigation → Existing Route

| Old Sidebar Group & Item | New 5-Section Sidebar Group & Item | Preserved Route | Consolidation / Hierarchy Change |
| :--- | :--- | :--- | :--- |
| **CAMPUS INTELLIGENCE → Overview** | **CAMPUS → Overview** | `/` | Simplified to 5 headline KPIs + 3D twin + 4 focused executive sections |
| **CAMPUS INTELLIGENCE → 3D Campus Explorer** | **CAMPUS → 3D Campus Explorer** | `/explorer` | Unchanged primary route; full 3D Powerhouse & Feeder twin + logical hierarchy |
| **CAMPUS INTELLIGENCE → Energy Monitoring** | **MONITORING → Energy Monitoring** | `/monitoring` | Core consumption, demand & expected-vs-actual timeline upfront; secondary analytics tucked under expandable advanced charts |
| **CAMPUS INTELLIGENCE → Timetable & Occupancy** | **MONITORING → Timetable & Occupancy** | `/timetable` | Default screen shows schedule viewing & active overrides; CSV/XLSX import & override composer accessible via clear toggleable drawer/tabs |
| **DETECTION & OPERATIONS → Anomaly Detection** | **INTELLIGENCE → Anomaly Detection** *(label: Unusual Consumption)* | `/anomalies` | Default inbox & header prioritize Building, Area, Issue Summary, Severity, Observed vs Expected, & Review Action; technical timestamps/baselines/mapping/methodology nested in expandable Details |
| **DETECTION & OPERATIONS → AI Insights** | **INTELLIGENCE → AI Insights** | `/ai-insights` | Default focuses on plain-English 4-question Insights (What happened, Why flagged, Checks, Unknowns); Experimental XGBoost & Isolation Forest behind an expandable Advanced Technical Estimates section |
| **DETECTION & OPERATIONS → Action Workspace** | **INTELLIGENCE → Action Workspace** | `/actions` | Streamlined primary filter into 3 clear categories (`Pending`, `In Progress`, `Completed`) while retaining full sequential approval history, due dates & audit trail inside record inspection |
| **SAVINGS & REPORTING → Green Ledger** | **SAVINGS & REPORTS → Green Ledger** | `/ledger` | Default primary savings view across 5 lifecycle buckets (`Potential`, `Estimated`, `Measured Difference`, `Verified (Demo)`, `Inconclusive`); embedded quick switch / link to Savings Verification (`/mv-engine`) & Passports |
| **SAVINGS & REPORTING → M&V Engine** | Nested tab/sub-link under **SAVINGS & REPORTS → Green Ledger** *(and direct route preserved)* | `/mv-engine` | Visually unified inside Savings & Reports workflow; `/mv-engine` remains directly routable via URL, Ledger header button, and sub-item |
| **SAVINGS & REPORTING → Savings Passports** | **SAVINGS & REPORTS → Savings Passports** | `/ledger?tab=passports` | Accessible both in sidebar & from any Verified Green Ledger entry |
| **SAVINGS & REPORTING → Reports** | **SAVINGS & REPORTS → Reports** | `/reports` | Simplified 5-category selector (`Energy Performance`, `Building Comparison`, `Anomaly Summary`, `Corrective Actions`, `Savings Report`) with underlying Weekly/Circuit/Env detail preserved |
| **INFRASTRUCTURE → Hardware & Gateways** & **Data Quality** | **SYSTEM → Infrastructure & Data Health** | `/hardware` *(primary hub)* & `/data-quality` *(preserved sub-tab/route)* | Unified Overview banner + two clean tabs bridging Device Connectivity (`/hardware`) & Reading Availability (`/data-quality`) seamlessly while preserving both routes |
| **INFRASTRUCTURE → Administration** | **SYSTEM → Administration** | `/admin` | Everyday Tariff & CO2 settings upfront; Building/Circuit Mapping & Threshold Tuning tucked into Advanced Configuration expandable |
| **INFRASTRUCTURE → Demo Control Centre** | **SYSTEM → Demo Control Centre** | `/demo-controls` | Styled as a restrained presentation utility rather than competing visually with operational views |
| **INFRASTRUCTURE → Commercial Calculator** | **SYSTEM → Commercial Calculator** | `/commercial` | Positioned as optional business-case modeling module under System |

---

## 2. Per-Page Product Audit (All 15 Existing Routes)

### Route 1: `/` — Campus Overview (`CampusOverviewPage.tsx`)
1. **Primary Purpose:** Executive 10-second pulse on campus energy use, active anomalies, and potential savings across all 5 buildings.
2. **Main User:** Campus Administrator, Principal, Hackathon Judge.
3. **Most Important Information:** 5 top KPIs (Total Energy kWh, Current Demand kW, 5 Buildings Monitored, Active Issues, Potential Savings kWh), Interactive 3D Campus, 7-day trend, 5 building status cards, Top 3 urgent anomalies, Savings summary.
4. **Secondary Information:** Action completion %, Gateway/meter health counts, Data completeness %, 2 side-by-side comparison bar charts, 9-column breakdown table, 6-circuit bar list.
5. **Duplicate Metrics / Features:** Repeats Gateway health (`/hardware`), Data completeness (`/data-quality`), Action completion rate (`/actions`), and full circuit bars (`/monitoring`). Two separate rows of 4 KPI cards (`8` cards total) compete with the 3D twin.
6. **Move to Expandable / Progressive Disclosure:** Detailed 9-column table, secondary peak bar chart, Gateway & completeness telemetry cards (kept linked cleanly to Infrastructure & Monitoring).
7. **Recommended Simplified Layout:** 5 KPI Cards → Interactive 3D Campus → **Section A** Campus Energy Performance (1 clear 7-day timeline) → **Section B** Your Campus (5 concise building cards with consumption, active issues, status & mini trend) → **Section C** Priority Attention (Top 3 unresolved issues) + **Section D** Savings Overview (Opportunity, Financial, CO2).

### Route 2: `/explorer` — 3D Campus Explorer (`CampusExplorerPage.tsx`)
1. **Primary Purpose:** Interactive 3D campus digital twin + Powerhouse/Feeder network inspection and building hierarchy drill-down.
2. **Main User:** Facilities Planner, Hackathon Judge, Campus Admin.
3. **Most Important Information:** Interactive 3D Twin, 5 building selection cards, selected building consumption/demand/circuits/anomalies.
4. **Secondary Information:** SVG 2D campus schematic (redundant above/below full WebGL 3D Viewer + Fallback2D), 24h bar trend, meter/channel mapping tables.
5. **Duplicate Metrics / Features:** Logical SVG schematic duplicates `Campus3DViewer` + `CampusFallback2D`; building KPIs overlap Overview.
6. **Move to Expandable Details:** Full Floor → Area → Circuit → Channel mapping hierarchy tree into a clean expandable/section below selected block details.
7. **Recommended Simplified Layout:** Prominent 3D Digital Twin & Powerhouse Viewer → 5 interactive Block selector cards → Selected Block summary + Expandable Hierarchy & Telemetry.

### Route 3: `/monitoring` — Energy Monitoring (`EnergyMonitoringPage.tsx`)
1. **Primary Purpose:** Inspect electricity demand (`kW`) and interval energy (`kWh`) per building or circuit against expected energy use.
2. **Main User:** Facilities Engineer / Energy Analyst.
3. **Most Important Information:** Total consumption, Current demand, Expected vs Actual timeline, Building & Connected Area (circuit) selector.
4. **Secondary Information:** Operating-state bar breakdown, Shared vs Dedicated feeder breakdown, Weekday vs Weekend average load profile, CT ratios & engineering notes.
5. **Duplicate Metrics / Features:** Building comparison chart duplicates Overview; raw meter health duplicates Infrastructure.
6. **Move to Progressive Disclosure:** Place Operating-State, Weekday/Weekend, Building Ranking & Advanced Series/Unit toggles inside a toggleable **"Advanced Analytics & Comparison Charts"** section below the main timeline.
7. **Recommended Simplified Layout:** Building/Area selector → 4 clear metrics (`Observed Demand`, `Expected Energy Use`, `Difference`, `Scoped Energy kWh`) → Primary Observed vs Expected Chart → Toggleable Advanced Analytics.

### Route 4: `/timetable` — Timetable & Occupancy Management (`TimetableOccupancyPage.tsx`)
1. **Primary Purpose:** Review scheduled operating hours, approved after-hours overrides, and room/wing occupancy state.
2. **Main User:** Campus Scheduler, Energy Reviewer, Admin.
3. **Most Important Information:** Scheduled operating slots by building/date/day, Approved Overrides list, Coarse Occupancy (`PRESENT`, `ABSENT`, `COARSE OCCUPANCY BAND`, `UNKNOWN`).
4. **Secondary Information:** CSV/XLSX bulk upload dropzone, validation error preview, Sample CSV exporter, Override creation form.
5. **Duplicate Metrics / Features:** Occupancy state also summarized inside Anomaly investigation cards.
6. **Move to Expandable / Action Drawers:** Make Schedule & Occupancy viewing the immediate default view; open CSV/XLSX Import & Validation and New Override Form through clean action buttons (`Import Schedule`, `Request Override`) at top right!
7. **Recommended Simplified Layout:** Filterable Operating Schedules & Active Overrides default view + Coarse Occupancy Summary + Actionable Import / Override panels.

### Route 5: `/anomalies` — Unusual Consumption / Anomaly Detection (`AnomalyDetectionPage.tsx`)
1. **Primary Purpose:** Surface unusual consumption issues so human operators can review what went wrong and decide an action.
2. **Main User:** Energy Reviewer, Facilities Supervisor.
3. **Most Important Information:** Building, Affected Area (Connected Area), Issue description, Severity, Observed vs Expected kW, Review actions.
4. **Secondary Information:** Full timestamps, evidence interval IDs, 7-stage incident history matrix, confidence scores, meter/channel IDs, occupancy band, mapping status, data-quality flags, detection rule parameters.
5. **Duplicate Metrics / Features:** AI Explanation block partially overlaps AI Insights page; 7-stage matrix overlaps Action Workspace.
6. **Move to Progressive Disclosure:** Default centre/right summary highlights clean plain-language summary, Observed vs Expected, Severity, and Review Decision; wrap Full Telemetry Evidence, Meter Mapping, Occupancy/Data-Quality Flags & Detection Methodology inside an expandable **"Technical Evidence & Detection Details"** panel (also keeping quick-view openable!).
7. **Recommended Simplified Layout:** Left Inbox → Decision Summary & Timeline Chart + Human Decision Controls + Expandable Technical Evidence.

### Route 6: `/ai-insights` — AI Insights & Forecasting (`AiInsightsPage.tsx`)
1. **Primary Purpose:** Plain-language evidence-bounded explanations and suggested operator checks for flagged issues.
2. **Main User:** Facilities Manager, Reviewer, Technical Evaluator.
3. **Most Important Information:** Four structured questions (*What happened?*, *Why was it flagged?*, *What should be checked?*, *What is still unknown?*) plus strict evidence citations.
4. **Secondary Information:** Experimental 7-day XGBoost load/cost forecast chart, Isolation Forest risk scoring list, chronological evaluation methodology notes.
5. **Duplicate Metrics / Features:** Summary anomaly explanation mirrors right sidebar of `/anomalies`; overall energy KPI overlaps Overview.
6. **Move to Progressive Disclosure:** Place Experimental **XGBoost Load Forecast** & **Isolation Forest Scoring** inside an explicitly separated collapsible **"Advanced Technical Experiments (Demo Estimates Only)"** panel below the 4-question Insights Card.
7. **Recommended Simplified Layout:** Incident selector → 4-Question Evidence-Bounded Insights Card → Suggested Checks → Expandable Experimental ML Forecasts & Scoring.

### Route 7: `/actions` — Action Workspace (`ActionWorkspacePage.tsx`)
1. **Primary Purpose:** Coordinate human review, approval, assignment, and field completion of corrective steps without automated breaker switching.
2. **Main User:** Operations Approver, Maintenance Supervisor.
3. **Most Important Information:** Action queue filtered cleanly into `Pending`, `In Progress`, `Completed` (plus `All`), associated issue, owner, due date, completion notes, and transition buttons.
4. **Secondary Information:** Granular 7 sub-bucket pills, 9-stage milestone breakdown, full `auditEvents` table, recommended check arrays.
5. **Duplicate Metrics / Features:** Top 6 operational KPIs repeat alert counts from Overview and verification counts from Ledger.
6. **Move to Progressive Disclosure:** Simplify primary workspace tabs to **`All` · `Pending` · `In Progress` · `Completed`** (with sub-status pills shown inside), compact 3-metric bar, and place the full 9-stage Chronological Timeline & Recorded Audit Events inside an expandable **"Approval History & Audit Trail"** section on the selected action.
7. **Recommended Simplified Layout:** Queue Filter (`Pending`, `In Progress`, `Completed`) + Search/Building Filter → Clean Action Card List → Detail & Approval Controls + Expandable Audit Timeline.

### Route 8: `/ledger` — Green Ledger (`GreenLedgerPage.tsx`)
1. **Primary Purpose:** Transparently account for potential, estimated, measured difference, verified demonstration savings, and inconclusive outcomes.
2. **Main User:** Campus Admin, Finance/Sustainability Lead, Hackathon Judge.
3. **Most Important Information:** Lifecycle progression (`Potential → Estimated → Measured Difference → Verified / Inconclusive`), separated energy (`kWh`), cost (`₹`), and carbon (`kg CO2`) per tier, and printable Savings Passports.
4. **Secondary Information:** Inline verification counterfactual inputs, multi-building carbon bar chart, redundant audit table rows.
5. **Duplicate Metrics / Features:** Separate Savings Verification (`/mv-engine`) page disconnects the user from Green Ledger; Passports tab splits ledger records.
6. **Move to Progressive Disclosure:** Unify Green Ledger with direct **"Savings Verification"** and **"Savings Passports"** navigation tabs right inside the Savings & Reports hub (while keeping `/mv-engine` directly routable!), simplifying the default ledger to the 5 tier cards + record breakdown + expandable formula/verification details.
7. **Recommended Simplified Layout:** Unified Savings Hub Header/Tabs (`Green Ledger` | `Savings Verification` | `Savings Passports`) → Lifecycle Bar → 5 Separated Tier Summary Cards → Compact Ledger List with Expandable Verification Details.

### Route 9: `/mv-engine` — Savings Verification / M&V Engine (`MvEnginePage.tsx`)
1. **Primary Purpose:** Reproducible counterfactual calculation proving savings difference from baseline adjustments and post-action energy.
2. **Main User:** Sustainability Auditor, Action Approver.
3. **Most Important Information:** Adjusted Baseline − Post-Action Energy = Savings (`7.2 − 1.2 = 6.0 kWh`, `₹48`, `4.05 kg CO2`), completeness gate (`>=85%`), link to Savings Passport.
4. **Secondary Information:** Raw timestamppickers, adjustment split fields, missing-data interpolation selector, calculation formula steps.
5. **Duplicate Metrics / Features:** Formula valuation duplicates Ledger Financial Inspector.
6. **Move to Progressive Disclosure / Consolidation:** Embed navigation seamlessly with Green Ledger (`Savings & Reports` hub tab linking `/ledger`, `/mv-engine`, `/ledger?tab=passports`), keep `7.2 → 1.2 kWh` counterfactual summary clear, and expose adjustment parameters cleanly via organized inputs.
7. **Recommended Simplified Layout:** Shared `Savings & Reports` switcher → Formula Summary Card → Adjustment Parameters & Verified Passports History.

### Route 10: `/ledger?tab=passports` — Savings Passports (`SavingsPassportModal.tsx` & Ledger Tab)
1. **Primary Purpose:** Printable audit certificate documenting evidence, approvals, adjustments, tariff/carbon versions, and outcome.
2. **Main User:** Judge, Sustainability Auditor, Campus Director.
3. **Most Important Information:** Passport ID (`PASS-WW-001`), difference (`6.0 kWh`), cost (`₹48`), CO2 (`4.05 kg`), print & CSV export buttons.
4. **Secondary Information:** 15+ micro-timestamps, interval ID lists, reviewer role logs.
5. **Duplicate Metrics / Features:** Overlaps Verified Action history on `/actions` and Verification cards on `/mv-engine`.
6. **Move to Progressive Disclosure:** Clear certificate top summary + clean 2-column sections, making raw status transition rows tidy and printable.
7. **Recommended Simplified Layout:** Preserved certificate layout with print/CSV controls and clear `SIMULATED` banner.

### Route 11: `/reports` — Reports & Analytics (`ReportsAnalyticsPage.tsx`)
1. **Primary Purpose:** Exportable tabular summaries of performance, anomalies, actions, and savings.
2. **Main User:** Campus Admin, Operations Lead.
3. **Most Important Information:** 5 clear report presets (`Energy Performance`, `Building Comparison`, `Anomaly Summary`, `Corrective Actions`, `Savings Report`) with one-click CSV Export and Print.
4. **Secondary Information:** Split `Daily` vs `Weekly` tabs, split `Circuits` vs `Buildings`, separate `Environment` tab duplicating CO2 figures from Ledger.
5. **Duplicate Metrics / Features:** Environmental KPI cards repeat Green Ledger; Circuit table repeats Monitoring.
6. **Move to Progressive Disclosure:** Consolidate the 8 tabs into the 5 user-friendly selector buttons (`Energy Performance` toggling Daily/Weekly inside, `Building Comparison` with optional Circuit breakdown, `Anomaly Summary`, `Corrective Actions`, and `Savings Report` including CO2 impact!).
7. **Recommended Simplified Layout:** Clean 5-Option Report Selector → Summary Totals → Exportable Table with `CSV` & `Print` buttons.

### Routes 12 & 13: `/hardware` & `/data-quality` — Infrastructure & Data Health (`HardwareGatewayPage.tsx`, `DataQualityPage.tsx`)
1. **Primary Purpose:** Monitor simulated ESP32 edge device connection health, meter statuses, and telemetry reading availability (`Missing != 0`).
2. **Main User:** IoT / Telemetry Engineer, System Admin.
3. **Most Important Information:** Device Connection (`Online/Offline/Warning`), Meter Health (`Online/Delayed/Offline`), Reading Availability (`%`), Communication Problems (`Missing` / `Stale` / `Invalid`).
4. **Secondary Information:** RS485 baud/ports, firmware & register-map versions, ring buffer %, packet loss chart, 20-circuit bar chart, raw immutable interval audit log.
5. **Duplicate Metrics / Features:** Gateway connectivity & Completeness % appear on Campus Overview, Powerhouse Panel, Hardware, and Data Quality.
6. **Move to Progressive Disclosure / Consolidation:** Present **Infrastructure & Data Health** as one unified destination in the sidebar (`SYSTEM → Infrastructure & Data Health`), featuring a unified 4-card top Health Summary + quick tab switch between **`Device Connectivity` (`/hardware`)** and **`Reading Availability & Audit` (`/data-quality`)**, moving deep RS485/firmware/flagged-reading tables into expandable technical views.
7. **Recommended Simplified Layout:** Unified Health Summary Bar → Device Connection Cards & Meter Statuses (`Hardware`) or Reading Availability & Integrity Audit (`Data Quality`).

### Route 14: `/admin` — Administration & Configuration (`AdminConfigPage.tsx`)
1. **Primary Purpose:** Configure everyday campus rates (Electricity Tariff, CO2 Conversion Factor, User Roles) and advanced technical topology/thresholds.
2. **Main User:** Campus Administrator.
3. **Most Important Information:** Campus Name/Timezone, Illustrative Tariff (`₹8/kWh`), CO2 Conversion Factor (`0.675 kg CO2/kWh`), Demo Role Permissions.
4. **Secondary Information:** Raw Building/Floor/Area adders, Connected Area (Circuit) editing modal, Minimum Detection Duration (`Persistence Threshold`) & spike/baseload mathematical multipliers.
5. **Duplicate Metrics / Features:** Role Switcher duplicates top command bar role dropdown.
6. **Move to Progressive Disclosure:** Group into **Everyday Settings** (`Campus Identity`, `Tariff`, `CO2 Conversion Factor`, `Roles`) shown cleanly upfront, and **Advanced System Configuration** (`Connected Areas / Circuit Mapping`, `Detection Rule Thresholds`, `Floor/Area Hierarchy Builder`) tucked inside a collapsible section!
7. **Recommended Simplified Layout:** Everyday Settings Grid → Expandable Advanced System Configuration.

### Route 15: `/demo-controls` & `/commercial` — Demo Control Centre & Commercial Calculator
1. **Primary Purpose:**
   - `/demo-controls`: Inject deterministic scenarios (after-hours draw, spike, approved lab override, meter offline, missing occupancy, baseload drift), fast-forward simulated clock, and reset demo state.
   - `/commercial`: Model campus SaaS + capped performance-fee commercial ROI (`2% / 5% / 8%` sensitivity).
2. **Main User:** Hackathon Presenter (`/demo-controls`), Commercial Evaluator (`/commercial`).
3. **Recommended Simplified Layout:** Both placed cleanly under **SYSTEM** navigation, retaining full interactive functionality with subtle, secondary operational framing.
