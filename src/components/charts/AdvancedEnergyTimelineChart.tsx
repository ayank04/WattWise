import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type * as echarts from 'echarts';
import { Eye, Sparkles } from 'lucide-react';
import { useWattWise } from '../../store/WattWiseContext';
import { EChartsWrapper } from '../common/EChartsWrapper';
import { ChartCard } from './ChartCard';
import {
  aggregateMainMeterTimeline,
  filterReadings,
} from '../../services/readingService';
import { resolveTimetableState } from '../../services/contextService';

interface AdvancedEnergyTimelineChartProps {
  buildingId: string;
  onBuildingChange?: (buildingId: string) => void;
  circuitId: string;
  onCircuitChange?: (circuitId: string) => void;
  height?: number;
  allowCircuitSelect?: boolean;
}

type RangePreset = '1' | '3' | '7' | 'custom';
type MetricUnit = 'kW' | 'kWh';

export const AdvancedEnergyTimelineChart: React.FC<AdvancedEnergyTimelineChartProps> = ({
  buildingId,
  onBuildingChange,
  circuitId,
  onCircuitChange,
  height = 340,
  allowCircuitSelect = true,
}) => {
  const {
    buildings,
    circuits,
    readings,
    schedules,
    overrides,
    anomalies,
    globalDateRangeDays,
  } = useWattWise();
  const navigate = useNavigate();

  const [rangePreset, setRangePreset] = useState<RangePreset>(
    globalDateRangeDays === 1 ? '1' : globalDateRangeDays === 3 ? '3' : '7'
  );
  const [customStart, setCustomStart] = useState('2026-12-07');
  const [customEnd, setCustomEnd] = useState('2026-12-08');
  const [metricUnit, setMetricUnit] = useState<MetricUnit>('kW');

  // Series visibility toggles
  const [visibleSeries, setVisibleSeries] = useState({
    observed: true,
    baseline: true,
    exceedance: true,
    peak: true,
    scheduleBands: true,
    overrideBands: true,
    anomalyMarkers: true,
  });

  const availableCircuits = useMemo(
    () =>
      buildingId === 'ALL'
        ? circuits
        : circuits.filter((c) => c.buildingId === buildingId),
    [circuits, buildingId]
  );

  const effectiveCircuitId =
    circuitId !== 'MAIN' && availableCircuits.some((c) => c.id === circuitId)
      ? circuitId
      : 'MAIN';

  const scopedReadings = useMemo(() => {
    if (rangePreset === 'custom') {
      return filterReadings(readings, {
        buildingId: 'ALL',
        startDate: customStart,
        endDate: customEnd,
      });
    }
    return filterReadings(readings, {
      buildingId: 'ALL',
      dateRangeDays: Number(rangePreset),
    });
  }, [readings, rangePreset, customStart, customEnd]);

  // Build uniform 15-minute points for either Main Meter Aggregate or selected Circuit
  const seriesPoints = useMemo(() => {
    if (effectiveCircuitId === 'MAIN') {
      const agg = aggregateMainMeterTimeline(scopedReadings, buildingId);
      return agg.map((p) => ({
        timestamp: p.timestamp,
        observedKw: p.observedKw as number | null,
        expectedKw: p.expectedKw,
        observedKwh: Number((p.observedKw * 0.25).toFixed(3)) as number | null,
        expectedKwh: Number((p.expectedKw * 0.25).toFixed(3)),
        qualityFlag: p.hasMissingChannel ? 'PARTIAL' : 'VALID',
      }));
    }

    return scopedReadings
      .filter((r) => r.circuitId === effectiveCircuitId)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .map((r) => ({
        timestamp: r.timestamp,
        observedKw: r.activePowerKw,
        expectedKw: r.expectedBaselineKw,
        observedKwh: r.energyKwh,
        expectedKwh: Number((r.expectedBaselineKw * 0.25).toFixed(3)),
        qualityFlag: r.qualityFlag,
      }));
  }, [scopedReadings, buildingId, effectiveCircuitId]);

  const dateRangeLabel = useMemo(() => {
    if (seriesPoints.length === 0) return 'No intervals';
    const first = seriesPoints[0].timestamp.slice(0, 10);
    const last = seriesPoints[seriesPoints.length - 1].timestamp.slice(0, 10);
    return `${first} → ${last} IST`;
  }, [seriesPoints]);

  // Relevant anomalies inside the selected building/circuit & time window
  const scopedAnomalies = useMemo(() => {
    const startTs = seriesPoints[0]?.timestamp ?? '';
    const endTs = seriesPoints[seriesPoints.length - 1]?.timestamp ?? '';
    return anomalies.filter((a) => {
      if (buildingId !== 'ALL' && a.buildingId !== buildingId) return false;
      if (effectiveCircuitId !== 'MAIN' && a.circuitId !== effectiveCircuitId) return false;
      if (startTs && a.detectionTimestamp < startTs) return false;
      if (endTs && a.timeWindowStart > endTs) return false;
      return true;
    });
  }, [anomalies, buildingId, effectiveCircuitId, seriesPoints]);

  const option = useMemo<echarts.EChartsOption>(() => {
    const labels = seriesPoints.map((p) => p.timestamp.slice(5, 16).replace('T', ' '));
    const tsToLabel = new Map<string, string>();
    seriesPoints.forEach((p, idx) => tsToLabel.set(p.timestamp, labels[idx]));

    const obsValues = seriesPoints.map((p) =>
      metricUnit === 'kW' ? p.observedKw : p.observedKwh
    );
    const baseValues = seriesPoints.map((p) =>
      metricUnit === 'kW' ? p.expectedKw : p.expectedKwh
    );
    // Exceedance gap above baseline
    const exceedanceTopValues = seriesPoints.map((_, idx) => {
      const obs = obsValues[idx];
      const base = baseValues[idx];
      if (obs === null || obs <= base) return null;
      return obs;
    });

    // Peak point
    let peakIdx = -1;
    let peakVal = -Infinity;
    obsValues.forEach((v, idx) => {
      if (v !== null && v > peakVal) {
        peakVal = v;
        peakIdx = idx;
      }
    });

    // Timetable scheduled operating bands & approved override bands
    type MarkAreaItem = [
      { name?: string; xAxis: string; itemStyle?: { color: string } },
      { xAxis: string },
    ];
    const scheduleAreas: MarkAreaItem[] = [];
    const overrideAreas: MarkAreaItem[] = [];

    const targetBuildingName =
      buildingId === 'ALL'
        ? 'Academic Block'
        : buildings.find((b) => b.id === buildingId)?.name ?? 'Academic Block';

    if (visibleSeries.scheduleBands || visibleSeries.overrideBands) {
      let curState: string | null = null;
      let runStartLabel: string | null = null;
      let lastLabel: string | null = null;

      const flushBand = () => {
        if (!curState || !runStartLabel || !lastLabel) return;
        if (curState === 'Scheduled Active' && visibleSeries.scheduleBands) {
          scheduleAreas.push([
            { name: 'Scheduled', xAxis: runStartLabel, itemStyle: { color: 'rgba(13, 148, 136, 0.08)' } },
            { xAxis: lastLabel },
          ]);
        } else if (curState === 'Approved Override' && visibleSeries.overrideBands) {
          overrideAreas.push([
            { name: 'Approved Override', xAxis: runStartLabel, itemStyle: { color: 'rgba(37, 99, 235, 0.13)' } },
            { xAxis: lastLabel },
          ]);
        }
      };

      seriesPoints.forEach((p, idx) => {
        const st = resolveTimetableState(targetBuildingName, p.timestamp, schedules, overrides);
        const lbl = labels[idx];
        if (st !== curState) {
          flushBand();
          curState = st;
          runStartLabel = lbl;
        }
        lastLabel = lbl;
      });
      flushBand();
    }

    // Anomaly scatter markers at actual timestamps (clickable!)
    const anomalyScatterData = visibleSeries.anomalyMarkers
      ? scopedAnomalies
          .map((a) => {
            // Find nearest point timestamp in seriesPoints
            const matchIdx = seriesPoints.findIndex(
              (p) => p.timestamp >= a.timeWindowStart && p.timestamp <= a.timeWindowEnd
            );
            const fallbackIdx =
              matchIdx >= 0
                ? matchIdx
                : seriesPoints.findIndex((p) => p.timestamp >= a.detectionTimestamp);
            if (fallbackIdx < 0) return null;
            const yVal =
              obsValues[fallbackIdx] ??
              baseValues[fallbackIdx] ??
              (metricUnit === 'kW' ? a.observedDemandKw : Number((a.observedDemandKw * 0.25).toFixed(2)));
            return {
              name: a.title,
              value: [labels[fallbackIdx], yVal],
              anomalyId: a.id,
              anomalyCategory: a.category,
              anomalySeverity: a.severity,
              itemStyle: {
                color:
                  a.severity === 'Critical'
                    ? '#dc2626'
                    : a.severity === 'High'
                      ? '#ea580c'
                      : '#d97706',
                borderColor: '#ffffff',
                borderWidth: 1.5,
              },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const unitLabel = metricUnit === 'kW' ? 'kW' : 'kWh / 15-min';

    const series: echarts.SeriesOption[] = [];

    if (visibleSeries.observed) {
      series.push({
        name: `Observed (${metricUnit})`,
        type: 'line',
        smooth: 0.28,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2.4, color: '#0D9488' },
        itemStyle: { color: '#0D9488' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(13, 148, 136, 0.18)' },
              { offset: 1, color: 'rgba(13, 148, 136, 0.01)' },
            ],
          },
        },
        markArea: {
          silent: true,
          label: { fontSize: 9, color: '#475569', position: 'insideTopLeft' },
          data: [...scheduleAreas, ...overrideAreas],
        },
        markPoint:
          visibleSeries.peak && peakIdx >= 0
            ? {
                symbolSize: 44,
                itemStyle: { color: '#101C2C' },
                label: { fontSize: 9, fontWeight: 600, color: '#ffffff' },
                data: [
                  {
                    name: 'Peak',
                    coord: [labels[peakIdx], peakVal],
                    value: `Peak ${peakVal}`,
                  },
                ],
              }
            : undefined,
        data: obsValues,
      });
    }

    if (visibleSeries.baseline) {
      series.push({
        name: `Expected Baseline (${metricUnit})`,
        type: 'line',
        smooth: 0.25,
        showSymbol: false,
        lineStyle: { width: 1.6, type: 'dashed', color: '#64748b' },
        itemStyle: { color: '#64748b' },
        data: baseValues,
      });
    }

    if (visibleSeries.exceedance) {
      series.push({
        name: `Above Baseline (${metricUnit})`,
        type: 'line',
        smooth: 0.25,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 0 },
        areaStyle: { color: 'rgba(234, 88, 12, 0.16)' },
        itemStyle: { color: '#ea580c' },
        data: exceedanceTopValues,
      });
    }

    if (visibleSeries.anomalyMarkers) {
      series.push({
        name: 'Anomaly Markers (Click to Inspect)',
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: 13,
        z: 10,
        data: anomalyScatterData,
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (list.length === 0) return '';
          const tsLabel = (list[0] as { axisValueLabel?: string }).axisValueLabel ?? '';
          const lines = list
            .filter((item: { seriesName?: string }) => !item.seriesName?.startsWith('Above Baseline'))
            .map((item: { seriesName?: string; value?: unknown; marker?: string; data?: { anomalyCategory?: string; anomalySeverity?: string } }) => {
              if (item.seriesName?.startsWith('Anomaly Markers')) {
                return `${item.marker ?? ''} <strong>${item.data?.anomalyCategory}</strong> (${item.data?.anomalySeverity}) — Click marker to investigate`;
              }
              const val = item.value;
              const formatted =
                val === null || val === undefined
                  ? '<span style="color:#dc2626">MISSING (null)</span>'
                  : `<strong>${val} ${metricUnit}</strong>`;
              return `${item.marker ?? ''} ${item.seriesName}: ${formatted}`;
            })
            .join('<br/>');
          return `<div style="font-size:11px"><div style="margin-bottom:4px;font-weight:600">${tsLabel} IST</div>${lines}</div>`;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 28,
        textStyle: { fontSize: 11, color: '#334155' },
      },
      grid: { left: 12, right: 20, top: 44, bottom: 84, containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      yAxis: {
        type: 'value',
        name: unitLabel,
        min: 0,
        nameTextStyle: { fontSize: 10, color: '#64748b' },
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        { type: 'slider', bottom: 2, height: 18, borderColor: '#cbd5e1' },
      ],
      series,
    };
  }, [
    seriesPoints,
    metricUnit,
    visibleSeries,
    buildingId,
    buildings,
    schedules,
    overrides,
    scopedAnomalies,
  ]);

  const handleElementClick = (params: echarts.ECElementEvent) => {
    const dataObj = params.data as { anomalyId?: string } | undefined;
    if (dataObj?.anomalyId) {
      navigate(`/anomalies?id=${encodeURIComponent(dataObj.anomalyId)}`);
    }
  };

  const toggleSeries = (key: keyof typeof visibleSeries) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const inspectClassroomScenario = () => {
    onBuildingChange?.('BLD-ACA');
    onCircuitChange?.('CIR-ACA-01');
    setMetricUnit('kW');
    setRangePreset('custom');
    setCustomStart('2026-12-08');
    setCustomEnd('2026-12-08');
  };

  return (
    <ChartCard
      title="Interactive Energy &amp; Demand Timeline"
      subtitle="Observed load vs expected baseline, shaded timetable &amp; override windows, exceedance shading, and clickable anomaly markers."
      unit={metricUnit === 'kW' ? 'kW (Power)' : 'kWh (Energy)'}
      dateRangeLabel={dateRangeLabel}
      status="SIMULATED"
      exportFileName={`wattwise_timeline_${metricUnit}`}
      showResetZoom
      controlsSlot={
        <div className="space-y-2.5 text-xs">
          {/* Primary Toolbar: Range, Metric Unit, Building, Circuit, Classroom Scenario */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/70 p-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Power (kW) vs Energy (kWh) strict toggle */}
              <div className="inline-flex rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] p-0.5">
                {(['kW', 'kWh'] as MetricUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setMetricUnit(u)}
                    className={`rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                      metricUnit === u
                        ? 'bg-[#0D9488] text-white shadow-2xs'
                        : 'text-[var(--ww-text-secondary)] hover:text-[var(--ww-text-primary)]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>

              {/* Range presets */}
              <div className="inline-flex rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] p-0.5">
                {(
                  [
                    { id: '1', label: 'Daily (24h)' },
                    { id: '3', label: '3 Days' },
                    { id: '7', label: 'Weekly (7d)' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRangePreset(r.id)}
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      rangePreset === r.id
                        ? 'bg-[#0D9488] text-white shadow-2xs'
                        : 'text-[var(--ww-text-secondary)] hover:text-[var(--ww-text-primary)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              {rangePreset === 'custom' && (
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    aria-label="Custom start date"
                    className="rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2 py-0.5 text-[var(--ww-text-primary)]"
                  />
                  <span>–</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    aria-label="Custom end date"
                    className="rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2 py-0.5 text-[var(--ww-text-primary)]"
                  />
                </div>
              )}

              {onBuildingChange && (
                <select
                  value={buildingId}
                  onChange={(e) => onBuildingChange(e.target.value)}
                  aria-label="Chart building filter"
                  className="rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ww-text-primary)]"
                >
                  <option value="ALL">Entire Campus</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}

              {allowCircuitSelect && onCircuitChange && (
                <select
                  value={effectiveCircuitId}
                  onChange={(e) => onCircuitChange(e.target.value)}
                  aria-label="Chart circuit filter"
                  className="rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ww-text-primary)]"
                >
                  <option value="MAIN">Main Meter Aggregate</option>
                  {availableCircuits.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.channelId})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {onCircuitChange && (
              <button
                type="button"
                onClick={inspectClassroomScenario}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
              >
                <Sparkles className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                Inspect 1.8 kW vs 0.3 kW Classroom Case
              </button>
            )}
          </div>

          {/* Series Visibility Toggles */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="mr-1 inline-flex items-center gap-1 font-medium text-[var(--ww-text-secondary)]">
              <Eye className="h-3 w-3" /> Layers:
            </span>
            {(
              [
                { key: 'observed', label: 'Observed' },
                { key: 'baseline', label: 'Expected Baseline' },
                { key: 'exceedance', label: 'Exceedance Shading' },
                { key: 'peak', label: 'Peak Marker' },
                { key: 'scheduleBands', label: 'Timetable Bands' },
                { key: 'overrideBands', label: 'Override Bands' },
                { key: 'anomalyMarkers', label: `Anomaly Markers (${scopedAnomalies.length})` },
              ] as const
            ).map((t) => {
              const active = visibleSeries[t.key];
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => toggleSeries(t.key)}
                  aria-pressed={active}
                  className={`rounded-full border px-2.5 py-0.5 font-medium transition-colors ${
                    active
                      ? 'border-teal-500/40 bg-teal-500/12 text-teal-800 dark:border-teal-400/35 dark:bg-teal-500/20 dark:text-teal-200'
                      : 'border-[var(--ww-border)] bg-[var(--ww-surface)] text-[var(--ww-text-secondary)] hover:bg-[var(--ww-surface-elevated)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      {(bindChart) => (
        <EChartsWrapper
          option={option}
          height={height}
          onChartReady={bindChart}
          onElementClick={handleElementClick}
        />
      )}
    </ChartCard>
  );
};
