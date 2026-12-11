import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { EChartsOption } from 'echarts';
import {
  ArrowRight,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Download,
  FlaskConical,
  HelpCircle,
  IndianRupee,
  Sparkles,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { BentoCard, MetricCard, useToast } from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EmptyState } from '../components/common/EmptyState';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { Tabs } from '../components/ui/Tabs';
import { downloadCsv } from '../services/exportService';
import { calculateCostInr, formatInr } from '../services/financialService';
import { calculateCo2Kg } from '../services/carbonService';
import type { LedgerEntry, LedgerStatus } from '../types/domain';

const LEDGER_BADGE: Record<LedgerStatus, string> = {
  Potential: 'border-slate-300 bg-slate-100 text-slate-700',
  Estimated: 'border-amber-200 bg-amber-50 text-amber-800',
  'Measured Difference': 'border-sky-200 bg-sky-50 text-sky-800',
  Verified: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Inconclusive: 'border-orange-200 bg-orange-50 text-orange-800',
};

const TIER_META: Array<{
  tier: LedgerStatus;
  shortLabel: string;
  subtitle: string;
  dotColor: string;
  metricField: keyof Pick<
    LedgerEntry,
    'potentialKwh' | 'estimatedKwh' | 'measuredDifferenceKwh' | 'verifiedDemoKwh'
  >;
}> = [
  {
    tier: 'Potential',
    shortLabel: 'Potential',
    subtitle: 'Unconfirmed detection excess',
    dotColor: 'bg-slate-500',
    metricField: 'potentialKwh',
  },
  {
    tier: 'Estimated',
    shortLabel: 'Estimated',
    subtitle: 'Human-accepted action',
    dotColor: 'bg-amber-500',
    metricField: 'estimatedKwh',
  },
  {
    tier: 'Measured Difference',
    shortLabel: 'Measured Difference',
    subtitle: 'Post-action metered diff',
    dotColor: 'bg-sky-600',
    metricField: 'measuredDifferenceKwh',
  },
  {
    tier: 'Verified',
    shortLabel: 'Verified (Demo)',
    subtitle: 'Counterfactual M&V passed',
    dotColor: 'bg-[#087F78]',
    metricField: 'verifiedDemoKwh',
  },
  {
    tier: 'Inconclusive',
    shortLabel: 'Inconclusive',
    subtitle: 'Excluded (<85% data / UNKNOWN)',
    dotColor: 'bg-orange-500',
    metricField: 'potentialKwh',
  },
];

function entryPrimaryKwh(entry: LedgerEntry): number {
  switch (entry.ledgerStatus) {
    case 'Verified':
      return entry.verifiedDemoKwh;
    case 'Measured Difference':
      return entry.measuredDifferenceKwh;
    case 'Estimated':
      return entry.estimatedKwh;
    case 'Potential':
    case 'Inconclusive':
      return entry.potentialKwh;
  }
}

export const GreenLedgerPage: React.FC = () => {
  const { pushToast } = useToast();
  const {
    ledger,
    passports,
    verifications,
    actions,
    anomalies,
    buildings,
    tariff,
    emissionFactor,
    globalBuildingId,
    setGlobalBuildingId,
    setSelectedPassportId,
  } = useWattWise();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'passports' ? 'passports' : 'ledger';
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedLedgerId, setSelectedLedgerId] = useState<string>(ledger[0]?.id ?? '');

  const selectedBuildingName =
    globalBuildingId === 'ALL'
      ? null
      : buildings.find((b) => b.id === globalBuildingId)?.name ?? null;

  const buildingScopedLedger = useMemo(
    () =>
      ledger.filter(
        (l) => globalBuildingId === 'ALL' || l.buildingId === globalBuildingId
      ),
    [ledger, globalBuildingId]
  );

  const filtered = useMemo(
    () =>
      buildingScopedLedger.filter(
        (l) => statusFilter === 'ALL' || l.ledgerStatus === statusFilter
      ),
    [buildingScopedLedger, statusFilter]
  );

  const filteredPassports = useMemo(
    () =>
      passports.filter((p) => !selectedBuildingName || p.building === selectedBuildingName),
    [passports, selectedBuildingName]
  );

  // Separate tier aggregates — never mix Potential, Estimated, Measured, and Verified
  const tierMetrics = useMemo(() => {
    return TIER_META.map((sec) => {
      const entries = buildingScopedLedger.filter((l) => l.ledgerStatus === sec.tier);
      const energyKwh = Number(
        entries.reduce((s, l) => s + l[sec.metricField], 0).toFixed(1)
      );
      const costInr = Number(
        entries.reduce((s, l) => s + l.financialImpactInr, 0).toFixed(2)
      );
      const co2Kg = Number(
        entries.reduce((s, l) => s + l.co2ImpactKg, 0).toFixed(2)
      );
      return {
        ...sec,
        entries,
        count: entries.length,
        energyKwh,
        costInr,
        co2Kg,
      };
    });
  }, [buildingScopedLedger]);

  const verifiedTier = tierMetrics.find((t) => t.tier === 'Verified')!;
  const potentialTier = tierMetrics.find((t) => t.tier === 'Potential')!;
  const inconclusiveTier = tierMetrics.find((t) => t.tier === 'Inconclusive')!;

  const recentFive = useMemo(() => filtered.slice(0, 5), [filtered]);

  const selectedEntry =
    filtered.find((l) => l.id === selectedLedgerId) ??
    buildingScopedLedger.find((l) => l.id === selectedLedgerId) ??
    filtered[0] ??
    buildingScopedLedger[0] ??
    null;

  useEffect(() => {
    if (selectedEntry && selectedEntry.id !== selectedLedgerId) {
      setSelectedLedgerId(selectedEntry.id);
    }
  }, [selectedEntry?.id]);

  const inspectorDetails = useMemo(() => {
    if (!selectedEntry) return null;
    const verification = selectedEntry.verificationId
      ? verifications.find((v) => v.id === selectedEntry.verificationId)
      : verifications.find(
          (v) =>
            v.actionId === selectedEntry.actionId ||
            v.anomalyId === selectedEntry.anomalyId
        );
    const action = selectedEntry.actionId
      ? actions.find((a) => a.id === selectedEntry.actionId)
      : actions.find((a) => a.anomalyId === selectedEntry.anomalyId);
    const anomaly = anomalies.find((a) => a.id === selectedEntry.anomalyId);

    const kwhDiff = verification
      ? verification.savingsKwh
      : entryPrimaryKwh(selectedEntry);

    const adjBaselineKwh = verification
      ? verification.adjustedCounterfactualBaselineKwh
      : anomaly
        ? Number(((anomaly.expectedBaselineKw * anomaly.durationMinutes) / 60).toFixed(2))
        : Number((selectedEntry.potentialKwh + 1.2).toFixed(2));

    const postActionKwh = verification
      ? verification.postActionMeasuredEnergyKwh
      : Number(Math.max(0, adjBaselineKwh - kwhDiff).toFixed(2));

    const appliedTariffRate = verification?.tariffRateInrPerKwh ?? tariff.marginalRateInrPerKwh;
    const appliedEf = verification?.emissionFactorKgPerKwh ?? emissionFactor.kgCo2PerKwh;

    const computedCost =
      selectedEntry.ledgerStatus === 'Inconclusive'
        ? 0
        : verification?.costImpactInr ?? calculateCostInr(kwhDiff, tariff);
    const computedCo2 =
      selectedEntry.ledgerStatus === 'Inconclusive'
        ? 0
        : verification?.co2ImpactKg ?? calculateCo2Kg(kwhDiff, emissionFactor);

    const transitionReason =
      selectedEntry.ledgerStatus === 'Verified'
        ? verification?.notes ??
          'Passed counterfactual M&V equation with >=85% interval completeness; Savings Passport minted.'
        : selectedEntry.ledgerStatus === 'Measured Difference'
          ? 'Post-action field intervention completed and telemetry difference recorded; awaiting M&V verification sign-off.'
          : selectedEntry.ledgerStatus === 'Estimated'
            ? action?.dispositionReason ??
              'Human reviewer accepted anomaly as a valid waste issue and assigned corrective action.'
            : selectedEntry.ledgerStatus === 'Inconclusive'
              ? action?.dispositionReason ??
                'Excluded from claimed savings due to UNKNOWN occupancy, conflicting schedule evidence, or completeness <85%.'
              : anomaly?.possibleExplanations[0] ??
                'Automated rules engine detected excess draw relative to Expected Energy Use; pending human triage.';

    return {
      verification,
      action,
      anomaly,
      adjBaselineKwh,
      postActionKwh,
      kwhDiff,
      appliedTariffRate,
      appliedEf,
      computedCost,
      computedCo2,
      transitionReason,
    };
  }, [selectedEntry, verifications, actions, anomalies, tariff, emissionFactor]);

  const savingsProgressionOption: EChartsOption = useMemo(() => {
    const pot = potentialTier.energyKwh;
    const est = tierMetrics.find((t) => t.tier === 'Estimated')?.energyKwh ?? 0;
    const meas = tierMetrics.find((t) => t.tier === 'Measured Difference')?.energyKwh ?? 0;
    const ver = verifiedTier.energyKwh;
    const inc = inconclusiveTier.energyKwh;
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kWh` },
      grid: { left: 52, right: 16, top: 18, bottom: 34 },
      xAxis: {
        type: 'category',
        data: ['Potential', 'Estimated', 'Measured Diff', 'Verified (Demo)', 'Inconclusive'],
        axisLabel: { fontSize: 10, color: '#334155' },
      },
      yAxis: {
        type: 'value',
        name: 'kWh',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Separated Tier Energy (kWh)',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: {
            color: (p) =>
              ['#64748b', '#d97706', '#0284c7', '#10B981', '#ea580c'][p.dataIndex] ?? '#10B981',
            borderRadius: [6, 6, 0, 0],
          },
          data: [pot, est, meas, ver, inc],
        },
      ],
    };
  }, [tierMetrics, potentialTier.energyKwh, verifiedTier.energyKwh, inconclusiveTier.energyKwh]);

  const carbonByBuildingOption: EChartsOption = useMemo(() => {
    const rows = buildings
      .map((b) => {
        const co2 = buildingScopedLedger
          .filter((l) => l.buildingId === b.id && l.ledgerStatus !== 'Inconclusive')
          .reduce((s, l) => s + l.co2ImpactKg, 0);
        return { name: b.name.replace(' Block', ''), co2: Number(co2.toFixed(2)) };
      })
      .sort((a, b) => a.co2 - b.co2);
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} kg CO2` },
      grid: { left: 12, right: 24, top: 16, bottom: 28, containLabel: true },
      xAxis: {
        type: 'value',
        name: 'kg CO2',
        min: 0,
        axisLabel: { fontSize: 10, color: '#64748b' },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.name),
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      series: [
        {
          name: 'Est. CO2 Impact (kg)',
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { color: '#10B981', borderRadius: [0, 6, 6, 0] },
          data: rows.map((r) => r.co2),
        },
      ],
    };
  }, [buildings, buildingScopedLedger]);

  const handleExport = () => {
    downloadCsv(
      'wattwise_green_ledger_simulated.csv',
      [
        'Ledger ID',
        'Building',
        'Circuit',
        'Title',
        'Lifecycle Tier',
        'Potential (kWh)',
        'Estimated (kWh)',
        'Measured Diff (kWh)',
        'Verified Demo (kWh)',
        'Financial Impact (INR)',
        'CO2 Impact (kg)',
        'Passport ID',
        'Data Status',
      ],
      filtered.map((l) => [
        l.id,
        l.buildingName,
        l.circuitName,
        l.title,
        l.ledgerStatus,
        l.potentialKwh,
        l.estimatedKwh,
        l.measuredDifferenceKwh,
        l.verifiedDemoKwh,
        l.financialImpactInr,
        l.co2ImpactKg,
        l.passportId ?? '',
        l.dataStatus,
      ])
    );
    pushToast(`Exported ${filtered.length} simulated ledger rows to CSV.`, 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={activeTab === 'passports' ? 'Savings Passports' : 'Green Ledger'}
        breadcrumb={[
          'WattWise Demo Campus',
          'Savings & Reports',
          activeTab === 'passports' ? 'Savings Passports' : 'Green Ledger',
        ]}
        helpText="Strictly separates Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive results so unverified opportunities are never counted as verified savings."
        description="Auditable record of verified energy savings, financial value, and Savings Passports—keeping unverified opportunities separated."
        status="SIMULATED"
        statusSuffix="Separated Audit Ledger"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={globalBuildingId}
              onChange={(e) => setGlobalBuildingId(e.target.value)}
              aria-label="Filter Green Ledger by building"
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ww-text-primary)]"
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
              onClick={() => navigate('/mv-engine')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-[#0D9488]/15 dark:text-teal-300"
            >
              <FlaskConical className="h-3.5 w-3.5" /> Savings Verification
            </button>
          </div>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={(next) =>
          setSearchParams(next === 'passports' ? { tab: 'passports' } : {})
        }
        tabs={[
          { id: 'ledger', label: 'Green Ledger', count: buildingScopedLedger.length },
          { id: 'passports', label: 'Savings Passports', count: filteredPassports.length },
        ]}
      />

      {activeTab === 'passports' ? (
        filteredPassports.length === 0 ? (
          <EmptyState
            title="No Savings Passports in selected building scope"
            description="Switch the building selector to Entire Campus or verify an action in Savings Verification."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPassports.map((p) => (
              <BentoCard
                key={p.id}
                interactive
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[var(--ww-text-primary)]">
                        {p.id}
                      </span>
                      <h3 className="mt-1 text-sm font-semibold text-[var(--ww-text-primary)]">
                        {p.building}
                      </h3>
                      <p className="text-xs text-[var(--ww-text-secondary)]">{p.circuit}</p>
                    </div>
                    <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {p.resultStatus}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 px-3.5 py-2.5">
                    <div>
                      <div className="ww-label text-[10px]">Energy Difference</div>
                      <div className="font-mono text-lg font-bold text-[#0D9488] dark:text-teal-400">
                        {p.deviationKwh} kWh
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="ww-label text-[10px]">Date</div>
                      <div className="font-mono text-[var(--ww-text-secondary)]">
                        {p.reportingPeriod}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--ww-border)] pt-3">
                  <span className="font-mono text-[11px] text-[var(--ww-text-secondary)]">
                    {formatInr(p.costImpactInr)} · {p.co2ImpactKg} kg CO2
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPassportId(p.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#101C2C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#17283C] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
                  >
                    <BookOpenCheck className="h-3.5 w-3.5 text-emerald-300" /> View Details
                  </button>
                </div>
              </BentoCard>
            ))}
          </div>
        )
      ) : (
        <>
          {/* A. Three Primary Summary Metrics (Strictly Verified vs Potential separated) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              label="Energy Savings (Verified Demo)"
              numericValue={verifiedTier.energyKwh}
              decimals={1}
              suffix=" kWh"
              subtext={`Potential opportunities kept separate: ${potentialTier.energyKwh} kWh`}
              status="VERIFIED"
              accent="emerald"
              icon={<Sparkles className="h-4 w-4" />}
            />
            <MetricCard
              label="Financial Impact (Verified Demo)"
              value={formatInr(verifiedTier.costInr)}
              subtext={`Est. ${verifiedTier.co2Kg} kg CO2 · Rate ₹${tariff.marginalRateInrPerKwh}/kWh`}
              status="ESTIMATED"
              accent="teal"
              icon={<IndianRupee className="h-4 w-4" />}
            />
            <MetricCard
              label="Verified Demonstration Records"
              numericValue={verifiedTier.count}
              decimals={0}
              subtext={`${inconclusiveTier.count} inconclusive kept separate`}
              status="VERIFIED"
              accent="emerald"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
          </div>

          {/* B. One Compact Savings Lifecycle Strip: Potential -> Estimated -> Measured Difference -> Verified */}
          <BentoCard padding="sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--ww-text-primary)]">
                Savings Lifecycle Stages <span className="font-normal text-[var(--ww-text-secondary)]">(click any stage to filter records)</span>
              </div>
              {statusFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className="text-xs font-medium text-[#0D9488] hover:underline"
                >
                  Show All Tiers
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-stretch gap-2">
              {tierMetrics.slice(0, 4).map((t, idx) => {
                const active = statusFilter === t.tier;
                return (
                  <React.Fragment key={t.tier}>
                    <button
                      type="button"
                      onClick={() => setStatusFilter(active ? 'ALL' : t.tier)}
                      className={`min-w-[155px] flex-1 rounded-xl border px-3 py-2.5 text-left transition-all ${
                        active
                          ? 'border-[#0D9488] bg-[#0D9488]/[0.07] ring-1 ring-[#0D9488]'
                          : 'border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 hover:bg-[var(--ww-surface-elevated)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[var(--ww-text-primary)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${t.dotColor}`} />
                          {t.shortLabel}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--ww-text-secondary)]">{t.count}</span>
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold text-[var(--ww-text-primary)]">
                        {t.energyKwh} kWh
                      </div>
                      <div className="text-[10px] text-[var(--ww-text-secondary)]">{t.subtitle}</div>
                    </button>
                    {idx < 3 && (
                      <ArrowRight className="hidden h-4 w-4 shrink-0 self-center text-[var(--ww-text-secondary)] lg:block" />
                    )}
                  </React.Fragment>
                );
              })}

              {/* Separate Inconclusive Chip (Never merged) */}
              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === 'Inconclusive' ? 'ALL' : 'Inconclusive')
                }
                className={`min-w-[140px] rounded-xl border border-dashed px-3 py-2.5 text-left transition ${
                  statusFilter === 'Inconclusive'
                    ? 'border-orange-500 bg-orange-500/15'
                    : 'border-orange-400/50 bg-orange-500/10 hover:bg-orange-500/15'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-semibold text-orange-800 dark:text-orange-300">
                  <span>Inconclusive</span>
                  <span className="font-mono text-[11px]">{inconclusiveTier.count}</span>
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
                  {inconclusiveTier.energyKwh} kWh
                </div>
                <div className="text-[10px] text-orange-700/80 dark:text-orange-400/80">Kept separate</div>
              </button>
            </div>
          </BentoCard>

          {/* C & D. Recent Savings Records (Max 5 Initially) */}
          <BentoCard className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="ww-section-heading">Recent Savings Records</h2>
                <p className="text-xs text-[var(--ww-text-secondary)]">
                  Showing up to 5 recent records ({filtered.length} total in current filter). Select a row to inspect formula inputs below.
                </p>
              </div>
              <DataStatusBadge status="SIMULATED" />
            </div>

            {recentFive.length === 0 ? (
              <EmptyState
                title="No ledger records match active filter"
                description="Reset tier or building filter to inspect campus savings records."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalBuildingId('ALL');
                      setStatusFilter('ALL');
                    }}
                    className="rounded-xl bg-[#101C2C] px-3 py-1.5 text-xs font-medium text-white dark:bg-[#0D9488]"
                  >
                    Reset Filters
                  </button>
                }
              />
            ) : (
              <div className="space-y-2">
                {recentFive.map((entry) => {
                  const isSel = selectedEntry?.id === entry.id;
                  return (
                    <div
                      key={entry.id}
                      onClick={() => setSelectedLedgerId(entry.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLedgerId(entry.id);
                        }
                      }}
                      className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs transition ${
                        isSel
                          ? 'border-[#0D9488] bg-[#0D9488]/[0.06]'
                          : 'border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/60 hover:bg-[var(--ww-surface-elevated)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[var(--ww-text-primary)]">
                          {entry.buildingName} · {entry.circuitName}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[var(--ww-text-secondary)]">
                          {entry.title}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            LEDGER_BADGE[entry.ledgerStatus]
                          }`}
                        >
                          {entry.ledgerStatus === 'Verified'
                            ? 'Verified (Demo)'
                            : entry.ledgerStatus}
                        </span>

                        <span className="min-w-[72px] text-right font-mono text-sm font-bold text-[#0D9488] dark:text-teal-400">
                          {entryPrimaryKwh(entry)} kWh
                        </span>

                        {entry.passportId ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPassportId(entry.passportId!);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#101C2C] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#17283C] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
                          >
                            <BookOpenCheck className="h-3.5 w-3.5 text-emerald-300" />{' '}
                            {entry.passportId}
                          </button>
                        ) : (
                          <span className="min-w-[96px] text-right text-[11px] text-[var(--ww-text-secondary)]">
                            Pending M&amp;V
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </BentoCard>

          {/* Expandable 1: Selected Record Calculation Methodology & Baseline Inputs */}
          {selectedEntry && inspectorDetails && (
            <DisclosureSection
              title={`Calculation Methodology, Baseline & Carbon Breakdown (${selectedEntry.id})`}
              subtitle={`Inspect Adjusted Baseline − Post-Action formula, ₹${inspectorDetails.appliedTariffRate}/kWh tariff, and transition audit`}
              badge={`${inspectorDetails.kwhDiff} kWh`}
              toggleLabel={{ closed: 'Show Math & Inputs', open: 'Hide Math' }}
              defaultOpen={false}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#159B77]/30 bg-[#159B77]/10 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[#17263D] dark:text-slate-100">
                    <Calculator className="h-4 w-4 text-[#087F78]" />
                    <span className="font-mono">
                      Diff ({inspectorDetails.kwhDiff} kWh) = Expected / Adjusted Baseline (
                      {inspectorDetails.adjBaselineKwh} kWh) − Post-Action Measured (
                      {inspectorDetails.postActionKwh} kWh)
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#087F78] dark:text-teal-400">
                    ₹{inspectorDetails.computedCost} · {inspectorDetails.computedCo2} kg CO2
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 text-xs">
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">Adj. Counterfactual</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      {inspectorDetails.adjBaselineKwh} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">Post-Action Energy</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      {inspectorDetails.postActionKwh} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#087F78]/30 bg-[#087F78]/10 p-3">
                    <div className="text-[10px] uppercase text-[#087F78]">kWh Difference</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#087F78]">
                      {inspectorDetails.kwhDiff} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">Tariff Rate</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      ₹{inspectorDetails.appliedTariffRate}/kWh
                    </div>
                    <div className="text-[10px] text-slate-500">{tariff.version}</div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">Financial Impact</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      {formatInr(inspectorDetails.computedCost)}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">CO2 Factor</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      {inspectorDetails.appliedEf} kg
                    </div>
                    <div className="text-[10px] text-slate-500">{emissionFactor.version}</div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                    <div className="text-[10px] uppercase text-slate-500">Est. CO2 Impact</div>
                    <div className="mt-1 font-mono text-sm font-bold text-[#17263D] dark:text-slate-100">
                      {inspectorDetails.computedCo2} kg
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#17263D] dark:text-slate-100">
                    <HelpCircle className="h-3.5 w-3.5 text-[#087F78]" />
                    Status Rationale ({selectedEntry.ledgerStatus})
                  </div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{inspectorDetails.transitionReason}</p>
                  {inspectorDetails.action?.history && inspectorDetails.action.history.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {inspectorDetails.action.history.map((h, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px]"
                        >
                          <strong className="font-mono text-[10px] text-[#087F78]">{h.stage}</strong>
                          <span>{h.actor}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {h.timestamp.slice(0, 16).replace('T', ' ')}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </DisclosureSection>
          )}

          {/* Expandable 2: Full Lifecycle Charts, Complete Audit Table & CSV Export */}
          <DisclosureSection
            title="Full Lifecycle Accounting, Comparison Charts &amp; Complete Audit Table"
            subtitle="Separated tier breakdown charts, building CO2 comparison, full audit ledger table, and CSV export"
            badge={`${filtered.length} Entries · 2 Charts`}
            toggleLabel={{ closed: 'Show Full Audit & Charts', open: 'Hide Audit & Charts' }}
            defaultOpen={false}
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2 text-xs">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter audit table by tier"
                    className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-[#17263D]"
                  >
                    <option value="ALL">All 5 Lifecycle Tiers</option>
                    {(
                      [
                        'Potential',
                        'Estimated',
                        'Measured Difference',
                        'Verified',
                        'Inconclusive',
                      ] as LedgerStatus[]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export Complete Ledger CSV
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <ChartCard
                  title="Separated Ledger Energy by Lifecycle Tier"
                  subtitle="Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive shown distinctly"
                  unit="kWh"
                  dateRangeLabel="7-Day Demo Window"
                  status="SIMULATED"
                  exportFileName="wattwise_ledger_tier_separation"
                >
                  {(bind) => (
                    <EChartsWrapper option={savingsProgressionOption} height={220} onChartReady={bind} />
                  )}
                </ChartCard>

                <ChartCard
                  title="Estimated CO2 Impact by Building (Excludes Inconclusive)"
                  subtitle={`Computed using ${emissionFactor.fiscalYear} factor (${emissionFactor.kgCo2PerKwh} kg CO2/kWh)`}
                  unit="kg CO2"
                  dateRangeLabel={emissionFactor.version}
                  status="ESTIMATED"
                  exportFileName="wattwise_ledger_carbon_impact"
                >
                  {(bind) => (
                    <EChartsWrapper option={carbonByBuildingOption} height={220} onChartReady={bind} />
                  )}
                </ChartCard>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#E4E9ED] dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/50 text-[11px] uppercase text-slate-500">
                      <th className="px-4 py-2.5 font-semibold">Record / Boundary</th>
                      <th className="px-3 py-2.5 font-semibold">Lifecycle Tier</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Potential</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Estimated</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Measured Diff</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Verified (Demo)</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Indicative ₹ / CO2</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Passport</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E9ED] dark:divide-slate-800">
                    {filtered.map((entry) => (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedLedgerId(entry.id)}
                        className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-2.5">
                          <div className="font-mono text-[11px] font-semibold text-slate-500">{entry.id}</div>
                          <div className="font-semibold text-[#17263D] dark:text-slate-100">{entry.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {entry.buildingName} · {entry.circuitName}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${
                              LEDGER_BADGE[entry.ledgerStatus]
                            }`}
                          >
                            {entry.ledgerStatus === 'Verified'
                              ? 'Verified (Demo)'
                              : entry.ledgerStatus}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{entry.potentialKwh} kWh</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{entry.estimatedKwh} kWh</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{entry.measuredDifferenceKwh} kWh</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[#087F78] tabular-nums">
                          {entry.verifiedDemoKwh} kWh
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          <div>{formatInr(entry.financialImpactInr)}</div>
                          <div className="text-[11px] text-slate-500">{entry.co2ImpactKg} kg</div>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {entry.passportId ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPassportId(entry.passportId!);
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#17263D] px-2.5 py-1 text-[11px] font-medium text-white"
                            >
                              {entry.passportId}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </DisclosureSection>
        </>
      )}
    </div>
  );
};
