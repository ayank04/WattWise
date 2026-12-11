import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { MetricCard } from '../components/ui';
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

  const healthyCircuits = visibleCircuits.filter((c) => c.completenessPct >= 99).length;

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
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: sorted.map(
          (c) => `${c.buildingName.replace(' Block', '')} · ${c.circuitName}`
        ),
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      series: [
        {
          name: 'Reading Availability (%)',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: {
            color: (p) => {
              const item = sorted[p.dataIndex];
              if (!item) return '#0D9488';
              return item.completenessPct < 98 ? '#d97706' : '#0D9488';
            },
            borderRadius: [0, 6, 6, 0],
          },
          data: sorted.map((c) => c.completenessPct),
        },
      ],
    };
  }, [visibleCircuits]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Quality &amp; Reading Availability"
        breadcrumb={['WattWise Demo Campus', 'System', 'Data Quality', selectedBuildingName]}
        helpText="Missing and stale telemetry remain null (never treated as 0.0 kW) so zero consumption is strictly distinguished from telemetry gaps."
        description="Reading availability health across campus channels, separating missing payloads from true zero-load readings."
        status="SIMULATED"
        statusSuffix="Immutable Raw Ledger"
      />

      {/* Four Clean Status KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Reading Availability"
          numericValue={dataQuality.overallCompletenessPct}
          decimals={2}
          suffix="%"
          subtext={`${dataQuality.totalValidReadings.toLocaleString()} / ${dataQuality.totalExpectedReadings.toLocaleString()} intervals`}
          status="DERIVED"
          accent="teal"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <MetricCard
          label="Active Connectivity Gaps"
          numericValue={dataQuality.missingIntervals + dataQuality.staleIntervals}
          decimals={0}
          subtext={`${dataQuality.missingIntervals} missing · ${dataQuality.staleIntervals} stale (never zero)`}
          status="DERIVED"
          accent={dataQuality.missingIntervals + dataQuality.staleIntervals > 0 ? 'orange' : 'teal'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <MetricCard
          label="Healthy Channels"
          value={`${healthyCircuits} / ${visibleCircuits.length}`}
          subtext="≥99% availability over window"
          status="DERIVED"
          accent="teal"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <MetricCard
          label="Valid Zero-Load Intervals"
          numericValue={dataQuality.zeroConsumptionIntervals}
          decimals={0}
          subtext="Legitimate 0.0 kW (separate from nulls)"
          status="SIMULATED"
          icon={<Lock className="h-4 w-4" />}
        />
      </div>

      {/* Primary Data Availability Chart */}
      <ChartCard
        title="Reading Availability by Connected Area"
        subtitle="Valid 15-min interval rate per circuit (missing/stale readings stay null)"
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

      {/* Collapsible 1: Channel-Level Matrix & Issue Taxonomy */}
      <DisclosureSection
        title="Issue Classification &amp; Channel Availability Table"
        subtitle="Breakdown across missing, stale, out-of-order, duplicate, and rollover events per meter channel"
        badge={`${visibleCircuits.length} Channels`}
        toggleLabel={{ closed: 'Show Channel Matrix', open: 'Hide Matrix' }}
        defaultOpen={false}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {dataQuality.issuesByType.map((issue) => (
              <div
                key={issue.flag}
                className="rounded-lg border border-[#E4E9ED] bg-[#F8FAFB] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#17263D]">{issue.label}</span>
                  <span className="font-mono font-bold text-amber-700">{issue.count}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{issue.description}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E4E9ED]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Building / Circuit</th>
                  <th className="px-3 py-2">Meter</th>
                  <th className="px-3 py-2 text-right">Received / Expected</th>
                  <th className="px-3 py-2 text-right">Missing / Stale</th>
                  <th className="px-3 py-2 text-right">Availability</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9ED]">
                {visibleCircuits.map((c) => (
                  <tr key={c.circuitId}>
                    <td className="px-3 py-2 font-medium">{c.buildingName} · {c.circuitName}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{c.meterId}</td>
                    <td className="px-3 py-2 text-right font-mono">{c.receivedReadingCount} / {c.expectedReadingCount}</td>
                    <td className="px-3 py-2 text-right font-mono text-amber-700">{c.missingCount + c.staleCount}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">{c.completenessPct}%</td>
                    <td className="px-3 py-2"><HealthBadge status={c.qualityStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </DisclosureSection>

      {/* Collapsible 2: Raw Immutable Ingestion Audit Log */}
      <DisclosureSection
        title="Raw Telemetry &amp; Ingestion Audit Log"
        subtitle="Immutable raw payloads preserved alongside derived annotations (isRawImmutable: true)"
        badge={`${dataQuality.flaggedReadings.length} flagged`}
        toggleLabel={{ closed: 'Show Ingestion Log', open: 'Hide Log' }}
        actions={<DataStatusBadge status="DERIVED" />}
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Timestamp (IST)</th>
                <th className="px-3 py-2">Channel</th>
                <th className="px-3 py-2">Flag</th>
                <th className="px-3 py-2 text-right">Raw Immutable (kW)</th>
                <th className="px-3 py-2 text-right">Derived Layer (kW)</th>
                <th className="px-3 py-2">Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9ED]">
              {dataQuality.flaggedReadings.slice(0, 20).map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-mono">{r.timestamp.slice(0, 19).replace('T', ' ')}</td>
                  <td className="px-3 py-2 font-mono">{r.channelId}</td>
                  <td className="px-3 py-2 font-mono text-amber-700">{r.qualityFlag}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-500">
                    {r.activePowerKw === null ? 'NULL (Immutable)' : r.activePowerKw}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-[#087F78]">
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
