import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  ChevronRight,
  Cpu,
  Layers,
  Radio,
  Zap,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { BentoCard, SkeletonLoader } from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { DataStatusBadge, HealthBadge } from '../components/common/StatusBadge';
import { aggregateMainMeterTimeline, computeCampusTotals } from '../services/readingService';
import { calculateCostInr, formatInr } from '../services/financialService';

const Campus3DViewer = lazy(() =>
  import('../components/campus3d/Campus3DViewer').then((m) => ({ default: m.Campus3DViewer }))
);

export const CampusExplorerPage: React.FC = () => {
  const {
    campus,
    buildings,
    floors,
    areas,
    circuits,
    meters,
    channels,
    readings,
    anomalies,
    gateways,
    tariff,
    globalBuildingId,
    setGlobalBuildingId,
  } = useWattWise();

  const navigate = useNavigate();
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(
    globalBuildingId !== 'ALL' ? globalBuildingId : (buildings[0]?.id ?? 'BLD-ACA')
  );

  useEffect(() => {
    if (globalBuildingId !== 'ALL') {
      setSelectedBuildingId(globalBuildingId);
    }
  }, [globalBuildingId]);

  const totals = useMemo(
    () => computeCampusTotals(readings, buildings, circuits, 'ALL'),
    [readings, buildings, circuits]
  );

  const activeBuilding =
    buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];

  const activeBuildingStat = totals.byBuilding.find((b) => b.buildingId === activeBuilding.id);
  const buildingFloors = floors.filter((f) => f.buildingId === activeBuilding.id);
  const buildingAreas = areas.filter((a) => a.buildingId === activeBuilding.id);
  const buildingCircuits = circuits.filter((c) => c.buildingId === activeBuilding.id);
  const buildingMeters = meters.filter((m) => m.buildingId === activeBuilding.id);
  const buildingGateway = gateways.find((g) => g.buildingId === activeBuilding.id);
  const buildingAnomalies = anomalies.filter(
    (a) => a.buildingId === activeBuilding.id && a.reviewStatus !== 'Dismissed'
  );

  const buildingTrendOption: EChartsOption = useMemo(() => {
    const tl = aggregateMainMeterTimeline(readings, activeBuilding.id);
    const sampled = tl.filter((_, idx) => idx % 2 === 0);
    return {
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v) => `${v} kW`,
      },
      legend: { data: ['Observed (kW)', 'Expected Baseline (kW)'], bottom: 0 },
      grid: { left: 46, right: 16, top: 16, bottom: 38 },
      xAxis: {
        type: 'category',
        data: sampled.map((p) => p.timestamp.slice(5, 16).replace('T', ' ')),
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      yAxis: {
        type: 'value',
        name: 'kW',
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Observed (kW)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.2, color: '#0D9488' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(13, 148, 136, 0.2)' },
                { offset: 1, color: 'rgba(13, 148, 136, 0.01)' },
              ],
            },
          },
          data: sampled.map((p) => p.observedKw),
        },
        {
          name: 'Expected Baseline (kW)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 1.5, type: 'dashed', color: '#64748b' },
          data: sampled.map((p) => p.expectedKw),
        },
      ],
    };
  }, [readings, activeBuilding.id]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="3D Campus Explorer"
        breadcrumb={['WattWise Demo Campus', 'Campus', activeBuilding.name]}
        description="Immersive 3D campus digital twin with central Powerhouse, underground feeders, and building Floor → Area → Circuit → Channel hierarchy."
        status="SIMULATED"
        statusSuffix="Synthetic Circuit Mappings"
      />

      {/* Interactive 3D Campus Digital Twin */}
      <BentoCard padding="md">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ww-section-heading">
              {campus.name} — Interactive 3D Digital Twin
            </h2>
            <p className="text-xs text-[var(--ww-text-secondary)]">
              Hover buildings, feeders, meters, or the Powerhouse for quick telemetry. Click any block to inspect its full hierarchy below.
            </p>
          </div>
          <DataStatusBadge status="SIMULATED" labelSuffix="3D DIGITAL TWIN" />
        </div>
        <Suspense fallback={<SkeletonLoader variant="chart" className="h-[600px]" />}>
          <Campus3DViewer
            heightClass="h-[600px] xl:h-[660px]"
            selectedBuildingId={selectedBuildingId}
            onSelectBuildingExternal={(id) => {
              if (id) setSelectedBuildingId(id);
            }}
          />
        </Suspense>
      </BentoCard>

      {/* Interactive 5 Building Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {buildings.map((b) => {
          const stat = totals.byBuilding.find((x) => x.buildingId === b.id);
          const gw = gateways.find((g) => g.buildingId === b.id);
          const bAnomalies = anomalies.filter(
            (a) =>
              a.buildingId === b.id &&
              (a.reviewStatus === 'Unreviewed' || a.reviewStatus === 'Under Review')
          ).length;
          const estCost = calculateCostInr(stat?.totalKwh ?? 0, tariff);
          const isSelected = b.id === activeBuilding.id;

          return (
            <button
              key={b.id}
              onClick={() => setSelectedBuildingId(b.id)}
              className={`ww-bento ww-card-interactive p-4 text-left ${
                isSelected
                  ? 'border-[#0D9488] bg-[#0D9488]/[0.05] ring-2 ring-[#0D9488]/25'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2
                    className={`h-4 w-4 ${isSelected ? 'text-[#0D9488]' : 'text-[var(--ww-text-secondary)]'}`}
                  />
                  <span className="text-sm font-semibold text-[var(--ww-text-primary)]">{b.name}</span>
                </div>
                <HealthBadge status={gw?.heartbeatStatus ?? 'Online'} />
              </div>

              <div className="mt-1.5 font-mono text-[11px] text-[var(--ww-text-secondary)]">
                Main: {b.mainMeterId}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--ww-border)] pt-2.5 text-xs">
                <div>
                  <div className="ww-label text-[10px]">7d Total</div>
                  <div className="font-mono font-semibold tabular-nums text-[var(--ww-text-primary)]">
                    {stat?.totalKwh.toLocaleString()} kWh
                  </div>
                </div>
                <div>
                  <div className="ww-label text-[10px]">Current</div>
                  <div className="font-mono font-semibold tabular-nums text-[#0D9488] dark:text-teal-400">
                    {stat?.currentKw} kW
                  </div>
                </div>
                <div>
                  <div className="ww-label text-[10px]">Circuits</div>
                  <div className="font-mono text-[var(--ww-text-secondary)]">{stat?.circuitCount} mapped</div>
                </div>
                <div>
                  <div className="ww-label text-[10px]">Open Alerts</div>
                  <div
                    className={`font-mono font-semibold ${
                      bAnomalies > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--ww-text-secondary)]'
                    }`}
                  >
                    {bAnomalies}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-[var(--ww-border)] pt-2 text-xs">
                <span className="text-[var(--ww-text-secondary)]">Est. Cost</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--ww-text-primary)]">
                  {formatInr(estCost)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Building Detail View */}
      <BentoCard padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ww-border)] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ww-text-secondary)]">
              <span>{campus.name}</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#0D9488] dark:text-teal-400">{activeBuilding.name}</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-[var(--ww-text-primary)]">
              {activeBuilding.name} — Telemetry, Trend &amp; Circuit Hierarchy
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ww-text-secondary)]">{activeBuilding.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setGlobalBuildingId(activeBuilding.id);
                navigate('/monitoring');
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] hover:bg-[var(--ww-surface-elevated)]"
            >
              <Activity className="h-3.5 w-3.5 text-[#0D9488]" /> Energy Monitoring
            </button>
            <button
              onClick={() => {
                setGlobalBuildingId(activeBuilding.id);
                navigate('/anomalies');
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[#101C2C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#17283C] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" /> View Alerts ({buildingAnomalies.length})
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Selected Building Concise Metrics + Trend Chart */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-3">
                <div className="text-[var(--ww-text-secondary)]">7d Consumption</div>
                <div className="mt-1 font-mono text-base font-bold text-[var(--ww-text-primary)]">
                  {activeBuildingStat?.totalKwh.toLocaleString()} kWh
                </div>
              </div>
              <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-3">
                <div className="text-[var(--ww-text-secondary)]">Current / Peak</div>
                <div className="mt-1 font-mono text-base font-bold text-[#0D9488] dark:text-teal-400">
                  {activeBuildingStat?.currentKw} / {activeBuildingStat?.peakKw} kW
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ww-text-primary)]">
                  <Radio className="h-3.5 w-3.5" /> {buildingGateway?.deviceIdentity}
                </span>
                <HealthBadge status={buildingGateway?.heartbeatStatus ?? 'Online'} />
              </div>
              <div className="mt-1.5 text-[11px] text-[var(--ww-text-secondary)]">
                Operating Hours: <strong className="font-mono">{activeBuilding.operatingHours}</strong> ·{' '}
                {buildingCircuits.length} connected areas · {buildingMeters.length} meters
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-4 lg:col-span-8">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ww-text-secondary)]">
                7-Day Building Energy Trend (Observed vs Expected Energy Use)
              </h3>
              <DataStatusBadge status="SIMULATED" />
            </div>
            <EChartsWrapper option={buildingTrendOption} height={220} />
          </div>
        </div>
      </BentoCard>

      {/* Technical Meter & Floor -> Area -> Circuit -> Channel Hierarchy (Progressive Disclosure) */}
      <DisclosureSection
        title={`${activeBuilding.name} — Meter Hardware & Circuit Hierarchy`}
        subtitle="Expand to inspect Modbus meter endpoints, floor distribution, area CT channels, and baseline rates."
        badge={`${buildingMeters.length} Meters · ${buildingCircuits.length} Areas`}
        toggleLabel={{ closed: 'Show Hierarchy & Meters', open: 'Hide Hierarchy' }}
        defaultOpen={false}
      >
        <div className="mb-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {buildingMeters.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 px-3 py-2 text-xs"
            >
              <div>
                <div className="inline-flex items-center gap-1 font-mono font-semibold text-[#17263D] dark:text-slate-100">
                  <Cpu className="h-3 w-3 text-slate-500" /> {m.id}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {m.kind} · Modbus #{m.modbusAddress}
                </div>
              </div>
              <HealthBadge status={m.healthStatus} />
            </div>
          ))}
        </div>

        {/* Floor -> Area -> Circuit -> Channel -> Latest Reading tree */}
        <div className="space-y-4">
          {buildingFloors.map((fl) => {
            const flCircuits = buildingCircuits.filter((c) => c.floorId === fl.id);
            const flAreas = buildingAreas.filter((a) => a.floorId === fl.id);
            return (
              <div key={fl.id} className="rounded-lg border border-[#E4E9ED] bg-[#F8FAFB] p-4">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-[#17263D]">{fl.name}</h3>
                  <span className="text-xs text-slate-500">
                    ({flAreas.length} area{flAreas.length === 1 ? '' : 's'} · {flCircuits.length} circuit{flCircuits.length === 1 ? '' : 's'})
                  </span>
                </div>

                {flCircuits.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No synthetic demo circuits assigned directly to this floor level.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {flCircuits.map((c) => {
                      const area = areas.find((a) => a.id === c.areaId);
                      const ch = channels.find((x) => x.id === c.channelId);
                      const latestReading = readings
                        .filter((r) => r.circuitId === c.id)
                        .slice(-1)[0];

                      return (
                        <div
                          key={c.id}
                          className="rounded-md border border-[#E4E9ED] bg-white p-3.5 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <Zap className="h-3.5 w-3.5 text-[#087F78]" />
                                <span className="text-sm font-semibold text-[#17263D]">
                                  {c.name}
                                </span>
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500">
                                Area: {area?.name} ({area?.areaType})
                              </div>
                            </div>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                c.isSharedFeeder
                                  ? 'border border-amber-200 bg-amber-50 text-amber-800'
                                  : 'bg-[#F5F7F8] text-slate-700'
                              }`}
                            >
                              {c.mappingStatus}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E4E9ED] pt-2.5 text-[11px]">
                            <div>
                              <span className="block text-slate-400">Channel</span>
                              <span className="font-mono text-[#17263D]">
                                {ch?.id} ({ch?.ctRatio})
                              </span>
                            </div>
                            <div>
                              <span className="block text-slate-400">Latest Load</span>
                              <span className="font-mono font-semibold text-[#087F78]">
                                {latestReading?.activePowerKw !== null &&
                                latestReading?.activePowerKw !== undefined
                                  ? `${latestReading.activePowerKw} kW`
                                  : 'MISSING'}
                              </span>
                            </div>
                            <div>
                              <span className="block text-slate-400">Day / Night Base</span>
                              <span className="font-mono text-slate-700">
                                {c.expectedDaytimeKw} / {c.expectedNightBaseloadKw} kW
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </DisclosureSection>

      {/* Logical Block Schematic (Progressive Disclosure) */}
      <DisclosureSection
        title={`${campus.name} — Logical Block Schematic (2D Fallback & Topology)`}
        subtitle="Conceptual electrical block diagram (not a surveyed geographical map)"
        badge="Non-Geographic"
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 810 365"
            className="mx-auto w-full max-w-4xl rounded-md border border-[#E4E9ED] bg-[#F5F7F8]"
            role="img"
            aria-label="Campus logical block schematic"
          >
            {/* Central Feeder Bus */}
            <line x1="150" y1="185" x2="660" y2="185" stroke="#087F78" strokeWidth="3" strokeDasharray="6 4" />
            <rect x="325" y="169" width="160" height="32" rx="6" fill="#17263D" />
            <text x="405" y="189" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
              11 kV Demo Feeder Bus
            </text>

            {buildings.map((b) => {
              const stat = totals.byBuilding.find((x) => x.buildingId === b.id);
              const bAnomalies = anomalies.filter(
                (a) => a.buildingId === b.id && a.reviewStatus !== 'Dismissed'
              ).length;
              const gw = gateways.find((g) => g.buildingId === b.id);
              const isSelected = b.id === activeBuilding.id;
              const { x, y, w, h } = b.schematicPosition;
              const cx = x + w / 2;
              const lineTargetY = y < 185 ? y + h : y;

              return (
                <g
                  key={b.id}
                  onClick={() => setSelectedBuildingId(b.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${b.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedBuildingId(b.id);
                    }
                  }}
                >
                  <line
                    x1={cx}
                    y1={lineTargetY}
                    x2={cx}
                    y2={185}
                    stroke={isSelected ? '#087F78' : '#94a3b8'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx="8"
                    fill={isSelected ? 'var(--ww-surface-elevated)' : 'var(--ww-surface)'}
                    stroke={isSelected ? 'var(--ww-accent)' : bAnomalies > 0 ? '#ea580c' : 'var(--ww-border-strong)'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <circle
                    cx={x + w - 16}
                    cy={y + 18}
                    r="4"
                    fill={
                      gw?.heartbeatStatus === 'Online'
                        ? '#159B77'
                        : gw?.heartbeatStatus === 'Offline'
                          ? '#C23B3B'
                          : '#d97706'
                    }
                  />
                  <text x={x + 14} y={y + 24} fontSize="13" fontWeight="700" fill="var(--ww-text-primary)">
                    {b.name}
                  </text>
                  <text x={x + 14} y={y + 42} fontSize="10" fontFamily="monospace" fill="var(--ww-text-secondary)">
                    Main: {b.mainMeterId}
                  </text>
                  <text x={x + 14} y={y + 66} fontSize="12" fontWeight="600" fill="var(--ww-accent)">
                    {stat?.totalKwh.toLocaleString() ?? 0} kWh · {stat?.currentKw ?? 0} kW
                  </text>
                  <text x={x + 14} y={y + 88} fontSize="10" fill="var(--ww-text-muted)">
                    4 Circuits · {b.floorCount} Floors
                  </text>
                  {bAnomalies > 0 && (
                    <g>
                      <rect x={x + w - 78} y={y + 92} width="66" height="18" rx="9" fill="#ffedd5" />
                      <text
                        x={x + w - 45}
                        y={y + 104}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#c2410c"
                      >
                        {bAnomalies} Alert{bAnomalies > 1 ? 's' : ''}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </DisclosureSection>
    </div>
  );
};
