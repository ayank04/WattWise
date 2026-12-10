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
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EmptyState } from '../components/common/EmptyState';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { IncidentEvidenceTimeline } from '../components/anomalies/IncidentEvidenceTimeline';
import {
  DataStatusBadge,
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
  const [selectedAnomalyId, setSelectedAnomalyId] = useState<string>(
    deepLinkedId || anomalies[0]?.id || ''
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

  const uniqueDates = useMemo(
    () =>
      Array.from(new Set(anomalies.map((a) => a.detectionTimestamp.slice(0, 10))))
        .sort()
        .reverse(),
    [anomalies]
  );

  const filteredAnomalies = useMemo(
    () =>
      anomalies.filter((a) => {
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
      }),
    [
      anomalies,
      severityFilter,
      globalBuildingId,
      categoryFilter,
      statusFilter,
      dateFilter,
      searchQuery,
    ]
  );

  const selectedAnomaly =
    filteredAnomalies.find((a) => a.id === selectedAnomalyId) ??
    filteredAnomalies[0] ??
    null;

  const linkedAction = selectedAnomaly
    ? actions.find((act) => act.anomalyId === selectedAnomaly.id)
    : undefined;

  const linkedVerification = linkedAction
    ? verifications.find((v) => v.actionId === linkedAction.id)
    : undefined;

  // Context matching schedules & overrides for the selected anomaly's building & date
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

  // Focused 24-hour energy timeline for selected anomaly (distinguishes MISSING/STALE from 0 kW)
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
    <div>
      <PageHeader
        title="Unusual Consumption Investigation"
        breadcrumb={['WattWise Demo Campus', 'Intelligence', 'Unusual Consumption']}
        helpText="Technical name: Anomaly Detection. Three-panel workspace comparing Observed Consumption against Expected Energy Use alongside timetable and occupancy evidence."
        description="Investigate unusual consumption (anomaly detection) by comparing observed load against Expected Energy Use and schedule evidence."
        status="SIMULATED"
        statusSuffix={`${filteredAnomalies.length} of ${anomalies.length} Alerts`}
      />

      {/* Category Filter Strip */}
      <div className="mb-4 flex flex-wrap gap-2">
        {ALL_CATEGORIES.map((cat) => {
          const count = anomalies.filter((a) => a.category === cat).length;
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              onClick={() => setCategoryFilter(active ? 'ALL' : cat)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{cat}</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.2 font-mono text-[10px]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top Filter Toolbar */}
      <div className="ww-card mb-5 grid grid-cols-1 gap-2.5 border-[#E4E9ED] bg-white p-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, circuit, block…"
            aria-label="Search anomalies"
            className="w-full rounded-md border border-[#E4E9ED] bg-white pl-8 pr-2.5 py-1.5 text-xs text-[#17263D]"
          />
        </div>
        <select
          value={globalBuildingId}
          onChange={(e) => setGlobalBuildingId(e.target.value)}
          aria-label="Filter anomalies by building"
          className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs text-[#17263D]"
        >
          <option value="ALL">Entire Campus</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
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

      {/* Three-Part Incident Investigation Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT PANEL: Anomaly Inbox */}
        <section
          aria-label="Anomaly Inbox"
          className="max-h-[920px] space-y-2 overflow-y-auto pr-1 lg:col-span-3"
        >
          {filteredAnomalies.length === 0 ? (
            <EmptyState
              title="No matching anomalies"
              description="Reset filters to view all detected campus incidents."
              action={
                <button
                  onClick={resetFilters}
                  className="rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            filteredAnomalies.map((a) => {
              const isSelected = a.id === selectedAnomaly?.id;
              return (
                  <button
                    key={a.id}
                    onClick={() => {
                      setSelectedAnomalyId(a.id);
                      setShowAssignForm(false);
                    }}
                    className={`ww-card w-full p-3 text-left transition-all ${
                      isSelected
                        ? 'border-[#087F78] bg-[#087F78]/[0.04] ring-2 ring-[#087F78]/20'
                        : 'border-[#E4E9ED] bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[10px] font-semibold text-slate-500 truncate">
                        {a.detectionTimestamp.slice(5, 16).replace('T', ' ')} IST
                      </span>
                      <SeverityBadge severity={a.severity} />
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#17263D] leading-snug">
                      {a.title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600">
                      {a.buildingName} · {a.circuitName}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px]">
                      <span className="rounded bg-[#F5F7F8] border border-[#E4E9ED] px-1.5 py-0.5 font-medium text-slate-700">
                        {a.reviewStatus}
                      </span>
                      <span className="font-mono font-semibold text-amber-700">
                        {a.category === 'Data-health anomalies'
                          ? `MISSING (${a.durationMinutes}m)`
                          : `${a.observedDemandKw} vs ${a.expectedBaselineKw} kW`}
                      </span>
                    </div>
                  </button>
              );
            })
          )}
        </section>

        {/* CENTRE PANEL: Selected Anomaly Details, Energy Timeline & 7-Stage Evidence */}
        <section aria-label="Selected Anomaly Evidence" className="space-y-4 lg:col-span-5">
          {selectedAnomaly ? (
            <>
              <div className="ww-card border-[#E4E9ED] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E9ED] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {selectedAnomaly.id}
                      </span>
                      <DataStatusBadge status={selectedAnomaly.sourceStatus} />
                      {hasApprovedOverride && (
                        <span className="rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-900">
                          Approved Override Present
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-slate-900">
                      {selectedAnomaly.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                        {selectedAnomaly.category}
                      </span>
                      <SeverityBadge severity={selectedAnomaly.severity} />
                      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700">
                        Confidence: {selectedAnomaly.confidenceScore}%
                      </span>
                      <HealthBadge status={selectedAnomaly.meterHealth} />
                    </div>
                  </div>
                </div>

                {/* Evidence Presentation Grid (11 Required Fields) */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">Detection Time</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                      {selectedAnomaly.detectionTimestamp.slice(0, 16).replace('T', ' ')} IST
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">Building &amp; Circuit</div>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      {selectedAnomaly.buildingName}
                    </div>
                    <div className="text-[11px] text-slate-600">{selectedAnomaly.circuitName}</div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">Meter &amp; Channel</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                      {selectedAnomaly.meterId}
                    </div>
                    <div className="font-mono text-[11px] text-slate-600">
                      {selectedAnomaly.channelId}
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">Duration &amp; Window</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                      {selectedAnomaly.durationMinutes} min
                    </div>
                    <div className="font-mono text-[11px] text-slate-600">
                      {selectedAnomaly.timeWindowStart.slice(11, 16)}–
                      {selectedAnomaly.timeWindowEnd.slice(11, 16)} IST
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">
                      Observed vs Expected kW
                    </div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                      {isDataHealth ? (
                        <span className="text-red-700">MISSING (null ≠ 0 kW)</span>
                      ) : (
                        `${selectedAnomaly.observedDemandKw} kW`
                      )}{' '}
                      <span className="text-slate-400">vs</span>{' '}
                      {selectedAnomaly.expectedBaselineKw} kW
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500">
                      Deviation &amp; Energy Diff
                    </div>
                    <div className="mt-0.5 font-mono font-semibold text-orange-700">
                      {isDataHealth
                        ? 'Telemetry Gap'
                        : `+${selectedAnomaly.deviationKw} kW (${selectedAnomaly.estimatedExcessKwh} kWh)`}
                    </div>
                  </div>
                </div>

                {/* Human Investigation Action Controls */}
                <div className="mt-4 border-t border-slate-200 pt-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Investigation &amp; Triage Actions
                  </div>
                  {!permissions.canReviewAnomalies && (
                    <div className="mb-2.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                      Role <strong>Viewer</strong> is read-only. Switch role in header to act.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button
                      onClick={() =>
                        reviewAnomaly(
                          selectedAnomaly,
                          'Under Review',
                          'Accepted for investigation'
                        )
                      }
                      disabled={!permissions.canReviewAnomalies}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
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
                      className="rounded border border-teal-300 bg-teal-50 px-2.5 py-1 font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-40"
                    >
                      Mark as Legitimate
                    </button>
                    <button
                      onClick={() =>
                        reviewAnomaly(selectedAnomaly, 'Dismissed', 'Dismissed during triage')
                      }
                      disabled={!permissions.canReviewAnomalies}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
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
                      className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                    >
                      <HelpCircle className="h-3 w-3" /> Request More Info
                    </button>
                    {!linkedAction && (
                      <button
                        onClick={() => setShowAssignForm((v) => !v)}
                        disabled={!permissions.canCreateActions}
                        className="inline-flex items-center gap-1 rounded bg-[#0B1E36] px-2.5 py-1 font-medium text-white hover:bg-slate-800 disabled:opacity-40"
                      >
                        <UserCheck className="h-3 w-3 text-teal-300" /> Assign to Operator
                      </button>
                    )}
                    <button
                      onClick={() => navigate('/actions')}
                      className="inline-flex items-center gap-1 rounded bg-teal-600 px-2.5 py-1 font-medium text-white hover:bg-teal-500"
                    >
                      <ClipboardList className="h-3 w-3" /> Open Action Workspace{' '}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Operator Assignment Form */}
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
                        className="rounded bg-teal-600 px-3 py-1 font-medium text-white"
                      >
                        Create &amp; Assign
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Focused Energy Timeline */}
              <ChartCard
                title={`Circuit Timeline — ${selectedAnomaly.circuitName}`}
                subtitle="Observed vs expected demand (red triangles indicate MISSING/STALE telemetry, never zero)"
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

              {/* Technical Evidence Timeline & Methodology (Progressive Disclosure) */}
              <DisclosureSection
                title="Technical Evidence Timeline &amp; Detection Details"
                subtitle="Full 7-stage investigation log, meter mapping confidence, and detection timestamps"
                badge="7 Stages"
                defaultOpen={false}
              >
                <IncidentEvidenceTimeline
                  anomaly={selectedAnomaly}
                  matchingSchedules={matchingSchedules}
                  matchingOverrides={matchingOverrides}
                  linkedAction={linkedAction}
                  linkedVerification={linkedVerification}
                />
              </DisclosureSection>
            </>
          ) : (
            <EmptyState
              title="No Anomaly Selected"
              description="Select an alert from the inbox on the left to begin investigation."
            />
          )}
        </section>

        {/* RIGHT PANEL: Operational Context & 5-Part AI Explanation */}
        <section aria-label="Operational Context and AI Brief" className="space-y-4 lg:col-span-4">
          {selectedAnomaly && (
            <>
              {/* Operational Context Card */}
              <div className="ww-card border-[#E4E9ED] bg-white p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-[#E4E9ED] pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Operational Context
                  </h3>
                  <DataStatusBadge status="SIMULATED" />
                </div>

                {/* Timetable & Approved Overrides */}
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <CalendarClock className="h-3.5 w-3.5 text-teal-600" /> Timetable State
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        hasApprovedOverride
                          ? 'bg-sky-100 text-sky-900'
                          : selectedAnomaly.timetableState === 'Unscheduled / After-Hours'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      {selectedAnomaly.timetableState}
                    </span>
                  </div>
                  {matchingOverrides.length > 0 ? (
                    <div className="mt-1.5 rounded border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] text-sky-900">
                      <strong>Approved Override:</strong> {matchingOverrides[0].start_time}–
                      {matchingOverrides[0].end_time} ({matchingOverrides[0].reason})
                    </div>
                  ) : matchingSchedules.length > 0 ? (
                    <div className="mt-1.5 text-[11px] text-slate-600">
                      {matchingSchedules.slice(0, 2).map((s) => (
                        <div key={s.id}>
                          • {s.start_time}–{s.end_time}: {s.room_or_area} ({s.session_type})
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 text-[11px] text-slate-500">
                      No scheduled classes or approved overrides on {anomalyDate}.
                    </div>
                  )}
                </div>

                {/* Occupancy Context */}
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Users className="h-3.5 w-3.5 text-slate-600" /> Occupancy Context
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Coarse privacy-preserving zone state
                    </div>
                  </div>
                  <span className="rounded bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-900">
                    {selectedAnomaly.occupancyState}
                  </span>
                </div>

                {/* Technical Meter Health & Mapping Confidence (Progressive Disclosure) */}
                <DisclosureSection
                  title="Connected Area Mapping &amp; Meter Health"
                  subtitle={`Meter: ${selectedAnomaly.meterId} · Confidence: ${selectedAnomaly.confidenceScore}%`}
                  defaultOpen={false}
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Cpu className="h-3 w-3" /> Meter Health
                      </div>
                      <div className="mt-1">
                        <HealthBadge status={selectedAnomaly.meterHealth} />
                      </div>
                    </div>
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500" title="Technical term: Circuit Mapping Confidence">
                        <ShieldCheck className="h-3 w-3" /> Area Mapping
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold text-slate-900">
                        {selectedAnomaly.confidenceScore}%
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {selectedAnomaly.mappingStatus}
                      </div>
                    </div>
                  </div>
                </DisclosureSection>
              </div>

              {/* 5-Question AI Explanation Panel */}
              {investigationBrief && (
                <div className="ww-card border-[#E4E9ED] bg-white p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[#E4E9ED] pb-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-[#087F78]" />
                      <h3 className="ww-label">
                        AI Investigation Brief
                      </h3>
                    </div>
                    <DataStatusBadge status="SIMULATED" labelSuffix="LOCAL FALLBACK" />
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">1. What happened?</div>
                    <p className="mt-0.5 text-slate-700 leading-relaxed">
                      {investigationBrief.whatHappened}
                    </p>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">2. Why was it flagged?</div>
                    <p className="mt-0.5 text-slate-700 leading-relaxed">
                      {investigationBrief.whyFlagged}
                    </p>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-900">
                      3. What supporting evidence exists?
                    </div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                      {investigationBrief.supportingEvidence.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-md border border-amber-200 bg-amber-50/60 p-2.5">
                    <div className="flex items-center gap-1 font-semibold text-amber-950">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> 4. What is still
                      unknown?
                    </div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-amber-900">
                      {investigationBrief.stillUnknown.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-md border border-teal-200 bg-teal-50/50 p-2.5">
                    <div className="flex items-center gap-1 font-semibold text-teal-950">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> 5. What should the
                      operator check?
                    </div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-teal-900">
                      {investigationBrief.operatorChecks.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                    {investigationBrief.disclaimer}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
