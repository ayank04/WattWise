import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type * as echarts from 'echarts';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Cpu,
  Filter,
  HelpCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { KpiCard } from '../components/common/KpiCard';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EmptyState } from '../components/common/EmptyState';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { IncidentEvidenceTimeline } from '../components/anomalies/IncidentEvidenceTimeline';
import {
  HealthBadge,
  SeverityBadge,
} from '../components/common/StatusBadge';
import { RECOMMENDED_CORRECTIVE_ACTIONS } from '../services/actionService';
import { buildStructuredInvestigationBrief } from '../services/explanationService';
import type {
  ActionDisposition,
  AnomalyCategory,
  AnomalyReviewStatus,
  AnomalySeverity,
} from '../types/domain';

const ALL_CATEGORIES: AnomalyCategory[] = [
  'After-hours persistence',
  'Unoccupied-area demand',
  'Unexpected demand spikes',
  'Continuous base-load drift',
  'Schedule mismatch',
  'Data-health anomalies',
];

const ALL_STATUSES: AnomalyReviewStatus[] = [
  'Unreviewed',
  'Under Review',
  'Reviewed',
  'Action Linked',
  'Dismissed',
];

const SEV_RANK: Record<AnomalySeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const AnomalyDetectionPage: React.FC = () => {
  const {
    anomalies,
    buildings,
    readings,
    schedules,
    overrides,
    actions,
    verifications,
    tariff,
    emissionFactor,
    reviewAnomaly,
    createAction,
    permissions,
    globalBuildingId,
    setGlobalBuildingId,
  } = useWattWise();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deepLinkedId = searchParams.get('id');

  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [showAllAnomalies, setShowAllAnomalies] = useState<boolean>(false);

  const [selectedAnomalyId, setSelectedAnomalyId] = useState<string>(
    deepLinkedId || ''
  );

  // Assignment form state
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [disposition, setDisposition] = useState<ActionDisposition>('Valid issue');
  const [dispositionReason, setDispositionReason] = useState(
    'Confirmed unscheduled draw outside operating timetable.'
  );
  const [recommendedAction, setRecommendedAction] = useState(
    RECOMMENDED_CORRECTIVE_ACTIONS[0]
  );
  const [owner, setOwner] = useState('Ramesh S. (Electrical Supervisor)');
  const [actionNotes, setActionNotes] = useState('');

  useEffect(() => {
    if (deepLinkedId && anomalies.some((a) => a.id === deepLinkedId)) {
      setSelectedAnomalyId(deepLinkedId);
    }
  }, [deepLinkedId, anomalies]);

  // Compact top summary counts scoped by building
  const buildingScopedAnomalies = useMemo(
    () =>
      globalBuildingId === 'ALL'
        ? anomalies
        : anomalies.filter((a) => a.buildingId === globalBuildingId),
    [anomalies, globalBuildingId]
  );

  const summaryCounts = useMemo(() => {
    const critical = buildingScopedAnomalies.filter((a) => a.severity === 'Critical').length;
    const high = buildingScopedAnomalies.filter((a) => a.severity === 'High').length;
    const other = buildingScopedAnomalies.filter(
      (a) => a.severity === 'Medium' || a.severity === 'Low'
    ).length;
    const openTotal = buildingScopedAnomalies.filter(
      (a) => a.reviewStatus === 'Unreviewed' || a.reviewStatus === 'Under Review'
    ).length;
    return { critical, high, other, openTotal };
  }, [buildingScopedAnomalies]);

  const uniqueDates = useMemo(
    () =>
      Array.from(new Set(anomalies.map((a) => a.detectionTimestamp.slice(0, 10))))
        .sort()
        .reverse(),
    [anomalies]
  );

  const filteredAnomalies = useMemo(() => {
    return anomalies
      .filter((a) => {
        if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
        if (globalBuildingId !== 'ALL' && a.buildingId !== globalBuildingId) return false;
        if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL' && a.reviewStatus !== statusFilter) return false;
        if (dateFilter !== 'ALL' && !a.detectionTimestamp.startsWith(dateFilter)) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            a.id.toLowerCase().includes(q) ||
            a.buildingName.toLowerCase().includes(q) ||
            a.circuitName.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q) ||
            a.title.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          SEV_RANK[b.severity] - SEV_RANK[a.severity] ||
          b.estimatedExcessKwh - a.estimatedExcessKwh
      );
  }, [
    anomalies,
    severityFilter,
    globalBuildingId,
    categoryFilter,
    statusFilter,
    dateFilter,
    searchQuery,
  ]);

  const hasNarrowFilter =
    severityFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    dateFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  // Prioritised list shows Critical/High first (up to 6) unless user clicks Show All or filters
  const displayedAnomalies = useMemo(() => {
    if (showAllAnomalies || hasNarrowFilter || filteredAnomalies.length <= 6) {
      return filteredAnomalies;
    }
    const urgent = filteredAnomalies.filter(
      (a) => a.severity === 'Critical' || a.severity === 'High'
    );
    const list =
      urgent.length >= 4
        ? urgent.slice(0, 6)
        : filteredAnomalies.slice(0, 6);
    if (
      selectedAnomalyId &&
      !list.some((a) => a.id === selectedAnomalyId)
    ) {
      const target = filteredAnomalies.find((a) => a.id === selectedAnomalyId);
      if (target) return [target, ...list.slice(0, 5)];
    }
    return list;
  }, [filteredAnomalies, showAllAnomalies, hasNarrowFilter, selectedAnomalyId]);

  const selectedAnomaly =
    filteredAnomalies.find((a) => a.id === selectedAnomalyId) ??
    displayedAnomalies[0] ??
    filteredAnomalies[0] ??
    null;

  const linkedAction = selectedAnomaly
    ? actions.find((act) => act.anomalyId === selectedAnomaly.id)
    : undefined;

  const linkedVerification = linkedAction
    ? verifications.find((v) => v.actionId === linkedAction.id)
    : undefined;

  const anomalyDate = selectedAnomaly?.timeWindowStart.slice(0, 10) ?? '';
  const matchingSchedules = useMemo(() => {
    if (!selectedAnomaly) return [];
    return schedules.filter(
      (s) => s.building === selectedAnomaly.buildingName && s.date === anomalyDate
    );
  }, [selectedAnomaly, schedules, anomalyDate]);

  const matchingOverrides = useMemo(() => {
    if (!selectedAnomaly) return [];
    return overrides.filter(
      (o) =>
        o.building === selectedAnomaly.buildingName &&
        o.date === anomalyDate &&
        o.status === 'Approved'
    );
  }, [selectedAnomaly, overrides, anomalyDate]);

  const anomalyTimelineReadings = useMemo(() => {
    if (!selectedAnomaly) return [];
    return readings
      .filter(
        (r) =>
          r.circuitId === selectedAnomaly.circuitId &&
          r.timestamp.startsWith(anomalyDate)
      )
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }, [selectedAnomaly, readings, anomalyDate]);

  const anomalyTimelineOption = useMemo<echarts.EChartsOption>(() => {
    if (!selectedAnomaly) return {};
    const labels = anomalyTimelineReadings.map((r) => r.timestamp.slice(11, 16));
    const obs = anomalyTimelineReadings.map((r) =>
      r.qualityFlag === 'MISSING' || r.qualityFlag === 'STALE' || r.qualityFlag === 'GATEWAY_DISCONNECTED'
        ? null
        : r.activePowerKw
    );
    const exp = anomalyTimelineReadings.map((r) => r.expectedBaselineKw);
    const missingMarkers = anomalyTimelineReadings
      .map((r, idx) => {
        if (
          r.qualityFlag === 'MISSING' ||
          r.qualityFlag === 'STALE' ||
          r.qualityFlag === 'GATEWAY_DISCONNECTED'
        ) {
          return {
            name: r.qualityFlag,
            value: [labels[idx], r.expectedBaselineKw],
          };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const winStartHm = selectedAnomaly.timeWindowStart.slice(11, 16);
    const winEndHm = selectedAnomaly.timeWindowEnd.slice(11, 16);

    const markAreas: Array<
      [{ name?: string; xAxis: string; itemStyle?: { color: string } }, { xAxis: string }]
    > = [];
    if (labels.includes(winStartHm)) {
      markAreas.push([
        {
          name: 'Anomaly Window',
          xAxis: winStartHm,
          itemStyle: { color: 'rgba(234, 88, 12, 0.18)' },
        },
        { xAxis: labels.includes(winEndHm) ? winEndHm : winStartHm },
      ]);
    }

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (list.length === 0) return '';
          const t = (list[0] as { axisValueLabel?: string }).axisValueLabel ?? '';
          const rows = list
            .map((p: { seriesName?: string; value?: unknown; marker?: string }) => {
              if (p.seriesName === 'Missing / Stale Telemetry') {
                return `${p.marker ?? ''} <strong style="color:#dc2626">MISSING / STALE (null, ≠ 0 kW)</strong>`;
              }
              const valStr =
                p.value === null || p.value === undefined
                  ? '<span style="color:#dc2626">MISSING (null)</span>'
                  : `<strong>${p.value} kW</strong>`;
              return `${p.marker ?? ''} ${p.seriesName}: ${valStr}`;
            })
            .join('<br/>');
          return `<div style="font-size:11px"><div style="font-weight:600;margin-bottom:3px">${t} IST</div>${rows}</div>`;
        },
      },
      legend: {
        data: ['Observed (kW)', 'Expected Baseline (kW)', 'Missing / Stale Telemetry'],
        bottom: 0,
        textStyle: { fontSize: 10 },
      },
      grid: { left: 46, right: 14, top: 22, bottom: 40 },
      xAxis: { type: 'category', data: labels, axisLabel: { fontSize: 10, color: '#64748b' } },
      yAxis: {
        type: 'value',
        name: 'kW',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: 'Observed (kW)',
          type: 'line',
          smooth: 0.2,
          showSymbol: false,
          connectNulls: false,
          lineStyle: { width: 2.2, color: '#0f766e' },
          markArea: {
            silent: true,
            label: { fontSize: 9, color: '#c2410c', position: 'insideTop' },
            data: markAreas,
          },
          data: obs,
        },
        {
          name: 'Expected Baseline (kW)',
          type: 'line',
          smooth: 0.2,
          showSymbol: false,
          lineStyle: { width: 1.5, type: 'dashed', color: '#64748b' },
          data: exp,
        },
        {
          name: 'Missing / Stale Telemetry',
          type: 'scatter',
          symbol: 'triangle',
          symbolSize: 10,
          itemStyle: { color: '#dc2626' },
          data: missingMarkers,
        },
      ],
    };
  }, [selectedAnomaly, anomalyTimelineReadings]);

  const investigationBrief = useMemo(() => {
    if (!selectedAnomaly) return null;
    return buildStructuredInvestigationBrief(selectedAnomaly, tariff, emissionFactor);
  }, [selectedAnomaly, tariff, emissionFactor]);

  const handleQuickDisposition = (
    disp: ActionDisposition,
    reason: string,
    recAction: string
  ) => {
    if (!selectedAnomaly) return;
    if (linkedAction) {
      reviewAnomaly(selectedAnomaly, 'Reviewed', reason);
      return;
    }
    createAction({
      anomaly: selectedAnomaly,
      disposition: disp,
      dispositionReason: reason,
      recommendedAction: recAction,
      owner: 'Operations Desk (Triage)',
      notes: reason,
    });
  };

  const handleSubmitAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAnomaly) return;
    createAction({
      anomaly: selectedAnomaly,
      disposition,
      dispositionReason,
      recommendedAction,
      owner,
      notes: actionNotes,
    });
    setShowAssignForm(false);
    setActionNotes('');
  };

  const resetFilters = () => {
    setSeverityFilter('ALL');
    setGlobalBuildingId('ALL');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setDateFilter('ALL');
    setSearchQuery('');
  };

  const isDataHealth = selectedAnomaly?.category === 'Data-health anomalies';
  const hasApprovedOverride =
    selectedAnomaly?.timetableState === 'Approved Override' || matchingOverrides.length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unusual Consumption Investigation"
        breadcrumb={['WattWise Demo Campus', 'Intelligence', 'Anomaly Detection']}
        helpText="Answers what happened, why consumption was flagged against schedule expectations, and what the operator should check next."
        description="Investigate prioritised unusual consumption alerts, review operational context, and initiate corrective actions."
        status="SIMULATED"
        statusSuffix={`${filteredAnomalies.length} Alerts`}
      />

      {/* A. Compact Summary (3 KPIs) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          size="compact"
          label="Critical Alerts"
          value={summaryCounts.critical}
          subtext="Highest potential waste / urgency"
          status="DERIVED"
          accent={summaryCounts.critical > 0 ? 'red' : 'teal'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <KpiCard
          size="compact"
          label="High-Priority Alerts"
          value={summaryCounts.high}
          subtext="Significant load deviation"
          status="DERIVED"
          accent={summaryCounts.high > 0 ? 'orange' : 'teal'}
          icon={<Sparkles className="h-4 w-4" />}
        />
        <KpiCard
          size="compact"
          label="Other Alerts"
          value={summaryCounts.other}
          subtext={`${summaryCounts.openTotal} open across selection`}
          status="DERIVED"
          accent="teal"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Essential Filter Strip + Expandable Advanced Filters */}
      <div className="ww-card p-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search building, circuit, or alert…"
              aria-label="Search anomalies"
              className="w-full rounded-md border border-[#E4E9ED] bg-white pl-8 pr-2.5 py-1.5 text-xs text-[#17263D]"
            />
          </div>

          <select
            value={globalBuildingId}
            onChange={(e) => setGlobalBuildingId(e.target.value)}
            aria-label="Filter anomalies by building"
            className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17263D]"
          >
            <option value="ALL">Entire Campus (5 Blocks)</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAllAnomalies((v) => !v)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              showAllAnomalies
                ? 'border-[#087F78] bg-[#087F78]/10 text-[#087F78]'
                : 'border-[#E4E9ED] bg-[#F8FAFB] text-[#17263D] hover:bg-slate-100'
            }`}
          >
            {showAllAnomalies
              ? `Showing All (${filteredAnomalies.length})`
              : `Show All (${filteredAnomalies.length})`}
          </button>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((v) => !v)}
            aria-expanded={showAdvancedFilters}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-[#F8FAFB] px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-slate-100"
          >
            <Filter className="h-3.5 w-3.5 text-[#087F78]" />
            Advanced Filters
          </button>

          {hasNarrowFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#087F78] hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        {showAdvancedFilters && (
          <div className="space-y-3 border-t border-[#E4E9ED] dark:border-slate-800 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const count = anomalies.filter((a) => a.category === cat).length;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(active ? 'ALL' : cat)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#087F78] bg-[#087F78] text-white'
                        : 'border-[#E4E9ED] bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="font-mono text-[10px] opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter anomalies by severity"
                className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs text-[#17263D]"
              >
                <option value="ALL">All Severities</option>
                {(['Critical', 'High', 'Medium', 'Low'] as AnomalySeverity[]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter anomalies by category"
                className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs text-[#17263D]"
              >
                <option value="ALL">All 6 Categories</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter anomalies by review status"
                className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs text-[#17263D]"
              >
                <option value="ALL">All Review Statuses</option>
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter anomalies by date"
                className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 font-mono text-xs text-[#17263D]"
              >
                <option value="ALL">All Dates</option>
                {uniqueDates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Main Master-Detail Investigation Console */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* B. Prioritised Anomaly List (4 cols) */}
        <section
          aria-label="Prioritised Anomaly List"
          className="space-y-2.5 lg:col-span-4"
        >
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="font-semibold uppercase tracking-wider">
              {showAllAnomalies || hasNarrowFilter
                ? `Filtered Alerts (${displayedAnomalies.length})`
                : `Top Priority (${displayedAnomalies.length} of ${filteredAnomalies.length})`}
            </span>
            {!showAllAnomalies && filteredAnomalies.length > displayedAnomalies.length && (
              <button
                type="button"
                onClick={() => setShowAllAnomalies(true)}
                className="font-medium text-[#087F78] hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          <div className="max-h-[760px] space-y-2 overflow-y-auto pr-1">
            {displayedAnomalies.length === 0 ? (
              <EmptyState
                title="No matching anomalies"
                description="Reset filters to inspect campus alerts."
                action={
                  <button
                    onClick={resetFilters}
                    className="rounded-md bg-[#17263D] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Reset Filters
                  </button>
                }
              />
            ) : (
              displayedAnomalies.map((a) => {
                const isSelected = a.id === selectedAnomaly?.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => {
                      setSelectedAnomalyId(a.id);
                      setShowAssignForm(false);
                    }}
                    className={`ww-card w-full p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#087F78] bg-[#087F78]/[0.05] ring-2 ring-[#087F78]/20'
                        : 'hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {a.buildingName} · {a.circuitName}
                      </span>
                      <SeverityBadge severity={a.severity} />
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-[#17263D] dark:text-slate-100 leading-snug">
                      {a.title}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                        {a.category === 'Data-health anomalies'
                          ? `MISSING (${a.durationMinutes}m)`
                          : `${a.observedDemandKw} kW vs ${a.expectedBaselineKw} kW`}
                      </span>
                      <span className="text-slate-500">{a.reviewStatus}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* C & D. Selected Anomaly Brief + Operational Context + Collapsed Technical Details (8 cols) */}
        <section aria-label="Selected Anomaly Investigation" className="space-y-4 lg:col-span-8">
          {selectedAnomaly && investigationBrief ? (
            <>
              {/* C. Primary Judge-Friendly Investigation Brief */}
              <div className="ww-card p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E9ED] dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#087F78] dark:text-teal-400">
                        {selectedAnomaly.buildingName} · {selectedAnomaly.circuitName}
                      </span>
                      <SeverityBadge severity={selectedAnomaly.severity} />
                      {hasApprovedOverride && (
                        <span className="rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-900">
                          Approved Override Present
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-lg font-semibold text-[#17263D] dark:text-slate-100">
                      {selectedAnomaly.title}
                    </h2>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Category: <strong className="text-slate-700 dark:text-slate-200">{selectedAnomaly.category}</strong> · Status:{' '}
                      <strong className="text-slate-700 dark:text-slate-200">{selectedAnomaly.reviewStatus}</strong> · Window:{' '}
                      <span className="font-mono">
                        {anomalyDate} {selectedAnomaly.timeWindowStart.slice(11, 16)}–{selectedAnomaly.timeWindowEnd.slice(11, 16)} IST
                      </span>
                    </div>
                  </div>
                </div>

                {/* Observed vs Expected Comparison Strip */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3.5">
                    <div className="ww-label text-[10px]">Observed Load</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#17263D] dark:text-slate-100">
                      {isDataHealth ? (
                        <span className="text-red-600">MISSING (null ≠ 0)</span>
                      ) : (
                        `${selectedAnomaly.observedDemandKw} kW`
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3.5">
                    <div className="ww-label text-[10px]">Expected Energy Use</div>
                    <div className="mt-1 font-mono text-lg font-bold text-slate-700 dark:text-slate-200">
                      {selectedAnomaly.expectedBaselineKw} kW
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-3.5">
                    <div className="ww-label text-[10px]">Estimated Impact</div>
                    <div className="mt-1 font-mono text-lg font-bold text-amber-700 dark:text-amber-400">
                      {isDataHealth
                        ? `${selectedAnomaly.durationMinutes} min gap`
                        : `+${selectedAnomaly.estimatedExcessKwh} kWh`}
                    </div>
                  </div>
                </div>

                {/* Three Key Questions + D. Operational Context */}
                <div className="space-y-3 text-xs">
                  <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5">
                    <div className="font-semibold text-[#17263D] dark:text-slate-100">
                      1. What happened?
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                      {investigationBrief.whatHappened}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5 space-y-2">
                    <div className="font-semibold text-[#17263D] dark:text-slate-100">
                      2. Why was it detected?
                    </div>
                    <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                      {investigationBrief.whyFlagged}
                    </p>
                    {/* D. Compact Operational Context Summary */}
                    <div className="flex flex-wrap items-center gap-3 border-t border-[#E4E9ED] dark:border-slate-700 pt-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5 text-[#087F78]" />
                        <strong>Schedule:</strong> {selectedAnomaly.timetableState}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-500" />
                        <strong>Occupancy:</strong>{' '}
                        <span className="font-mono">{selectedAnomaly.occupancyState}</span>
                      </span>
                      {matchingOverrides.length > 0 && (
                        <span className="font-medium text-sky-700 dark:text-sky-300">
                          Override: {matchingOverrides[0].start_time}–{matchingOverrides[0].end_time}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-teal-200/80 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/30 p-3.5">
                    <div className="flex items-center gap-1.5 font-semibold text-teal-950 dark:text-teal-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#087F78]" /> 3. What should happen next?
                    </div>
                    <p className="mt-1 leading-relaxed text-teal-900 dark:text-teal-300">
                      {investigationBrief.operatorChecks[0] ?? 'Inspect physical load state and initiate review.'}
                    </p>
                  </div>
                </div>

                {/* Human Triage & Action Controls */}
                <div className="border-t border-[#E4E9ED] dark:border-slate-800 pt-4">
                  {!permissions.canReviewAnomalies && (
                    <div className="mb-2.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                      Role <strong>Viewer</strong> is read-only. Switch role in header to triage or assign.
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() =>
                          reviewAnomaly(
                            selectedAnomaly,
                            'Under Review',
                            'Accepted for investigation'
                          )
                        }
                        disabled={!permissions.canReviewAnomalies}
                        className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 font-medium text-[#17263D] hover:bg-slate-50 disabled:opacity-40"
                      >
                        Accept for Investigation
                      </button>
                      <button
                        onClick={() =>
                          handleQuickDisposition(
                            'Legitimate operation',
                            'Confirmed legitimate campus operation during investigation.',
                            'Update timetable / override record if recurring'
                          )
                        }
                        disabled={!permissions.canCreateActions}
                        className="rounded-md border border-teal-300 bg-teal-50 px-2.5 py-1.5 font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-40"
                      >
                        Mark as Legitimate
                      </button>
                      <button
                        onClick={() =>
                          reviewAnomaly(selectedAnomaly, 'Dismissed', 'Dismissed during triage')
                        }
                        disabled={!permissions.canReviewAnomalies}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <XCircle className="h-3 w-3" /> Dismiss
                      </button>
                      <button
                        onClick={() =>
                          handleQuickDisposition(
                            'Needs more information',
                            'Requires field confirmation of room occupancy or circuit breaker state.',
                            'Verify physical space status and circuit mapping'
                          )
                        }
                        disabled={!permissions.canCreateActions}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                      >
                        <HelpCircle className="h-3 w-3" /> Request Info
                      </button>
                      {!linkedAction && (
                        <button
                          onClick={() => setShowAssignForm((v) => !v)}
                          disabled={!permissions.canCreateActions}
                          className="inline-flex items-center gap-1 rounded-md bg-[#17263D] px-2.5 py-1.5 font-medium text-white hover:bg-[#213554] disabled:opacity-40"
                        >
                          <UserCheck className="h-3 w-3 text-teal-300" /> Assign Operator
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => navigate('/actions')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#087F78] px-3.5 py-1.5 font-semibold text-white hover:bg-[#066963]"
                    >
                      <ClipboardList className="h-3.5 w-3.5" /> Open Action Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {showAssignForm && !linkedAction && (
                    <form
                      onSubmit={handleSubmitAssign}
                      className="mt-4 space-y-2.5 rounded-md border border-teal-200 bg-teal-50/40 p-3.5 text-xs"
                    >
                      <div className="font-semibold text-slate-900">
                        Assign Corrective Action (Human-in-the-Loop)
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-slate-600">Disposition</label>
                          <select
                            value={disposition}
                            onChange={(e) => setDisposition(e.target.value as ActionDisposition)}
                            className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                          >
                            <option value="Valid issue">Valid issue</option>
                            <option value="Legitimate operation">Legitimate operation</option>
                            <option value="False alert">False alert</option>
                            <option value="Needs more information">Needs more information</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-slate-600">Action Owner</label>
                          <input
                            type="text"
                            required
                            value={owner}
                            onChange={(e) => setOwner(e.target.value)}
                            className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-600">Recommended Action</label>
                        <select
                          value={recommendedAction}
                          onChange={(e) => setRecommendedAction(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                        >
                          {RECOMMENDED_CORRECTIVE_ACTIONS.map((act) => (
                            <option key={act} value={act}>
                              {act}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-600">Reason</label>
                        <input
                          type="text"
                          required
                          value={dispositionReason}
                          onChange={(e) => setDispositionReason(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAssignForm(false)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded bg-[#087F78] px-3 py-1 font-medium text-white"
                        >
                          Create &amp; Assign
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Collapsed Technical Section 1: Telemetry Timeline */}
              <DisclosureSection
                title="Telemetry Timeline (24h Circuit Load Profile)"
                subtitle={`Observed vs expected demand on ${selectedAnomaly.circuitName} (${anomalyDate} IST)`}
                badge="Chart (kW)"
                toggleLabel={{ closed: 'Show Timeline', open: 'Hide Timeline' }}
                defaultOpen={false}
              >
                <ChartCard
                  title={`Circuit Timeline — ${selectedAnomaly.circuitName}`}
                  subtitle="Red triangles mark MISSING/STALE telemetry (never coerced to zero)"
                  unit="kW"
                  dateRangeLabel={`${anomalyDate} IST`}
                  status="SIMULATED"
                  exportFileName={`wattwise_${selectedAnomaly.id}_timeline`}
                >
                  {(bind) => (
                    <EChartsWrapper
                      option={anomalyTimelineOption}
                      height={225}
                      onChartReady={bind}
                    />
                  )}
                </ChartCard>
              </DisclosureSection>

              {/* Collapsed Technical Section 2: 7-Stage Evidence, Diagnostics & Detailed Metadata */}
              <DisclosureSection
                title="Technical Evidence, Diagnostics &amp; 7-Stage History"
                subtitle="Full supporting evidence, unknowns, meter/channel diagnostics, mapping confidence, and timetable log"
                badge={`${selectedAnomaly.id} · ${selectedAnomaly.confidenceScore}% Confidence`}
                toggleLabel={{ closed: 'Show Technical Details', open: 'Hide Details' }}
                defaultOpen={false}
              >
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-2.5">
                      <div className="inline-flex items-center gap-1 text-[10px] uppercase text-slate-500">
                        <Cpu className="h-3 w-3" /> Meter / Channel
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#17263D] dark:text-slate-100">
                        {selectedAnomaly.meterId}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {selectedAnomaly.channelId}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-2.5">
                      <div className="text-[10px] uppercase text-slate-500">Meter Health</div>
                      <div className="mt-1">
                        <HealthBadge status={selectedAnomaly.meterHealth} />
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-2.5">
                      <div className="inline-flex items-center gap-1 text-[10px] uppercase text-slate-500">
                        <ShieldCheck className="h-3 w-3" /> Area Mapping
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#17263D] dark:text-slate-100">
                        {selectedAnomaly.confidenceScore}%
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {selectedAnomaly.mappingStatus}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 p-2.5">
                      <div className="text-[10px] uppercase text-slate-500">Detection Time</div>
                      <div className="mt-1 font-mono font-semibold text-[#17263D] dark:text-slate-100">
                        {selectedAnomaly.detectionTimestamp.slice(0, 16).replace('T', ' ')}
                      </div>
                      <div className="text-[10px] text-slate-500">Duration: {selectedAnomaly.durationMinutes} min</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                    <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                      <div className="font-semibold text-[#17263D] dark:text-slate-100">
                        Supporting Evidence Checklist
                      </div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                        {investigationBrief.supportingEvidence.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/30 p-3">
                      <div className="font-semibold text-amber-950 dark:text-amber-200">
                        Remaining Unknowns &amp; Disclaimers
                      </div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-900 dark:text-amber-300">
                        {investigationBrief.stillUnknown.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                      <p className="mt-2 border-t border-amber-200/70 pt-1.5 text-[10px] text-amber-800 dark:text-amber-400">
                        {investigationBrief.disclaimer}
                      </p>
                    </div>
                  </div>

                  <IncidentEvidenceTimeline
                    anomaly={selectedAnomaly}
                    matchingSchedules={matchingSchedules}
                    matchingOverrides={matchingOverrides}
                    linkedAction={linkedAction}
                    linkedVerification={linkedVerification}
                  />
                </div>
              </DisclosureSection>
            </>
          ) : (
            <EmptyState
              title="No Anomaly Selected"
              description="Select an alert from the prioritised list on the left to inspect its brief."
            />
          )}
        </section>
      </div>
    </div>
  );
};
