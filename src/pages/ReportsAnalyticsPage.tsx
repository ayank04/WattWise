import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileBarChart2,
  Printer,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { BentoCard, MetricCard, useToast } from '../components/ui';
import { DataStatusBadge, SeverityBadge } from '../components/common/StatusBadge';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { computeCampusTotals, filterReadings } from '../services/readingService';
import { calculateCostInr, formatInr } from '../services/financialService';
import { calculateCo2Kg, equivalentTreesPlanted } from '../services/carbonService';
import { downloadCsv } from '../services/exportService';

type ReportCategory = 'performance' | 'anomalies_actions' | 'verified_savings';

export const ReportsAnalyticsPage: React.FC = () => {
  const { pushToast } = useToast();
  const {
    readings,
    buildings,
    circuits,
    anomalies,
    actions,
    ledger,
    tariff,
    emissionFactor,
    globalBuildingId,
    setGlobalBuildingId,
    globalDateRangeDays,
    setGlobalDateRangeDays,
  } = useWattWise();

  const [category, setCategory] = useState<ReportCategory>('performance');

  const scopedReadings = useMemo(
    () => filterReadings(readings, { buildingId: 'ALL', dateRangeDays: globalDateRangeDays }),
    [readings, globalDateRangeDays]
  );

  const campusTotals = useMemo(
    () => computeCampusTotals(scopedReadings, buildings, circuits, globalBuildingId),
    [scopedReadings, buildings, circuits, globalBuildingId]
  );

  const scopedAnomalies = useMemo(
    () =>
      anomalies.filter(
        (a) => globalBuildingId === 'ALL' || a.buildingId === globalBuildingId
      ),
    [anomalies, globalBuildingId]
  );

  const scopedActions = useMemo(
    () =>
      actions.filter(
        (a) => globalBuildingId === 'ALL' || a.buildingId === globalBuildingId
      ),
    [actions, globalBuildingId]
  );

  const scopedLedger = useMemo(
    () =>
      ledger.filter(
        (l) => globalBuildingId === 'ALL' || l.buildingId === globalBuildingId
      ),
    [ledger, globalBuildingId]
  );

  const verifiedLedger = useMemo(
    () => scopedLedger.filter((l) => l.ledgerStatus === 'Verified'),
    [scopedLedger]
  );

  const verifiedKwh = Number(
    verifiedLedger.reduce((s, l) => s + l.verifiedDemoKwh, 0).toFixed(1)
  );
  const verifiedCostInr = Number(
    verifiedLedger.reduce((s, l) => s + l.financialImpactInr, 0).toFixed(2)
  );
  const verifiedCo2Kg = Number(
    verifiedLedger.reduce((s, l) => s + l.co2ImpactKg, 0).toFixed(2)
  );
  const potentialKwh = Number(
    scopedLedger
      .filter((l) => l.ledgerStatus === 'Potential')
      .reduce((s, l) => s + l.potentialKwh, 0)
      .toFixed(1)
  );

  const dailyRows = useMemo(() => {
    const map = new Map<string, { obs: number; exp: number }>();
    for (const r of scopedReadings) {
      if (!r.circuitId) continue;
      if (globalBuildingId !== 'ALL' && r.buildingId !== globalBuildingId) continue;
      const d = r.timestamp.slice(0, 10);
      const cur = map.get(d) ?? { obs: 0, exp: 0 };
      cur.exp += r.expectedBaselineKw * 0.25;
      if (r.energyKwh !== null) cur.obs += r.energyKwh;
      map.set(d, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, v]) => ({
        date,
        observedKwh: Number(v.obs.toFixed(1)),
        expectedKwh: Number(v.exp.toFixed(1)),
        costInr: calculateCostInr(v.obs, tariff),
        co2Kg: calculateCo2Kg(v.obs, emissionFactor),
      }));
  }, [scopedReadings, globalBuildingId, tariff, emissionFactor]);

  const handleExportCurrent = () => {
    if (category === 'performance') {
      downloadCsv(
        `wattwise_energy_performance_${globalDateRangeDays}d.csv`,
        ['Date (IST)', 'Observed (kWh)', 'Expected Energy Use (kWh)', 'Est Cost (INR)', 'Est CO2 (kg)', 'Status'],
        dailyRows.map((d) => [d.date, d.observedKwh, d.expectedKwh, d.costInr, d.co2Kg, 'SIMULATED'])
      );
    } else if (category === 'anomalies_actions') {
      downloadCsv(
        'wattwise_anomaly_action_report.csv',
        ['Anomaly ID', 'Building', 'Circuit', 'Category', 'Severity', 'Excess (kWh)', 'Review Status'],
        scopedAnomalies.map((a) => [
          a.id,
          a.buildingName,
          a.circuitName,
          a.category,
          a.severity,
          a.estimatedExcessKwh,
          a.reviewStatus,
        ])
      );
    } else {
      downloadCsv(
        'wattwise_verified_savings_report.csv',
        ['Ledger ID', 'Building', 'Circuit', 'Lifecycle Tier', 'Verified Demo (kWh)', 'Potential (kWh)', 'Cost (INR)', 'CO2 (kg)', 'Passport ID'],
        scopedLedger.map((l) => [
          l.id,
          l.buildingName,
          l.circuitName,
          l.ledgerStatus,
          l.verifiedDemoKwh,
          l.potentialKwh,
          l.financialImpactInr,
          l.co2ImpactKg,
          l.passportId ?? '',
        ])
      );
    }
  };

  const handleExportAdvancedDataset = (kind: 'buildings' | 'circuits' | 'actions') => {
    if (kind === 'buildings') {
      downloadCsv(
        'wattwise_building_comparison.csv',
        ['Building', 'Observed (kWh)', 'Expected Energy Use (kWh)', 'Current (kW)', 'Peak (kW)', 'Status'],
        campusTotals.byBuilding.map((b) => [
          b.buildingName,
          b.totalKwh,
          b.expectedKwh,
          b.currentKw,
          b.peakKw,
          'SIMULATED',
        ])
      );
    } else if (kind === 'circuits') {
      downloadCsv(
        'wattwise_connected_area_comparison.csv',
        ['Connected Area', 'Building', 'Total (kWh)', 'Avg (kW)', 'Shared Feeder'],
        campusTotals.topCircuits.map((c) => [c.circuitName, c.buildingName, c.totalKwh, c.avgKw, c.isShared])
      );
    } else {
      downloadCsv(
        'wattwise_corrective_actions_report.csv',
        ['Action ID', 'Building', 'Circuit', 'Stage', 'Status', 'Owner', 'Approved By'],
        scopedActions.map((a) => [
          a.id,
          a.buildingName,
          a.circuitName,
          a.stage,
          a.status,
          a.owner,
          a.approvedBy ?? 'Pending',
        ])
      );
    }
  };

  const categories: Array<{ id: ReportCategory; label: string }> = [
    { id: 'performance', label: '1. Energy Performance' },
    { id: 'anomalies_actions', label: '2. Anomaly & Corrective Actions' },
    { id: 'verified_savings', label: '3. Verified Savings Report' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        breadcrumb={['WattWise Demo Campus', 'Savings & Reports', 'Reports']}
        description="Structured energy performance, operational incident & action tracking, and verified savings reports."
        status="SIMULATED"
        statusSuffix={`${globalDateRangeDays}d Window`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={globalBuildingId}
              onChange={(e) => setGlobalBuildingId(e.target.value)}
              aria-label="Report building filter"
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)]"
            >
              <option value="ALL">Entire Campus (5 Blocks)</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={String(globalDateRangeDays)}
              onChange={(e) =>
                setGlobalDateRangeDays(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              aria-label="Report date range filter"
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)]"
            >
              <option value="1">Last 24 Hours</option>
              <option value="3">Last 3 Days</option>
              <option value="7">Full 7 Days</option>
            </select>
            <button
              onClick={() => {
                handleExportCurrent();
                pushToast('Exported selected report data to CSV.', 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] hover:bg-[var(--ww-surface-elevated)]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#101C2C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#17283C] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        }
      />

      {/* Three Core Report Categories */}
      <div className="no-print flex flex-wrap gap-2 border-b border-[var(--ww-border)] pb-3">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              category === c.id
                ? 'bg-[#0D9488] text-white shadow-2xs'
                : 'border border-[var(--ww-border)] bg-[var(--ww-surface)] text-[var(--ww-text-secondary)] hover:bg-[var(--ww-surface-elevated)] hover:text-[var(--ww-text-primary)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Category 1: Energy Performance */}
      {category === 'performance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              label={`Total Observed Energy (${globalDateRangeDays}d)`}
              numericValue={campusTotals.totalKwh}
              decimals={1}
              suffix=" kWh"
              subtext={`Expected Energy Use: ${campusTotals.expectedTotalKwh.toLocaleString()} kWh`}
              status="SIMULATED"
              accent="teal"
              icon={<Zap className="h-4 w-4" />}
            />
            <MetricCard
              label="Indicative Electricity Cost"
              value={formatInr(calculateCostInr(campusTotals.totalKwh, tariff))}
              subtext={`Tariff: ₹${tariff.marginalRateInrPerKwh}/kWh`}
              status="ESTIMATED"
            />
            <MetricCard
              label="Estimated CO2 Emissions"
              numericValue={calculateCo2Kg(campusTotals.totalKwh, emissionFactor)}
              decimals={1}
              suffix=" kg"
              subtext={`Factor: ${emissionFactor.kgCo2PerKwh} kg CO2/kWh`}
              status="ESTIMATED"
            />
          </div>

          <BentoCard padding="md" className="overflow-x-auto">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileBarChart2 className="h-4 w-4 text-[#087F78]" />
                <h2 className="ww-card-heading">Daily Consumption Summary</h2>
              </div>
              <DataStatusBadge status="SIMULATED" />
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Date (IST)</th>
                  <th className="px-3 py-2 text-right">Observed (kWh)</th>
                  <th className="px-3 py-2 text-right">Expected Energy Use (kWh)</th>
                  <th className="px-3 py-2 text-right">Est. Cost (INR)</th>
                  <th className="px-3 py-2 text-right">Est. CO2 (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9ED] dark:divide-slate-800">
                {dailyRows.map((d) => (
                  <tr key={d.date}>
                    <td className="px-3 py-2 font-mono">{d.date}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">{d.observedKwh}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-500">{d.expectedKwh}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatInr(d.costInr)}</td>
                    <td className="px-3 py-2 text-right font-mono">{d.co2Kg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </BentoCard>

          <DisclosureSection
            title="Detailed Building &amp; Connected Area Technical Tables"
            subtitle="Per-building energy breakdown, peak demand, circuit comparisons, and dedicated CSV exports"
            badge="5 Blocks · 20 Areas"
            toggleLabel={{ closed: 'Show Breakdown Tables', open: 'Hide Breakdown' }}
            defaultOpen={false}
          >
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleExportAdvancedDataset('buildings')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export Building Comparison CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportAdvancedDataset('circuits')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export Connected Areas CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                      <th className="px-3 py-2">Building</th>
                      <th className="px-3 py-2 text-right">Observed (kWh)</th>
                      <th className="px-3 py-2 text-right">Expected (kWh)</th>
                      <th className="px-3 py-2 text-right">Current (kW)</th>
                      <th className="px-3 py-2 text-right">Peak (kW)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E9ED]">
                    {campusTotals.byBuilding.map((b) => (
                      <tr key={b.buildingId}>
                        <td className="px-3 py-2 font-semibold">{b.buildingName}</td>
                        <td className="px-3 py-2 text-right font-mono">{b.totalKwh}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-500">{b.expectedKwh}</td>
                        <td className="px-3 py-2 text-right font-mono">{b.currentKw}</td>
                        <td className="px-3 py-2 text-right font-mono">{b.peakKw}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </DisclosureSection>
        </div>
      )}

      {/* Category 2: Anomaly and Corrective Action Report */}
      {category === 'anomalies_actions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              label="Total Anomalies Flagged"
              numericValue={scopedAnomalies.length}
              decimals={0}
              subtext="Across all 6 detection categories"
              status="DERIVED"
              accent="orange"
            />
            <MetricCard
              label="Corrective Actions Tracked"
              numericValue={scopedActions.length}
              decimals={0}
              subtext="Human-reviewed & workflow-gated"
              status="SIMULATED"
              icon={<ClipboardCheck className="h-4 w-4" />}
            />
            <MetricCard
              label="Completed / Verified Actions"
              numericValue={
                scopedActions.filter((a) =>
                  ['Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(a.status)
                ).length
              }
              decimals={0}
              subtext="Recorded completion & verification"
              accent="teal"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
          </div>

          <BentoCard padding="md" className="overflow-x-auto">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="ww-card-heading">Flagged Unusual Consumption Summary</h2>
              <DataStatusBadge status="DERIVED" />
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Building / Circuit</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Severity</th>
                  <th className="px-3 py-2 text-right">Excess (kWh)</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9ED] dark:divide-slate-800">
                {scopedAnomalies.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-medium">
                      {a.buildingName} · {a.circuitName}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{a.category}</td>
                    <td className="px-3 py-2">
                      <SeverityBadge severity={a.severity} />
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{a.estimatedExcessKwh}</td>
                    <td className="px-3 py-2">{a.reviewStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </BentoCard>

          <DisclosureSection
            title="Full Corrective Action Completion &amp; Approval Log"
            subtitle="Detailed owner, workflow stage, human approver, and CSV export"
            badge={`${scopedActions.length} Actions`}
            toggleLabel={{ closed: 'Show Action Table', open: 'Hide Action Table' }}
            defaultOpen={false}
          >
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleExportAdvancedDataset('actions')}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Export Corrective Actions CSV
              </button>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                      <th className="px-3 py-2">Action ID</th>
                      <th className="px-3 py-2">Building / Circuit</th>
                      <th className="px-3 py-2">Stage / Status</th>
                      <th className="px-3 py-2">Owner</th>
                      <th className="px-3 py-2">Approved By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E9ED]">
                    {scopedActions.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3 py-2 font-mono">{a.id}</td>
                        <td className="px-3 py-2">{a.buildingName} · {a.circuitName}</td>
                        <td className="px-3 py-2 font-semibold">{a.stage} ({a.status})</td>
                        <td className="px-3 py-2">{a.owner}</td>
                        <td className="px-3 py-2">{a.approvedBy || 'Pending'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </DisclosureSection>
        </div>
      )}

      {/* Category 3: Verified Savings Report */}
      {category === 'verified_savings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              label="Verified Energy Savings (Demo)"
              numericValue={verifiedKwh}
              decimals={1}
              suffix=" kWh"
              subtext={`Potential opportunities kept separate: ${potentialKwh} kWh`}
              status="VERIFIED"
              accent="emerald"
              icon={<Sparkles className="h-4 w-4" />}
            />
            <MetricCard
              label="Verified Financial Value (Demo)"
              value={formatInr(verifiedCostInr)}
              subtext={`Tariff ${tariff.version} (₹${tariff.marginalRateInrPerKwh}/kWh)`}
              status="ESTIMATED"
              accent="teal"
            />
            <MetricCard
              label="Estimated Verified CO2 Reduction"
              numericValue={verifiedCo2Kg}
              decimals={2}
              suffix=" kg CO2"
              subtext={`~${equivalentTreesPlanted(verifiedCo2Kg)} illustrative tree-yrs`}
              status="ESTIMATED"
              accent="emerald"
            />
          </div>

          <BentoCard padding="md" className="overflow-x-auto">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="ww-card-heading">Verified Demonstration Records</h2>
              <DataStatusBadge status="VERIFIED" labelSuffix="DEMO" />
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Passport</th>
                  <th className="px-3 py-2">Building / Circuit</th>
                  <th className="px-3 py-2 text-right">Verified Diff (kWh)</th>
                  <th className="px-3 py-2 text-right">Cost Impact</th>
                  <th className="px-3 py-2 text-right">CO2 Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9ED] dark:divide-slate-800">
                {verifiedLedger.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 font-mono font-semibold text-[#087F78]">
                      {l.passportId ?? l.id}
                    </td>
                    <td className="px-3 py-2">
                      {l.buildingName} · {l.circuitName}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-[#087F78]">
                      {l.verifiedDemoKwh} kWh
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{formatInr(l.financialImpactInr)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.co2ImpactKg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </BentoCard>

          <DisclosureSection
            title="Complete Separated Ledger Export Table (All Lifecycle Tiers)"
            subtitle="Includes Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive tiers cleanly separated"
            badge={`${scopedLedger.length} Total Entries`}
            toggleLabel={{ closed: 'Show Full Ledger Report', open: 'Hide Full Ledger' }}
            defaultOpen={false}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                    <th className="px-3 py-2">Ledger ID</th>
                    <th className="px-3 py-2">Building</th>
                    <th className="px-3 py-2">Tier</th>
                    <th className="px-3 py-2 text-right">Potential (kWh)</th>
                    <th className="px-3 py-2 text-right">Verified Demo (kWh)</th>
                    <th className="px-3 py-2 text-right">Cost (INR)</th>
                    <th className="px-3 py-2 text-right">CO2 (kg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E9ED]">
                  {scopedLedger.map((l) => (
                    <tr key={l.id}>
                      <td className="px-3 py-2 font-mono">{l.id}</td>
                      <td className="px-3 py-2">{l.buildingName}</td>
                      <td className="px-3 py-2 font-semibold">{l.ledgerStatus}</td>
                      <td className="px-3 py-2 text-right font-mono">{l.potentialKwh}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#087F78]">
                        {l.verifiedDemoKwh}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{formatInr(l.financialImpactInr)}</td>
                      <td className="px-3 py-2 text-right font-mono">{l.co2ImpactKg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DisclosureSection>
        </div>
      )}
    </div>
  );
};
