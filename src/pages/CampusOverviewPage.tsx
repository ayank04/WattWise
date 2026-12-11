import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Cpu,
  FlaskConical,
  IndianRupee,
  Leaf,
  Presentation,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import {
  AnimatedProgress,
  BentoCard,
  MetricCard,
  SectionHeader,
  SkeletonLoader,
} from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { DataStatusBadge, HealthBadge, SeverityBadge } from '../components/common/StatusBadge';
import {
  aggregateMainMeterTimeline,
  computeCampusTotals,
  filterReadings,
} from '../services/readingService';
import { calculateCostInr, formatInr } from '../services/financialService';
import { calculateCo2Kg } from '../services/carbonService';
import type { AnomalySeverity } from '../types/domain';
import type { EChartsOption } from 'echarts';

const Campus3DViewer = lazy(() =>
  import('../components/campus3d/Campus3DViewer').then((m) => ({ default: m.Campus3DViewer }))
);
const AdvancedEnergyTimelineChart = lazy(() =>
  import('../components/charts/AdvancedEnergyTimelineChart').then((m) => ({
    default: m.AdvancedEnergyTimelineChart,
  }))
);

const SEV_RANK: Record<AnomalySeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function BuildingThumbnail({ buildingId, active }: { buildingId: string; active: boolean }) {
  const accent = active ? 'var(--ww-accent)' : 'var(--ww-accent-secondary)';
  const stroke = 'var(--ww-text-primary)';
  const fillBg = 'var(--ww-surface)';
  // Clean architectural silhouette thumbnails reflecting each campus block's 3D form (illustrative)
  const renderShape = () => {
    switch (buildingId) {
      case 'BLD-ACA':
        return (
          <g stroke={stroke} strokeWidth="1.25" fill="none">
            <path d="M12 34 L12 14 L28 14 L28 20 L48 20 L48 12 L68 12 L68 34 Z" fill={fillBg} />
            <rect x="16" y="18" width="8" height="4" fill={accent} fillOpacity="0.26" stroke="none" />
            <rect x="52" y="16" width="12" height="5" fill={accent} fillOpacity="0.26" stroke="none" />
            <line x1="20" y1="26" x2="60" y2="26" strokeOpacity="0.35" />
          </g>
        );
      case 'BLD-BSN':
        return (
          <g stroke={stroke} strokeWidth="1.25" fill="none">
            <rect x="20" y="12" width="40" height="22" rx="1" fill={fillBg} />
            <path d="M32 12 L40 7 L48 12" stroke={accent} />
            <rect x="26" y="16" width="28" height="12" fill={accent} fillOpacity="0.22" stroke="none" />
          </g>
        );
      case 'BLD-CVR':
        return (
          <g stroke={stroke} strokeWidth="1.25" fill="none">
            <path d="M10 26 Q40 8 70 26 L70 34 Q40 18 10 34 Z" fill={fillBg} />
            <path d="M16 27 Q40 13 64 27" stroke={accent} strokeWidth="1.5" />
          </g>
        );
      case 'BLD-ARC':
        return (
          <g stroke={stroke} strokeWidth="1.25" fill="none">
            <path d="M12 22 L24 14 L24 22 L36 14 L36 22 L48 14 L48 22 L66 22 L66 34 L12 34 Z" fill={fillBg} />
            <line x1="16" y1="27" x2="62" y2="27" stroke={accent} strokeWidth="1.5" />
          </g>
        );
      default:
        return (
          <g stroke={stroke} strokeWidth="1.25" fill="none">
            <path d="M18 34 L18 19 Q40 7 62 19 L62 34 Z" fill={fillBg} />
            <rect x="25" y="22" width="30" height="6" fill={accent} fillOpacity="0.24" stroke="none" />
          </g>
        );
    }
  };
  return (
    <svg
      width="80"
      height="42"
      viewBox="0 0 80 42"
      aria-hidden="true"
      className="shrink-0 rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]"
    >
      {renderShape()}
    </svg>
  );
}

function BuildingMiniTrend({ points, stroke }: { points: number[]; stroke: string }) {
  if (points.length < 2) {
    return <span className="font-mono text-[10px] text-slate-400">—</span>;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(0.1, max - min);
  const coords = points
    .map((val, i) => {
      const x = (i / (points.length - 1)) * 84;
      const y = 20 - ((val - min) / span) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="84" height="24" viewBox="0 0 84 24" aria-hidden="true" className="shrink-0">
      <polyline
        points={coords}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const CampusOverviewPage: React.FC = () => {
  const {
    campus,
    buildings,
    circuits,
    readings,
    anomalies,
    ledger,
    gateways,
    meters,
    tariff,
    emissionFactor,
    dataQuality,
    globalBuildingId,
    setGlobalBuildingId,
    globalDateRangeDays,
    setGlobalDateRangeDays,
    setPresentationOpen,
    setPresentationStep,
  } = useWattWise();

  const navigate = useNavigate();
  const [overviewCircuitId, setOverviewCircuitId] = useState<string>('MAIN');

  const scopedReadings = useMemo(
    () =>
      filterReadings(readings, {
        buildingId: 'ALL',
        dateRangeDays: globalDateRangeDays,
      }),
    [readings, globalDateRangeDays]
  );

  const totals = useMemo(
    () => computeCampusTotals(scopedReadings, buildings, circuits, globalBuildingId),
    [scopedReadings, buildings, circuits, globalBuildingId]
  );

  const dateRangeLabel = useMemo(() => {
    if (scopedReadings.length === 0) return '7d Window';
    const first = scopedReadings[0].timestamp.slice(0, 10);
    const last = scopedReadings[scopedReadings.length - 1].timestamp.slice(0, 10);
    return `${first} → ${last} IST`;
  }, [scopedReadings]);

  const filteredAnomalies = useMemo(
    () =>
      anomalies.filter(
        (a) => globalBuildingId === 'ALL' || a.buildingId === globalBuildingId
      ),
    [anomalies, globalBuildingId]
  );

  const activeIssues = useMemo(
    () =>
      filteredAnomalies
        .filter((a) => a.reviewStatus === 'Unreviewed' || a.reviewStatus === 'Under Review')
        .sort(
          (a, b) =>
            SEV_RANK[b.severity] - SEV_RANK[a.severity] ||
            b.estimatedExcessKwh - a.estimatedExcessKwh
        ),
    [filteredAnomalies]
  );

  const filteredLedger = useMemo(
    () =>
      ledger.filter(
        (l) => globalBuildingId === 'ALL' || l.buildingId === globalBuildingId
      ),
    [ledger, globalBuildingId]
  );

  const potentialSavingsKwh = useMemo(
    () => Number(filteredLedger.reduce((s, l) => s + l.potentialKwh, 0).toFixed(1)),
    [filteredLedger]
  );

  const verifiedDemoSavingsKwh = useMemo(
    () => Number(filteredLedger.reduce((s, l) => s + l.verifiedDemoKwh, 0).toFixed(1)),
    [filteredLedger]
  );

  const indicativeSavingsCostInr = calculateCostInr(potentialSavingsKwh, tariff);
  const estimatedSavingsCo2Kg = calculateCo2Kg(potentialSavingsKwh, emissionFactor);

  // Per-building daily trend sparklines from shared readings (always showing all 5 buildings in Your Campus)
  const buildingCards = useMemo(() => {
    return buildings.map((b) => {
      const stat = totals.byBuilding.find((x) => x.buildingId === b.id);
      const bOpenIssues = anomalies.filter(
        (a) =>
          a.buildingId === b.id &&
          (a.reviewStatus === 'Unreviewed' || a.reviewStatus === 'Under Review')
      );
      const gw = gateways.find((g) => g.buildingId === b.id);
      const hasHigh = bOpenIssues.some((a) => a.severity === 'Critical' || a.severity === 'High');
      const statusLabel =
        gw?.heartbeatStatus === 'Offline'
          ? 'Offline'
          : hasHigh
            ? 'Critical'
            : bOpenIssues.length > 0 || gw?.heartbeatStatus === 'Warning'
              ? 'Warning'
              : 'Healthy';

      const tl = aggregateMainMeterTimeline(readings, b.id);
      const dayTotals = new Map<string, number>();
      tl.forEach((p) => {
        const d = p.timestamp.slice(0, 10);
        dayTotals.set(d, (dayTotals.get(d) ?? 0) + p.energyKwh);
      });
      const sparkPoints = Array.from(dayTotals.values()).map((v) => Number(v.toFixed(1)));

      return {
        building: b,
        totalKwh: stat?.totalKwh ?? 0,
        expectedKwh: stat?.expectedKwh ?? 0,
        currentKw: stat?.currentKw ?? 0,
        peakKw: stat?.peakKw ?? 0,
        activeIssueCount: bOpenIssues.length,
        statusLabel,
        gatewayStatus: gw?.heartbeatStatus ?? 'Online',
        sparkPoints,
      };
    });
  }, [buildings, totals.byBuilding, anomalies, gateways, readings]);

  const selectedBuildingName =
    globalBuildingId === 'ALL'
      ? 'All 5 Campus Buildings'
      : buildings.find((b) => b.id === globalBuildingId)?.name ?? 'Campus';

  const onlineGateways = gateways.filter((g) => g.heartbeatStatus === 'Online').length;

  const campusSparkPoints = useMemo(() => {
    const tl = aggregateMainMeterTimeline(readings, globalBuildingId);
    const dayTotals = new Map<string, number>();
    tl.forEach((p) => {
      const d = p.timestamp.slice(0, 10);
      dayTotals.set(d, (dayTotals.get(d) ?? 0) + p.energyKwh);
    });
    return Array.from(dayTotals.values()).map((v) => Number(v.toFixed(1)));
  }, [readings, globalBuildingId]);

  const expectedDeltaPct =
    totals.expectedTotalKwh > 0
      ? Number(
          (((totals.totalKwh - totals.expectedTotalKwh) / totals.expectedTotalKwh) * 100).toFixed(1)
        )
      : 0;

  const buildingChartOption: EChartsOption = useMemo(() => {
    const sorted = totals.byBuilding.slice().sort((a, b) => b.totalKwh - a.totalKwh);
    return {
      tooltip: { trigger: 'axis', valueFormatter: (val) => `${val} kWh` },
      legend: { data: ['Observed (kWh)', 'Expected Energy Use (kWh)'], bottom: 0 },
      grid: { left: 16, right: 16, top: 18, bottom: 44, containLabel: true },
      xAxis: {
        type: 'category',
        data: sorted.map((b) => b.buildingName.replace(' Block', '')),
        axisLabel: { fontSize: 11, color: '#64748b' },
      },
      yAxis: {
        type: 'value',
        name: 'kWh',
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Observed (kWh)',
          type: 'bar',
          barMaxWidth: 28,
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
          data: sorted.map((b) => b.totalKwh),
        },
        {
          name: 'Expected Energy Use (kWh)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#94a3b8', borderRadius: [6, 6, 0, 0] },
          data: sorted.map((b) => b.expectedKwh),
        },
      ],
    };
  }, [totals.byBuilding]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="WattWise Campus Overview"
        breadcrumb={[campus.name, 'Overview', selectedBuildingName]}
        description="A unified view of campus electricity consumption, building performance and potential savings."
        status="SIMULATED"
        statusSuffix={`${dateRangeLabel}`}
        actions={
          <>
            <select
              value={globalBuildingId}
              onChange={(e) => setGlobalBuildingId(e.target.value)}
              aria-label="Overview building filter"
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] shadow-2xs focus:border-[#0D9488]"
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
              aria-label="Overview date range filter"
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] shadow-2xs focus:border-[#0D9488]"
            >
              <option value="1">Last 24 Hours</option>
              <option value="3">Last 3 Days</option>
              <option value="7">Full 7 Days</option>
            </select>
            <button
              onClick={() => {
                setPresentationStep(0);
                setPresentationOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
            >
              <Presentation className="h-3.5 w-3.5 text-teal-100" /> Start Presentation
            </button>
          </>
        }
      />

      {/* Five Primary Executive KPI Cards — Asymmetric Bento Layout (2 featured + 3 compact) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <MetricCard
          className="lg:col-span-3"
          label="Total Campus Energy"
          numericValue={totals.totalKwh}
          decimals={1}
          suffix=" kWh"
          subtext={`Expected use: ${totals.expectedTotalKwh.toLocaleString()} kWh`}
          status="SIMULATED"
          accent="teal"
          icon={<Zap className="h-4 w-4" />}
          sparkline={campusSparkPoints}
          trend={{
            direction: expectedDeltaPct > 0.2 ? 'up' : expectedDeltaPct < -0.2 ? 'down' : 'flat',
            label: `${expectedDeltaPct > 0 ? '+' : ''}${expectedDeltaPct}% vs expected`,
            tone: expectedDeltaPct > 1.5 ? 'warning' : 'positive',
          }}
        />
        <MetricCard
          className="lg:col-span-3"
          label="Current Campus Demand"
          numericValue={totals.currentDemandKw}
          decimals={2}
          suffix=" kW"
          subtext={`Peak: ${totals.peakDemandKw} kW @ ${totals.peakTimestamp.slice(11, 16) || '--:--'} IST`}
          status="SIMULATED"
          accent="default"
          icon={<Activity className="h-4 w-4" />}
          trend={{
            direction: 'flat',
            label: `15-min interval · ${selectedBuildingName === 'All 5 Campus Buildings' ? 'Campus Total' : selectedBuildingName}`,
            tone: 'neutral',
          }}
        />
        <MetricCard
          className="lg:col-span-2"
          label="Buildings Monitored"
          value={globalBuildingId === 'ALL' ? `${buildings.length} Blocks` : '1 Selected'}
          subtext={`${onlineGateways} / ${gateways.length} edge gateways online`}
          status="SIMULATED"
          icon={<Building2 className="h-4 w-4" />}
        />
        <MetricCard
          className="lg:col-span-2"
          label="Active Issues"
          numericValue={activeIssues.length}
          decimals={0}
          suffix=" Open"
          subtext={`${filteredAnomalies.length} total alerts flagged`}
          status="DERIVED"
          accent={activeIssues.length > 0 ? 'orange' : 'teal'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <MetricCard
          className="lg:col-span-2"
          label="Potential Savings"
          numericValue={potentialSavingsKwh}
          decimals={0}
          suffix=" kWh"
          subtext={`${verifiedDemoSavingsKwh} kWh verified (demo)`}
          status="ESTIMATED"
          accent="emerald"
          icon={<Sparkles className="h-4 w-4" />}
        />
      </div>

      {/* Section A: Campus Energy Performance (One Clear 7-Day Chart) */}
      <section className="space-y-3">
        <SectionHeader
          title="Campus Energy Performance"
          subtitle={`Actual consumption vs Expected Energy Use across ${selectedBuildingName} (${dateRangeLabel})`}
          actions={
            <div className="flex items-center gap-3">
              <Link
                to="/explorer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
              >
                3D Campus Twin <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/monitoring"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
              >
                Energy Monitoring <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          }
        />
        <Suspense fallback={<SkeletonLoader variant="chart" />}>
          <AdvancedEnergyTimelineChart
            buildingId={globalBuildingId}
            onBuildingChange={setGlobalBuildingId}
            circuitId={overviewCircuitId}
            onCircuitChange={setOverviewCircuitId}
            height={300}
          />
        </Suspense>
      </section>

      {/* Section B: Your Campus (All Five Building Cards) */}
      <section className="space-y-3">
        <SectionHeader
          title="Your Campus"
          subtitle="All five campus buildings showing energy consumption, active issues, status, and seven-day trend."
          actions={
            globalBuildingId !== 'ALL' ? (
              <button
                type="button"
                onClick={() => setGlobalBuildingId('ALL')}
                className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] hover:bg-[var(--ww-surface-elevated)]"
              >
                Show Entire Campus
              </button>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {buildingCards.map((card) => {
            const isSel = globalBuildingId === card.building.id;
            return (
              <BentoCard
                key={card.building.id}
                interactive
                padding="sm"
                className={`flex cursor-pointer flex-col justify-between text-left ${
                  isSel
                    ? 'border-[#0D9488] bg-[#0D9488]/[0.05] ring-2 ring-[#0D9488]/20'
                    : ''
                }`}
              >
                <div
                  onClick={() =>
                    setGlobalBuildingId(isSel ? 'ALL' : card.building.id)
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setGlobalBuildingId(isSel ? 'ALL' : card.building.id);
                    }
                  }}
                  aria-pressed={isSel}
                  className="flex h-full flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <BuildingThumbnail buildingId={card.building.id} active={isSel} />
                      <HealthBadge status={card.statusLabel} />
                    </div>

                    <div className="mt-2.5 text-[13px] font-semibold leading-snug text-[var(--ww-text-primary)]">
                      {card.building.name}
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-2">
                      <div>
                        <div className="ww-label text-[10px]">
                          Energy ({globalDateRangeDays}d)
                        </div>
                        <div className="font-mono text-base font-bold tabular-nums text-[var(--ww-text-primary)]">
                          {card.totalKwh.toLocaleString()} kWh
                        </div>
                      </div>
                      <BuildingMiniTrend
                        points={card.sparkPoints}
                        stroke={card.activeIssueCount > 0 ? '#d97706' : '#0D9488'}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--ww-border)] pt-2.5 text-[11px] text-[var(--ww-text-secondary)]">
                    <span>
                      Issues:{' '}
                      <strong
                        className={
                          card.activeIssueCount > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[#0D9488] dark:text-teal-300'
                        }
                      >
                        {card.activeIssueCount}
                      </strong>{' '}
                      · <span className="font-mono">{card.currentKw} kW</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGlobalBuildingId(card.building.id);
                        navigate('/explorer');
                      }}
                      className="inline-flex items-center gap-0.5 font-semibold text-[#0D9488] hover:underline dark:text-teal-300"
                    >
                      View Details <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </BentoCard>
            );
          })}
        </div>
      </section>

      {/* Section C (Priority Attention: Top 3 Unresolved Issues) + Section D (Savings Overview) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Section C: Priority Attention */}
        <BentoCard className="lg:col-span-7">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="ww-section-heading">Priority Attention</h2>
              <p className="text-xs text-[var(--ww-text-secondary)]">
                Three highest-priority unresolved unusual consumption alerts awaiting review
              </p>
            </div>
            <Link
              to="/anomalies"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
            >
              View All ({activeIssues.length}) <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeIssues.length === 0 ? (
            <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-xs text-[#0D9488] dark:text-teal-300">
              No unresolved priority alerts in {selectedBuildingName}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeIssues.slice(0, 3).map((issue) => (
                <div
                  key={issue.id}
                  className="ww-card-interactive flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/60 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--ww-text-primary)]">
                        {issue.buildingName} · {issue.circuitName}
                      </span>
                      <SeverityBadge severity={issue.severity} />
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--ww-text-secondary)]">
                      {issue.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono text-xs tabular-nums">
                      <div className="font-bold text-amber-600 dark:text-amber-400">
                        {issue.observedDemandKw} kW vs {issue.expectedBaselineKw} kW
                      </div>
                      <div className="text-[11px] text-[var(--ww-text-secondary)]">
                        ~{issue.estimatedExcessKwh} kWh excess
                      </div>
                    </div>
                    <Link
                      to={`/anomalies?id=${issue.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[#0D9488] hover:bg-[var(--ww-surface-elevated)] dark:text-teal-300"
                    >
                      Investigate <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </BentoCard>

        {/* Section D: Savings Overview */}
        <BentoCard className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div>
                <h2 className="ww-section-heading">Savings Overview</h2>
                <p className="text-xs text-[var(--ww-text-secondary)]">
                  Identified opportunity &amp; illustrative impact ({selectedBuildingName})
                </p>
              </div>
              <DataStatusBadge status="SIMULATED" />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/60 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-[var(--ww-text-secondary)]">
                  <Sparkles className="h-4 w-4 text-[#0D9488]" /> Potential Energy Opportunity
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--ww-text-primary)]">
                  {potentialSavingsKwh} kWh
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/60 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-[var(--ww-text-secondary)]">
                  <IndianRupee className="h-4 w-4 text-[#0D9488]" /> Indicative Financial Impact
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--ww-text-primary)]">
                  {formatInr(indicativeSavingsCostInr)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/60 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-[var(--ww-text-secondary)]">
                  <Leaf className="h-4 w-4 text-[#10B981]" /> Estimated CO2 Impact
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--ww-text-primary)]">
                  {estimatedSavingsCo2Kg} kg CO2
                </span>
              </div>
            </div>

            <div className="mt-3.5">
              <AnimatedProgress
                label="Verified vs Identified Opportunity (Demo)"
                value={verifiedDemoSavingsKwh}
                max={Math.max(1, potentialSavingsKwh)}
                tone="emerald"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ww-border)] pt-3">
            <span className="text-[11px] text-[var(--ww-text-secondary)]">
              Verified Demo Savings: <strong className="text-[#0D9488] dark:text-teal-300">{verifiedDemoSavingsKwh} kWh</strong>
            </span>
            <Link
              to="/ledger"
              className="inline-flex items-center gap-1 rounded-xl bg-[#101C2C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#17283C] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
            >
              Open Green Ledger <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </BentoCard>
      </div>

      {/* Progressive Disclosure: Interactive 3D Campus Twin, Block Comparison & Workflows */}
      <DisclosureSection
        title="Interactive 3D Campus Twin, Building Comparison & Quick Workflows"
        subtitle="Expand to inspect the live 3D campus digital twin on this page, compare blocks, or jump to verification workflows."
        badge={`5 Blocks · ${dataQuality.overallCompletenessPct}% Availability`}
        toggleLabel={{ closed: 'Show 3D & Technical Details', open: 'Hide Details' }}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Quick Operational Shortcuts:</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/explorer')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Building2 className="h-3.5 w-3.5 text-[#087F78]" /> Full 3D Explorer
              </button>
              <button
                onClick={() => navigate('/mv-engine')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FlaskConical className="h-3.5 w-3.5 text-teal-600" /> Savings Verification (M&amp;V)
              </button>
              <button
                onClick={() => navigate('/hardware')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Cpu className="h-3.5 w-3.5 text-sky-600" /> Infrastructure &amp; Health ({meters.length} Meters)
              </button>
              <button
                onClick={() => navigate('/demo-controls')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Sliders className="h-3.5 w-3.5 text-slate-600" /> Demo Control Centre
              </button>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="flex h-[360px] items-center justify-center rounded-lg border border-[#E4E9ED] bg-[#F5F7F8] text-xs font-medium text-slate-600">
                Loading 3D Campus Digital Twin…
              </div>
            }
          >
            <Campus3DViewer
              heightClass="h-[380px] sm:h-[440px]"
              selectedBuildingId={globalBuildingId === 'ALL' ? null : globalBuildingId}
              onSelectBuildingExternal={(id) => setGlobalBuildingId(id ?? 'ALL')}
            />
          </Suspense>

          <ChartCard
            title="Building Observed vs Expected Energy Comparison"
            subtitle="Detailed comparison across all five campus blocks"
            unit="kWh"
            dateRangeLabel={dateRangeLabel}
            status="SIMULATED"
            exportFileName="wattwise_building_energy_comparison"
          >
            {(bind) => (
              <EChartsWrapper option={buildingChartOption} height={260} onChartReady={bind} />
            )}
          </ChartCard>
        </div>
      </DisclosureSection>
    </div>
  );
};
