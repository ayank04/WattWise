import React, { useMemo, useState } from 'react';
import { Download, FileBarChart2, Printer } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { computeCampusTotals } from '../services/readingService';
import { calculateCostInr, formatInr } from '../services/financialService';
import { calculateCo2Kg, equivalentTreesPlanted } from '../services/carbonService';
import { downloadCsv } from '../services/exportService';

type ReportTab = 'performance' | 'comparison' | 'anomalies' | 'actions' | 'savings';

export const ReportsAnalyticsPage: React.FC = () => {
  const {
    readings,
    buildings,
    circuits,
    anomalies,
    actions,
    ledger,
    tariff,
    emissionFactor,
  } = useWattWise();

  const [tab, setTab] = useState<ReportTab>('performance');
  const [perfGranularity, setPerfGranularity] = useState<'daily' | 'weekly'>('daily');
  const [cmpScope, setCmpScope] = useState<'buildings' | 'circuits'>('buildings');

  const campusTotals = useMemo(
    () => computeCampusTotals(readings, buildings, circuits, 'ALL'),
    [readings, buildings, circuits]
  );

  const dailyRows = useMemo(() => {
    const map = new Map<string, { obs: number; exp: number }>();
    for (const r of readings) {
      if (!r.circuitId) continue;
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
  }, [readings, tariff, emissionFactor]);

  const handleExportCurrentTab = () => {
    if (tab === 'performance') {
      downloadCsv(
        `wattwise_${perfGranularity}_energy_report.csv`,
        ['Date', 'Observed (kWh)', 'Expected Energy Use (kWh)', 'Est Cost (INR)', 'Est CO2 (kg)', 'Status'],
        dailyRows.map((d) => [d.date, d.observedKwh, d.expectedKwh, d.costInr, d.co2Kg, 'SIMULATED'])
      );
    } else if (tab === 'comparison' && cmpScope === 'buildings') {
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
    } else if (tab === 'comparison' && cmpScope === 'circuits') {
      downloadCsv(
        'wattwise_connected_area_comparison.csv',
        ['Connected Area (Circuit)', 'Building', 'Total (kWh)', 'Avg (kW)', 'Shared Feeder', 'Status'],
        campusTotals.topCircuits.map((c) => [
          c.circuitName,
          c.buildingName,
          c.totalKwh,
          c.avgKw,
          c.isShared,
          'SIMULATED',
        ])
      );
    } else if (tab === 'anomalies') {
      downloadCsv(
        'wattwise_anomaly_report.csv',
        ['ID', 'Building', 'Circuit', 'Category', 'Severity', 'Excess (kWh)', 'Review Status'],
        anomalies.map((a) => [
          a.id,
          a.buildingName,
          a.circuitName,
          a.category,
          a.severity,
          a.estimatedExcessKwh,
          a.reviewStatus,
        ])
      );
    } else if (tab === 'actions') {
      downloadCsv(
        'wattwise_action_completion_report.csv',
        ['Action ID', 'Building', 'Circuit', 'Status', 'Owner', 'Approved By', 'Completed At'],
        actions.map((a) => [
          a.id,
          a.buildingName,
          a.circuitName,
          a.status,
          a.owner,
          a.approvedBy ?? '',
          a.completedAt ?? '',
        ])
      );
    } else {
      downloadCsv(
        `wattwise_${tab}_report.csv`,
        ['Ledger ID', 'Building', 'Tier', 'Potential kWh', 'Verified Demo kWh', 'Cost INR', 'CO2 kg'],
        ledger.map((l) => [
          l.id,
          l.buildingName,
          l.ledgerStatus,
          l.potentialKwh,
          l.verifiedDemoKwh,
          l.financialImpactInr,
          l.co2ImpactKg,
        ])
      );
    }
  };

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'performance', label: 'Energy Performance' },
    { id: 'comparison', label: 'Building Comparison' },
    { id: 'anomalies', label: 'Anomaly Summary' },
    { id: 'actions', label: 'Corrective Actions' },
    { id: 'savings', label: 'Savings Report' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports"
        breadcrumb={['WattWise Demo Campus', 'Savings & Reports', 'Reports']}
        description="Operational, comparison, unusual consumption, action, and savings reports derived from the shared dataset."
        status="SIMULATED"
        statusSuffix="Exportable Reports"
        actions={
          <>
            <button
              onClick={handleExportCurrentTab}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-[#F5F7F8]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#17263D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#213554]"
            >
              <Printer className="h-3.5 w-3.5" /> Print View
            </button>
          </>
        }
      />

      {/* Report Tabs */}
      <div className="mb-6 flex flex-wrap gap-1.5 border-b border-[#E4E9ED] pb-3 no-print">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'bg-[#087F78] text-white'
                : 'border border-[#E4E9ED] bg-white text-slate-700 hover:bg-[#F5F7F8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Report Content */}
      <div className="ww-card border-[#E4E9ED] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <FileBarChart2 className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                {tabs.find((t) => t.id === tab)?.label} Report
              </h2>
            </div>
            {tab === 'performance' && (
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPerfGranularity('daily')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    perfGranularity === 'daily'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setPerfGranularity('weekly')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    perfGranularity === 'weekly'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Weekly Summary
                </button>
              </div>
            )}
            {tab === 'comparison' && (
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCmpScope('buildings')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    cmpScope === 'buildings'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  By Building
                </button>
                <button
                  type="button"
                  onClick={() => setCmpScope('circuits')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    cmpScope === 'circuits'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  By Connected Area (Circuit)
                </button>
              </div>
            )}
          </div>
          <DataStatusBadge status="SIMULATED" />
        </div>

        {tab === 'performance' && (
          <div className="space-y-4 overflow-x-auto">
            {perfGranularity === 'weekly' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">7-Day Total Energy</div>
                  <div className="mt-1 font-mono text-lg font-bold">
                    {campusTotals.totalKwh.toLocaleString()} kWh
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Illustrative Weekly Cost</div>
                  <div className="mt-1 font-mono text-lg font-bold">
                    {formatInr(calculateCostInr(campusTotals.totalKwh, tariff))}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Estimated Weekly Emissions</div>
                  <div className="mt-1 font-mono text-lg font-bold">
                    {calculateCo2Kg(campusTotals.totalKwh, emissionFactor).toLocaleString()} kg CO2
                  </div>
                </div>
              </div>
            )}
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Date (IST)</th>
                  <th className="px-3 py-2 text-right">Observed (kWh)</th>
                  <th className="px-3 py-2 text-right" title="Technical term: Counterfactual Baseline">Expected Energy Use (kWh)</th>
                  <th className="px-3 py-2 text-right">Est. Cost (INR)</th>
                  <th className="px-3 py-2 text-right">Est. CO2 (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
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
          </div>
        )}

        {tab === 'comparison' && cmpScope === 'buildings' && (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Building</th>
                <th className="px-3 py-2 text-right">7d Observed (kWh)</th>
                <th className="px-3 py-2 text-right" title="Technical term: Baseline">Expected Energy Use (kWh)</th>
                <th className="px-3 py-2 text-right">Current (kW)</th>
                <th className="px-3 py-2 text-right">Peak (kW)</th>
                <th className="px-3 py-2 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campusTotals.byBuilding.map((b) => (
                <tr key={b.buildingId}>
                  <td className="px-3 py-2 font-semibold">{b.buildingName}</td>
                  <td className="px-3 py-2 text-right font-mono">{b.totalKwh}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-500">{b.expectedKwh}</td>
                  <td className="px-3 py-2 text-right font-mono">{b.currentKw}</td>
                  <td className="px-3 py-2 text-right font-mono">{b.peakKw}</td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatInr(calculateCostInr(b.totalKwh, tariff))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {tab === 'comparison' && cmpScope === 'circuits' && (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2" title="Technical term: Circuit Mapping">Connected Area</th>
                <th className="px-3 py-2">Building</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2 text-right">7d Total (kWh)</th>
                <th className="px-3 py-2 text-right">Avg Demand (kW)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campusTotals.topCircuits.map((c) => (
                <tr key={c.circuitId}>
                  <td className="px-3 py-2 font-semibold">{c.circuitName}</td>
                  <td className="px-3 py-2">{c.buildingName}</td>
                  <td className="px-3 py-2">{c.isShared ? 'Shared Feeder' : 'Dedicated'}</td>
                  <td className="px-3 py-2 text-right font-mono">{c.totalKwh}</td>
                  <td className="px-3 py-2 text-right font-mono">{c.avgKw}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {tab === 'anomalies' && (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Anomaly ID</th>
                <th className="px-3 py-2">Building / Circuit</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Severity</th>
                <th className="px-3 py-2 text-right">Excess (kWh)</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {anomalies.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-mono">{a.id}</td>
                  <td className="px-3 py-2">
                    {a.buildingName} · {a.circuitName}
                  </td>
                  <td className="px-3 py-2">{a.category}</td>
                  <td className="px-3 py-2 font-semibold">{a.severity}</td>
                  <td className="px-3 py-2 text-right font-mono">{a.estimatedExcessKwh}</td>
                  <td className="px-3 py-2">{a.reviewStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {tab === 'actions' && (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Action ID</th>
                <th className="px-3 py-2">Building / Circuit</th>
                <th className="px-3 py-2">Stage / Status</th>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Approved By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {actions.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-mono">{a.id}</td>
                  <td className="px-3 py-2">
                    {a.buildingName} · {a.circuitName}
                  </td>
                  <td className="px-3 py-2 font-semibold">
                    {a.stage} ({a.status})
                  </td>
                  <td className="px-3 py-2">{a.owner}</td>
                  <td className="px-3 py-2">{a.approvedBy || 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {tab === 'savings' && (
          <div className="space-y-4 overflow-x-auto">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
                <div className="text-teal-800" title="Technical term: Emission Factor">CO2 Conversion Factor</div>
                <div className="mt-1 font-mono font-bold text-teal-950">
                  {emissionFactor.kgCo2PerKwh} kg CO2/kWh ({emissionFactor.fiscalYear})
                </div>
              </div>
              <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
                <div className="text-teal-800">Estimated Ledger CO2 Impact</div>
                <div className="mt-1 font-mono text-lg font-bold text-teal-900">
                  {ledger.reduce((s, l) => s + l.co2ImpactKg, 0).toFixed(2)} kg CO2
                </div>
              </div>
              <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
                <div className="text-teal-800">Illustrative Tree Equivalency</div>
                <div className="mt-1 font-mono text-lg font-bold text-teal-900">
                  {equivalentTreesPlanted(ledger.reduce((s, l) => s + l.co2ImpactKg, 0))} tree-yrs
                </div>
              </div>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Ledger ID</th>
                  <th className="px-3 py-2">Building</th>
                  <th className="px-3 py-2">Tier</th>
                  <th className="px-3 py-2 text-right">Potential (kWh)</th>
                  <th className="px-3 py-2 text-right">Verified Demo (kWh)</th>
                  <th className="px-3 py-2 text-right">Cost (INR)</th>
                  <th className="px-3 py-2 text-right">CO2 (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 font-mono">{l.id}</td>
                    <td className="px-3 py-2">{l.buildingName}</td>
                    <td className="px-3 py-2 font-semibold">{l.ledgerStatus}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.potentialKwh}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-teal-700">
                      {l.verifiedDemoKwh}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {formatInr(l.financialImpactInr)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{l.co2ImpactKg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
