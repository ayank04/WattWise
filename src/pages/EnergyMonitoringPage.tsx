import React, { Suspense, lazy, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Activity, Clock, Info, Layers, TrendingUp, Zap } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { BentoCard, MetricCard, SkeletonLoader } from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { computeCampusTotals, filterReadings } from '../services/readingService';
import { resolveTimetableState } from '../services/contextService';
import { getIstDateParts } from '../data/seedGenerator';

const AdvancedEnergyTimelineChart = lazy(() =>
  import('../components/charts/AdvancedEnergyTimelineChart').then((m) => ({
    default: m.AdvancedEnergyTimelineChart,
  }))
);

export const EnergyMonitoringPage: React.FC = () => {
  const {
    buildings,
    circuits,
    readings,
    meters,
    channels,
    schedules,
    overrides,
    globalBuildingId,
    setGlobalBuildingId,
    globalDateRangeDays,
  } = useWattWise();

  const [sharedFilter, setSharedFilter] = useState<'ALL' | 'SHARED' | 'DEDICATED'>('ALL');
  const [selectedCircuitId, setSelectedCircuitId] = useState<string>(
    circuits[0]?.id ?? 'CIR-ACA-01'
  );

  const scopedReadings = useMemo(
    () => filterReadings(readings, { buildingId: 'ALL', dateRangeDays: globalDateRangeDays }),
    [readings, globalDateRangeDays]
  );

  const dateRangeLabel = useMemo(() => {
    if (scopedReadings.length === 0) return 'No data';
    return `${scopedReadings[0].timestamp.slice(0, 10)} → ${scopedReadings[
      scopedReadings.length - 1
    ].timestamp.slice(0, 10)} IST`;
  }, [scopedReadings]);

  const filteredCircuits = useMemo(
    () =>
      circuits.filter((c) => {
        if (globalBuildingId !== 'ALL' && c.buildingId !== globalBuildingId) return false;
        if (sharedFilter === 'SHARED' && !c.isSharedFeeder) return false;
        if (sharedFilter === 'DEDICATED' && c.isSharedFeeder) return false;
        return true;
      }),
    [circuits, globalBuildingId, sharedFilter]
  );

  const activeCircuit =
    selectedCircuitId === 'MAIN'
      ? filteredCircuits[0] ?? circuits[0]
      : filteredCircuits.find((c) => c.id === selectedCircuitId) ??
        filteredCircuits[0] ??
        circuits[0];

  const circuitReadings = useMemo(
    () =>
      scopedReadings
        .filter((r) => r.circuitId === activeCircuit?.id)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [scopedReadings, activeCircuit]
  );

  const campusTotals = useMemo(
    () => computeCampusTotals(scopedReadings, buildings, circuits, 'ALL'),
    [scopedReadings, buildings, circuits]
  );

  // 1. Daily vs Weekly Consumption (kWh)
  const dailyVsWeeklyOption: EChartsOption = useMemo(() => {
    const source = readings.filter(
      (r) =>
        r.circuitId !== null &&
        (selectedCircuitId === 'MAIN'
          ? globalBuildingId === 'ALL' || r.buildingId === globalBuildingId
          : r.circuitId === activeCircuit?.id)
    );
    const byDate = new Map<string, { obs: number; exp: number }>();
    for (const r of source) {
      const d = r.timestamp.slice(0, 10);
      const cur = byDate.get(d) ?? { obs: 0, exp: 0 };
      cur.exp += r.expectedBaselineKw * 0.25;
      if (r.energyKwh !== null) cur.obs += r.energyKwh;
      byDate.set(d, cur);
    }
    const dates = Array.from(byDate.keys()).sort();
    const obsVals = dates.map((d) => Number((byDate.get(d)?.obs ?? 0).toFixed(1)));
    const weeklyAvg =
      obsVals.length > 0
        ? Number((obsVals.reduce((a, b) => a + b, 0) / obsVals.length).toFixed(1))
        : 0;

    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kWh` },
      legend: {
        data: ['Daily Observed (kWh)', 'Expected Baseline (kWh)', '7-Day Daily Avg (kWh)'],
        bottom: 0,
      },
      grid: { left: 54, right: 16, top: 18, bottom: 44 },
      xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 10, color: '#64748b' } },
      yAxis: {
        type: 'value',
        name: 'kWh',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Daily Observed (kWh)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#0D9488' },
                { offset: 1, color: '#14B8A6' },
              ],
            },
            borderRadius: [6, 6, 0, 0],
          },
          data: obsVals,
        },
        {
          name: 'Expected Baseline (kWh)',
          type: 'line',
          lineStyle: { color: '#64748b', type: 'dashed' },
          data: dates.map((d) => Number((byDate.get(d)?.exp ?? 0).toFixed(1))),
        },
        {
          name: '7-Day Daily Avg (kWh)',
          type: 'line',
          symbol: 'none',
          lineStyle: { color: '#ea580c', width: 1.5, type: 'dotted' },
          data: dates.map(() => weeklyAvg),
        },
      ],
    };
  }, [readings, selectedCircuitId, globalBuildingId, activeCircuit?.id]);

  // 2. Sorted Horizontal Bar Chart — Circuit Consumption Distribution (replaces pie chart)
  const circuitDistributionOption: EChartsOption = useMemo(() => {
    const rows = filteredCircuits
      .map((c) => {
        const bCode = buildings.find((b) => b.id === c.buildingId)?.code ?? '';
        const kwh = scopedReadings
          .filter((r) => r.circuitId === c.id && r.energyKwh !== null)
          .reduce((s, r) => s + (r.energyKwh ?? 0), 0);
        return {
          id: c.id,
          label: `${bCode} · ${c.name}`,
          kwh: Number(kwh.toFixed(1)),
          isShared: c.isSharedFeeder,
        };
      })
      .sort((a, b) => a.kwh - b.kwh)
      .slice(-10); // Top 10 for crisp readability

    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kWh` },
      grid: { left: 12, right: 24, top: 14, bottom: 28, containLabel: true },
      xAxis: {
        type: 'value',
        name: 'kWh',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.label),
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      series: [
        {
          name: 'Circuit Energy (kWh)',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: {
            color: (params) => {
              const item = rows[params.dataIndex];
              if (!item) return '#0D9488';
              if (item.id === activeCircuit?.id) return '#101C2C';
              return item.isShared ? '#d97706' : '#0D9488';
            },
            borderRadius: [0, 6, 6, 0],
          },
          data: rows.map((r) => r.kwh),
        },
      ],
    };
  }, [filteredCircuits, buildings, scopedReadings, activeCircuit?.id]);

  // 3. Time-of-Day Load Profile (Weekday vs Weekend vs Expected Baseline in kW)
  const timeOfDayOption: EChartsOption = useMemo(() => {
    const target =
      selectedCircuitId === 'MAIN'
        ? scopedReadings.filter(
            (r) => globalBuildingId === 'ALL' || r.buildingId === globalBuildingId
          )
        : circuitReadings;

    const wkday = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
    const wkend = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
    const base = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));

    for (const r of target) {
      if (!r.circuitId) continue;
      const { hour, isWeekend } = getIstDateParts(r.timestamp);
      base[hour].sum += r.expectedBaselineKw;
      base[hour].n += 1;
      if (r.activePowerKw !== null) {
        const bucket = isWeekend ? wkend[hour] : wkday[hour];
        bucket.sum += r.activePowerKw;
        bucket.n += 1;
      }
    }

    const hours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kW` },
      legend: {
        data: ['Weekday Avg (kW)', 'Weekend Avg (kW)', 'Expected Baseline (kW)'],
        bottom: 0,
      },
      grid: { left: 48, right: 16, top: 18, bottom: 42 },
      xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10, color: '#64748b' } },
      yAxis: {
        type: 'value',
        name: 'kW',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Weekday Avg (kW)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { color: '#0D9488', width: 2.2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(13, 148, 136, 0.16)' },
                { offset: 1, color: 'rgba(13, 148, 136, 0.01)' },
              ],
            },
          },
          data: wkday.map((b) => (b.n > 0 ? Number((b.sum / b.n).toFixed(2)) : 0)),
        },
        {
          name: 'Weekend Avg (kW)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { color: '#f97316', width: 2 },
          data: wkend.map((b) => (b.n > 0 ? Number((b.sum / b.n).toFixed(2)) : 0)),
        },
        {
          name: 'Expected Baseline (kW)',
          type: 'line',
          smooth: true,
          lineStyle: { color: '#94a3b8', type: 'dashed' },
          data: base.map((b) => (b.n > 0 ? Number((b.sum / b.n).toFixed(2)) : 0)),
        },
      ],
    };
  }, [selectedCircuitId, scopedReadings, globalBuildingId, circuitReadings]);

  // 4. Consumption by Operating State (Scheduled Active vs Unscheduled / After-Hours vs Approved Override)
  const operatingStateOption: EChartsOption = useMemo(() => {
    const bNameMap = new Map(buildings.map((b) => [b.id, b.name]));
    const totalsByState = {
      'Scheduled Active': { obs: 0, exp: 0 },
      'Unscheduled / After-Hours': { obs: 0, exp: 0 },
      'Approved Override': { obs: 0, exp: 0 },
    };

    const source = scopedReadings.filter(
      (r) =>
        r.circuitId !== null &&
        (selectedCircuitId === 'MAIN'
          ? globalBuildingId === 'ALL' || r.buildingId === globalBuildingId
          : r.circuitId === activeCircuit?.id)
    );

    for (const r of source) {
      const bName = bNameMap.get(r.buildingId);
      if (!bName) continue;
      const st = resolveTimetableState(bName, r.timestamp, schedules, overrides);
      const key =
        st === 'Scheduled Active' || st === 'Approved Override'
          ? st
          : 'Unscheduled / After-Hours';
      totalsByState[key].exp += r.expectedBaselineKw * 0.25;
      if (r.energyKwh !== null) totalsByState[key].obs += r.energyKwh;
    }

    const states = Object.keys(totalsByState) as Array<keyof typeof totalsByState>;
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kWh` },
      legend: { data: ['Observed (kWh)', 'Expected Baseline (kWh)'], bottom: 0 },
      grid: { left: 56, right: 16, top: 18, bottom: 44 },
      xAxis: {
        type: 'category',
        data: states,
        axisLabel: { fontSize: 10, color: '#334155' },
      },
      yAxis: {
        type: 'value',
        name: 'kWh',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: 'Observed (kWh)',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: {
            color: (p) => {
              const s = states[p.dataIndex];
              if (s === 'Unscheduled / After-Hours') return '#ea580c';
              if (s === 'Approved Override') return '#2563eb';
              return '#0f766e';
            },
            borderRadius: [4, 4, 0, 0],
          },
          data: states.map((s) => Number(totalsByState[s].obs.toFixed(1))),
        },
        {
          name: 'Expected Baseline (kWh)',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: { color: '#94a3b8', borderRadius: [4, 4, 0, 0] },
          data: states.map((s) => Number(totalsByState[s].exp.toFixed(1))),
        },
      ],
    };
  }, [buildings, scopedReadings, selectedCircuitId, globalBuildingId, activeCircuit?.id, schedules, overrides]);

  // Active circuit metrics
  const activeStats = useMemo(() => {
    const valid = circuitReadings.filter((r) => r.activePowerKw !== null && r.energyKwh !== null);
    const totalKwh = valid.reduce((s, r) => s + (r.energyKwh ?? 0), 0);
    const expectedKwh = circuitReadings.reduce((s, r) => s + r.expectedBaselineKw * 0.25, 0);
    const latest = circuitReadings[circuitReadings.length - 1];
    const obsKw = latest?.activePowerKw ?? null;
    const expKw = latest?.expectedBaselineKw ?? 0;
    const devKw = obsKw !== null ? Number((obsKw - expKw).toFixed(2)) : null;
    return {
      totalKwh: Number(totalKwh.toFixed(1)),
      expectedKwh: Number(expectedKwh.toFixed(1)),
      obsKw,
      expKw,
      devKw,
    };
  }, [circuitReadings]);

  const activeBuildingTotal = useMemo(() => {
    const scope =
      globalBuildingId === 'ALL'
        ? campusTotals
        : computeCampusTotals(scopedReadings, buildings, circuits, globalBuildingId);
    return scope;
  }, [campusTotals, scopedReadings, buildings, circuits, globalBuildingId]);

  const activeMeter = meters.find((m) => m.id === activeCircuit?.meterId);
  const activeChannel = channels.find((ch) => ch.id === activeCircuit?.channelId);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Energy Monitoring"
        breadcrumb={[
          'WattWise Demo Campus',
          'Monitoring',
          'Energy Monitoring',
          globalBuildingId === 'ALL'
            ? 'Entire Campus'
            : buildings.find((b) => b.id === globalBuildingId)?.name ?? '',
        ]}
        helpText="Power (kW) and interval energy (kWh) are strictly separated on chart axes. Click any anomaly marker diamond to jump directly to its investigation."
        description="Building consumption, current demand, and Observed vs Expected Energy Use across monitored campus circuits."
        status="SIMULATED"
        statusSuffix={`${globalDateRangeDays}d Window · 15-Min`}
        actions={
          <select
            value={globalBuildingId}
            onChange={(e) => setGlobalBuildingId(e.target.value)}
            aria-label="Monitoring building filter"
            className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] shadow-2xs"
          >
            <option value="ALL">Entire Campus (All 5 Blocks)</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        }
      />

      {/* Primary KPIs: Consumption, Current Demand, Peak Demand, Expected Energy Use */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label={globalDateRangeDays === 7 ? '7-Day Consumption' : `${globalDateRangeDays}-Day Consumption`}
          numericValue={activeBuildingTotal.totalKwh}
          decimals={1}
          suffix=" kWh"
          subtext={
            globalBuildingId === 'ALL'
              ? 'All 5 Campus Buildings'
              : buildings.find((b) => b.id === globalBuildingId)?.name
          }
          status="SIMULATED"
          accent="teal"
          icon={<Zap className="h-4 w-4" />}
        />
        <MetricCard
          label="Current Demand"
          numericValue={activeBuildingTotal.currentDemandKw}
          decimals={2}
          suffix=" kW"
          subtext="Latest 15-min interval"
          status="SIMULATED"
          icon={<Activity className="h-4 w-4" />}
        />
        <MetricCard
          label="Peak Demand"
          numericValue={activeBuildingTotal.peakDemandKw}
          decimals={2}
          suffix=" kW"
          subtext={`Recorded @ ${activeBuildingTotal.peakTimestamp.slice(11, 16) || '--:--'} IST`}
          status="SIMULATED"
          accent="orange"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <MetricCard
          label="Expected Energy Use"
          numericValue={activeBuildingTotal.expectedTotalKwh}
          decimals={1}
          suffix=" kWh"
          subtext="Scheduled baseline reference"
          status="DERIVED"
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* Primary Campus / Building Energy Trend Chart */}
      <div>
        <Suspense fallback={<SkeletonLoader variant="chart" />}>
          <AdvancedEnergyTimelineChart
            buildingId={globalBuildingId}
            onBuildingChange={setGlobalBuildingId}
            circuitId={selectedCircuitId}
            onCircuitChange={setSelectedCircuitId}
            height={360}
          />
        </Suspense>
      </div>

      {/* Expandable Section 1: Circuit-Level Selector, Raw Demand & Connected Area Details */}
      <DisclosureSection
        title="Connected Area (Circuit) Selector & Area Details"
        subtitle="Inspect individual sub-circuits, shared vs dedicated mapping filters, meter CT ratios, and expected power deviations."
        badge={`${filteredCircuits.length} Connected Areas`}
        toggleLabel={{ closed: 'Inspect Circuits', open: 'Hide Circuits' }}
        defaultOpen={false}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Filter areas by physical metering boundary before selecting a circuit below:
          </span>
          <select
            value={sharedFilter}
            onChange={(e) =>
              setSharedFilter(e.target.value as 'ALL' | 'SHARED' | 'DEDICATED')
            }
            aria-label="Circuit mapping filter"
            className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17263D] shadow-2xs"
          >
            <option value="ALL">All Connected Areas ({circuits.length})</option>
            <option value="DEDICATED">Individually Mapped</option>
            <option value="SHARED">Shared Feeders</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-4 lg:col-span-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="ww-label">
                Connected Areas / Circuits ({filteredCircuits.length})
              </h2>
              <Layers className="h-4 w-4 text-slate-400" />
            </div>
            <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {filteredCircuits.map((c) => {
                const bName = buildings.find((b) => b.id === c.buildingId)?.name ?? '';
                const isSel = c.id === activeCircuit?.id && selectedCircuitId !== 'MAIN';
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCircuitId(c.id)}
                    className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                      isSel
                        ? 'border-[#087F78] bg-[#087F78]/[0.06] text-[#17263D] dark:text-slate-100'
                        : 'border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F5F7F8] dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{c.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          c.isSharedFeeder
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-[#F5F7F8] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {c.isSharedFeeder ? 'Shared' : 'Dedicated'}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{bName}</span>
                      <span className="font-mono">{c.channelId}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E9ED] dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#087F78]" />
                  <h2 className="text-base font-semibold text-[#17263D] dark:text-slate-100">
                    {buildings.find((b) => b.id === activeCircuit?.buildingId)?.name} —{' '}
                    {activeCircuit?.name}
                  </h2>
                  <DataStatusBadge status="SIMULATED" />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Meter: <code className="font-mono">{activeMeter?.id}</code> · Channel:{' '}
                  <code className="font-mono">{activeChannel?.id}</code> ({activeChannel?.ctRatio}) ·{' '}
                  {activeCircuit?.mappingStatus}
                </p>
              </div>
              <span className="rounded bg-[#F5F7F8] dark:bg-slate-800 border border-[#E4E9ED] dark:border-slate-700 px-2 py-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                Rated: {activeCircuit?.ratedCapacityKw} kW
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3">
                <div className="text-[11px] text-slate-500">Observed Demand</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#17263D] dark:text-slate-100 tabular-nums">
                  {activeStats.obsKw !== null ? `${activeStats.obsKw} kW` : 'MISSING'}
                </div>
              </div>
              <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3">
                <div className="text-[11px] text-slate-500" title="Technical term: Detection Baseline">Expected Energy Use</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {activeStats.expKw} kW
                </div>
              </div>
              <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3">
                <div className="text-[11px] text-slate-500">Power Deviation</div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    (activeStats.devKw ?? 0) > 1.5 ? 'text-amber-700' : 'text-[#087F78]'
                  }`}
                >
                  {activeStats.devKw !== null
                    ? `${activeStats.devKw > 0 ? '+' : ''}${activeStats.devKw} kW`
                    : 'N/A'}
                </div>
              </div>
              <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3">
                <div className="text-[11px] text-slate-500">Area Consumption ({globalDateRangeDays}d)</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#17263D] dark:text-slate-100 tabular-nums">
                  {activeStats.totalKwh} kWh
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
              <Info className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>{activeCircuit?.notes}</span>
            </div>
          </div>
        </div>
      </DisclosureSection>

      {/* Expandable Section 2: Additional Comparisons, Load Profiles & Feeder Splits */}
      <DisclosureSection
        title="Additional Energy Comparisons &amp; Area Breakdown"
        subtitle="Daily vs weekly kWh, sorted circuit distribution, weekday vs weekend 24h load profile, operating-state split, and building feeder matrix"
        badge="4 Charts + 5 Buildings"
        toggleLabel={{ closed: 'Show Comparisons', open: 'Hide Comparisons' }}
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <ChartCard
              title="Daily vs Weekly Energy Consumption"
              subtitle="Daily kWh against Expected Energy Use and 7-day rolling daily average"
              unit="kWh"
              dateRangeLabel={dateRangeLabel}
              status="SIMULATED"
              exportFileName="wattwise_daily_vs_weekly_kwh"
            >
              {(bind) => (
                <EChartsWrapper option={dailyVsWeeklyOption} height={260} onChartReady={bind} />
              )}
            </ChartCard>
          </div>
          <ChartCard
            title="Connected Area Consumption Distribution (Sorted)"
            subtitle="Ranked areas/circuits (amber = shared feeder, navy = active circuit)"
            unit="kWh"
            dateRangeLabel={dateRangeLabel}
            status="SIMULATED"
            exportFileName="wattwise_circuit_distribution"
          >
            {(bind) => (
              <EChartsWrapper
                option={circuitDistributionOption}
                height={265}
                onChartReady={bind}
              />
            )}
          </ChartCard>

          <ChartCard
            title="Time-of-Day Load Profile (Weekday vs Weekend)"
            subtitle="24-hour average power demand curve vs Expected Energy Use"
            unit="kW"
            dateRangeLabel={dateRangeLabel}
            status="DERIVED"
            exportFileName="wattwise_load_profile_kw"
          >
            {(bind) => <EChartsWrapper option={timeOfDayOption} height={260} onChartReady={bind} />}
          </ChartCard>

          <div className="lg:col-span-2">
            <ChartCard
              title="Consumption by Timetable Operating State"
              subtitle="Energy attributed across Scheduled Active, Unscheduled / After-Hours, and Approved Override"
              unit="kWh"
              dateRangeLabel={dateRangeLabel}
              status="DERIVED"
              exportFileName="wattwise_operating_state_kwh"
            >
              {(bind) => (
                <EChartsWrapper option={operatingStateOption} height={260} onChartReady={bind} />
              )}
            </ChartCard>
          </div>
        </div>

        {/* Building Shared vs Dedicated Summary */}
        <BentoCard padding="md" className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--ww-text-primary)]">
              All 5 Buildings — Shared vs Individually Mapped Areas ({globalDateRangeDays}d)
            </h3>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {campusTotals.byBuilding.map((b) => {
              const sharedKwh = circuits
                .filter((c) => c.buildingId === b.buildingId && c.isSharedFeeder)
                .reduce(
                  (sum, c) =>
                    sum +
                    scopedReadings
                      .filter((r) => r.circuitId === c.id && r.energyKwh !== null)
                      .reduce((s, r) => s + (r.energyKwh ?? 0), 0),
                  0
                );
              const dedicatedKwh = Math.max(0, b.totalKwh - sharedKwh);
              return (
                <div
                  key={b.buildingId}
                  className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-3 text-xs"
                >
                  <div className="font-semibold text-[var(--ww-text-primary)]">{b.buildingName}</div>
                  <div className="mt-2 flex justify-between">
                    <span className="text-[var(--ww-text-secondary)]">Dedicated</span>
                    <span className="font-mono font-medium tabular-nums text-[var(--ww-text-primary)]">
                      {dedicatedKwh.toFixed(0)} kWh
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-[var(--ww-text-secondary)]">Shared Feeder</span>
                    <span className="font-mono font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                      {sharedKwh.toFixed(0)} kWh
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </BentoCard>
      </DisclosureSection>
    </div>
  );
};
