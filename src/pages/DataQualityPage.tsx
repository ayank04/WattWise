import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { DatabaseZap, Lock, ShieldCheck } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { KpiCard } from '../components/common/KpiCard';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { DataStatusBadge, HealthBadge } from '../components/common/StatusBadge';

export const DataQualityPage: React.FC = () => {
  const { dataQuality, globalBuildingId, buildings } = useWattWise();

  const visibleCircuits =
    globalBuildingId === 'ALL'
      ? dataQuality.circuitReports
      : dataQuality.circuitReports.filter((c) => c.buildingId === globalBuildingId);

  const selectedBuildingName =
    globalBuildingId === 'ALL'
      ? 'Entire Campus'
      : buildings.find((b) => b.id === globalBuildingId)?.name ?? 'Campus';

  const completenessChartOption: EChartsOption = useMemo(() => {
    const sorted = visibleCircuits
      .slice()
      .sort((a, b) => a.completenessPct - b.completenessPct);
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v}%` },
      grid: { left: 12, right: 24, top: 14, bottom: 28, containLabel: true },
      xAxis: {
        type: 'value',
        name: '%',
        min: 0,
        max: 100,
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      yAxis: {
        type: 'category',
        data: sorted.map(
          (c) => `${c.buildingName.replace(' Block', '')} · ${c.circuitName}`
        ),
        axisLabel: { fontSize: 10, color: '#334155' },
      },
      series: [
        {
          name: 'Completeness (%)',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: {
            color: (p) => {
              const item = sorted[p.dataIndex];
              if (!item) return '#087F78';
              return item.completenessPct < 98 ? '#d97706' : '#087F78';
            },
            borderRadius: [0, 4, 4, 0],
          },
          data: sorted.map((c) => c.completenessPct),
        },
      ],
    };
  }, [visibleCircuits]);

  return (
    <div>
      <PageHeader
        title="Data Quality &amp; Reading Availability"
        breadcrumb={['WattWise Demo Campus', 'System', 'Infrastructure & Health', selectedBuildingName]}
        helpText="Missing and stale telemetry remain null (never coerced to 0 kW) so zero consumption is strictly distinguished from telemetry gaps."
        description="Reading availability auditing, immutable raw vs derived telemetry separation, and quality classification across missing, stale, invalid, and rollover events."
        status="SIMULATED"
        statusSuffix="Immutable Raw Ledger"
      />

      {/* Explicit Semantic Separation Notice */}
      <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-[#087F78]/30 bg-[#087F78]/[0.06] px-4 py-3 text-xs text-[#17263D]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#087F78]" />
        <div>
          <strong>Data-Integrity Guarantee:</strong> WattWise strictly distinguishes{' '}
          <code>Zero Consumption (0.0 kW)</code> from <code>Missing Data</code>,{' '}
          <code>Stale Data</code>, and <code>Invalid Data</code>. Raw readings remain immutable (
          <code>isRawImmutable: true</code>); any counterfactual interpolation or rollover correction
          is stored separately in derived fields.
        </div>
      </div>

      {/* Top Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Reading Availability"
          value={`${dataQuality.overallCompletenessPct}%`}
          subtext={`${dataQuality.totalValidReadings.toLocaleString()} / ${dataQuality.totalExpectedReadings.toLocaleString()} intervals (Technical: Data Completeness)`}
          status="DERIVED"
          accent="teal"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiCard
          label="Missing / Disconnected"
          value={dataQuality.missingIntervals}
          subtext="Null payloads (never coerced to 0)"
          status="DERIVED"
          accent={dataQuality.missingIntervals > 0 ? 'orange' : 'teal'}
        />
        <KpiCard
          label="Stale Intervals"
          value={dataQuality.staleIntervals}
          subtext="Frozen timestamp / register"
          status="DERIVED"
        />
        <KpiCard
          label="Invalid / Out-of-Order / Dup"
          value={
            dataQuality.invalidIntervals +
            dataQuality.outOfOrderIntervals +
            dataQuality.duplicateIntervals +
            dataQuality.implausibleIntervals
          }
          subtext="Timestamp & range checks"
          status="DERIVED"
        />
        <KpiCard
          label="Zero Consumption (Valid)"
          value={dataQuality.zeroConsumptionIntervals}
          subtext="Legitimate 0.0 kW intervals"
          status="SIMULATED"
        />
      </div>

      {/* Issue Breakdown Grid */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {dataQuality.issuesByType.map((issue) => (
          <div
            key={issue.flag}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">{issue.label}</span>
              <span
                className={`rounded px-2 py-0.5 font-mono font-bold ${
                  issue.count > 0
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-teal-50 text-teal-800'
                }`}
              >
                {issue.count}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600">{issue.description}</p>
          </div>
        ))}
      </div>

      {/* Data Completeness Chart */}
      <div className="mb-5">
        <ChartCard
          title="Telemetry Completeness by Circuit Channel (Sorted)"
          subtitle="Percentage of valid 15-min intervals (missing & stale excluded from zero coercion)"
          unit="%"
          dateRangeLabel="7-Day Demo Window"
          status="DERIVED"
          exportFileName="wattwise_data_completeness"
        >
          {(bind) => (
            <EChartsWrapper
              option={completenessChartOption}
              height={Math.max(220, visibleCircuits.length * 22 + 40)}
              onChartReady={bind}
            />
          )}
        </ChartCard>
      </div>

      {/* Per-Circuit Coverage Table */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DatabaseZap className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Channel-Level Coverage &amp; Meter Health ({visibleCircuits.length} Circuits)
            </h2>
          </div>
          <DataStatusBadge status="DERIVED" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Building / Circuit</th>
                <th className="px-3 py-2">Meter</th>
                <th className="px-3 py-2 text-right">Expected</th>
                <th className="px-3 py-2 text-right">Received</th>
                <th className="px-3 py-2 text-right">Missing / Stale</th>
                <th className="px-3 py-2 text-right">Reset / Other</th>
                <th className="px-3 py-2 text-right" title="Technical term: Data Completeness">Reading Availability</th>
                <th className="px-3 py-2">Quality</th>
                <th className="px-3 py-2">Meter Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleCircuits.map((c) => (
                <tr key={c.circuitId} className="hover:bg-slate-50">
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-900">{c.circuitName}</div>
                    <div className="text-[11px] text-slate-500">{c.buildingName}</div>
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-600">{c.meterId}</td>
                  <td className="px-3 py-2 text-right font-mono">{c.expectedReadingCount}</td>
                  <td className="px-3 py-2 text-right font-mono">{c.receivedReadingCount}</td>
                  <td className="px-3 py-2 text-right font-mono text-orange-700">
                    {c.missingCount + c.staleCount}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {c.resetOrRolloverCount + c.implausibleCount + c.duplicateCount}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-semibold">
                    {c.completenessPct}%
                  </td>
                  <td className="px-3 py-2">
                    <HealthBadge status={c.qualityStatus} />
                  </td>
                  <td className="px-3 py-2">
                    <HealthBadge status={c.meterHealthStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Raw vs Derived Correction Log (Progressive Disclosure) */}
      <DisclosureSection
        title="Detailed Telemetry Audit &amp; Flagged Readings"
        subtitle="Raw immutable register readings preserved alongside derived cleanup annotations"
        badge={`${dataQuality.flaggedReadings.length} flagged`}
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Timestamp (IST)</th>
                <th className="px-3 py-2">Channel</th>
                <th className="px-3 py-2">Flag</th>
                <th className="px-3 py-2 text-right">Raw Immutable (kW)</th>
                <th className="px-3 py-2 text-right">Derived Layer (kW)</th>
                <th className="px-3 py-2">Correction / Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataQuality.flaggedReadings.slice(0, 20).map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-mono">{r.timestamp.slice(0, 19).replace('T', ' ')}</td>
                  <td className="px-3 py-2 font-mono">{r.channelId}</td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-orange-50 border border-orange-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-orange-800">
                      {r.qualityFlag}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-slate-500">
                    {r.activePowerKw === null ? 'NULL (Immutable)' : r.activePowerKw}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-indigo-700">
                    {r.derivedCorrectedKw !== undefined && r.derivedCorrectedKw !== null
                      ? r.derivedCorrectedKw
                      : '—'}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{r.correctionReason || 'Preserved raw'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DisclosureSection>
    </div>
  );
};
