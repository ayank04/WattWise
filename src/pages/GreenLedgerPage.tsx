import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { EChartsOption } from 'echarts';
import {
  ArrowRight,
  BookOpenCheck,
  Calculator,
  Download,
  FlaskConical,
  HelpCircle,
  IndianRupee,
  Leaf,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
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

const TIER_SECTIONS: Array<{
  tier: LedgerStatus;
  heading: string;
  subtitle: string;
  accentBorder: string;
  badgeText: string;
  dotColor: string;
  metricField: keyof Pick<
    LedgerEntry,
    'potentialKwh' | 'estimatedKwh' | 'measuredDifferenceKwh' | 'verifiedDemoKwh'
  >;
}> = [
  {
    tier: 'Potential',
    heading: 'Potential Opportunities',
    subtitle: 'Automated detection excess prior to human confirmation',
    accentBorder: 'border-l-slate-500',
    badgeText: 'POTENTIAL · UNCONFIRMED',
    dotColor: 'bg-slate-500',
    metricField: 'potentialKwh',
  },
  {
    tier: 'Estimated',
    heading: 'Estimated Savings',
    subtitle: 'Human-accepted anomalies with approved/active interventions',
    accentBorder: 'border-l-amber-500',
    badgeText: 'ESTIMATED · HUMAN DISPOSITION',
    dotColor: 'bg-amber-500',
    metricField: 'estimatedKwh',
  },
  {
    tier: 'Measured Difference',
    heading: 'Measured Differences',
    subtitle: 'Post-action telemetry differences pending final M&V sign-off',
    accentBorder: 'border-l-sky-600',
    badgeText: 'MEASURED · PRE-VERIFICATION',
    dotColor: 'bg-sky-600',
    metricField: 'measuredDifferenceKwh',
  },
  {
    tier: 'Verified',
    heading: 'Verified Demonstration Results',
    subtitle: 'Passed counterfactual M&V & completeness gate ≥85% (Demo)',
    accentBorder: 'border-l-emerald-700',
    badgeText: 'VERIFIED (DEMO) · PASSPORT MINTED',
    dotColor: 'bg-emerald-600',
    metricField: 'verifiedDemoKwh',
  },
  {
    tier: 'Inconclusive',
    heading: 'Inconclusive Results',
    subtitle: 'Completeness <85%, UNKNOWN occupancy, or ambiguous schedule window',
    accentBorder: 'border-l-orange-500',
    badgeText: 'INCONCLUSIVE · EXCLUDED FROM VERIFIED',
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

  // Separate tier aggregates — strictly never mix Estimated and Verified
  const tierMetrics = useMemo(() => {
    return TIER_SECTIONS.map((sec) => {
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

  // Derived comparison details for Selected Record Financial Inspector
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
    const appliedTariffVersion = verification ? tariff.version : tariff.version;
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
          ? 'Post-action field intervention completed and telemetry difference recorded; awaiting formal M&V verification sign-off.'
          : selectedEntry.ledgerStatus === 'Estimated'
            ? action?.dispositionReason ??
              'Human reviewer accepted anomaly as a valid waste issue and assigned corrective action.'
            : selectedEntry.ledgerStatus === 'Inconclusive'
              ? action?.dispositionReason ??
                'Excluded from claimed savings due to UNKNOWN occupancy, conflicting schedule evidence, or telemetry completeness <85%.'
              : anomaly?.possibleExplanations[0] ??
                'Automated rules engine detected excess draw relative to expected detection baseline; pending human triage.';

    return {
      verification,
      action,
      anomaly,
      adjBaselineKwh,
      postActionKwh,
      kwhDiff,
      appliedTariffRate,
      appliedTariffVersion,
      appliedEf,
      computedCost,
      computedCo2,
      transitionReason,
    };
  }, [selectedEntry, verifications, actions, anomalies, tariff, emissionFactor]);

  const savingsProgressionOption: EChartsOption = useMemo(() => {
    const pot = tierMetrics.find((t) => t.tier === 'Potential')?.energyKwh ?? 0;
    const est = tierMetrics.find((t) => t.tier === 'Estimated')?.energyKwh ?? 0;
    const meas = tierMetrics.find((t) => t.tier === 'Measured Difference')?.energyKwh ?? 0;
    const ver = tierMetrics.find((t) => t.tier === 'Verified')?.energyKwh ?? 0;
    const inc = tierMetrics.find((t) => t.tier === 'Inconclusive')?.energyKwh ?? 0;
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
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: 'Separated Tier Energy (kWh)',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: {
            color: (p) =>
              ['#64748b', '#d97706', '#0284c7', '#047857', '#ea580c'][p.dataIndex] ?? '#047857',
            borderRadius: [4, 4, 0, 0],
          },
          data: [pot, est, meas, ver, inc],
        },
      ],
    };
  }, [tierMetrics]);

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
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.name),
        axisLabel: { fontSize: 10, color: '#334155' },
      },
      series: [
        {
          name: 'Est. CO2 Impact (kg)',
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { color: '#059669', borderRadius: [0, 4, 4, 0] },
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
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={activeTab === 'passports' ? 'Savings Passports' : 'Green Ledger & Financial Audit'}
        breadcrumb={[
          'WattWise Demo Campus',
          'Savings & Reports',
          activeTab === 'passports' ? 'Savings Passports' : 'Green Ledger',
        ]}
        helpText="Green Ledger strictly separates Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive categories so unverified estimates are never presented as verified savings."
        description="Savings ledger keeping potential opportunities, estimates, measured differences, and verified demo results clearly separated."
        status="SIMULATED"
        statusSuffix="Separated Audit Accounting"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/mv-engine')}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
              title="Open technical Counterfactual Measurement & Verification workbench"
            >
              <FlaskConical className="h-3.5 w-3.5" /> Savings Verification (M&amp;V)
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" /> Export Ledger CSV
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
          { id: 'ledger', label: 'Green Ledger Audit', count: buildingScopedLedger.length },
          { id: 'passports', label: 'Savings Passports Registry', count: filteredPassports.length },
        ]}
      />

      {activeTab === 'passports' ? (
        filteredPassports.length === 0 ? (
          <EmptyState
            title="No Savings Passports in selected building scope"
            description="Switch the building selector to Entire Campus or record a verification run in the M&V Engine."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredPassports.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{p.id}</span>
                        <DataStatusBadge status={p.dataStatus} />
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900">
                        {p.building} — {p.circuit}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">{p.measurementBoundary}</p>
                    </div>
                    <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {p.resultStatus} (Demo)
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Adj. Baseline</div>
                      <div className="font-mono font-semibold tabular-nums text-slate-900">
                        {p.adjustedBaselineEnergyKwh} kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Post-Action</div>
                      <div className="font-mono font-semibold tabular-nums text-slate-900">
                        {p.postActionEnergyKwh} kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-emerald-700">Difference</div>
                      <div className="font-mono font-bold tabular-nums text-emerald-700">
                        {p.deviationKwh} kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500">Value / CO2</div>
                      <div className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatInr(p.costImpactInr)} · {p.co2ImpactKg} kg
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-mono text-[11px] text-slate-500">
                    {p.baselinePeriod} → {p.reportingPeriod}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPassportId(p.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5 text-emerald-300" /> Open Passport Certificate
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          {/* 1. Interactive Savings Lifecycle Pipeline */}
          <div className="ww-card border-[#E4E9ED] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="ww-label">
                  Savings Record Lifecycle &amp; Gate Separation
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Energy, financial, and carbon figures are kept strictly separated by tier. Select a
                  stage to filter or click any row below to inspect calculation methodology.
                </p>
              </div>
              <DataStatusBadge status="SIMULATED" labelSuffix="NO REAL-WORLD CLAIMS" />
            </div>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-5">
              {tierMetrics.map((t, idx) => {
                const isActive = statusFilter === t.tier;
                return (
                  <div key={t.tier} className="flex items-stretch gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStatusFilter(isActive ? 'ALL' : t.tier)}
                      className={`flex-1 rounded-md border border-l-4 ${t.accentBorder} p-3 text-left transition ${
                        isActive
                          ? 'border-[#087F78] bg-[#087F78]/[0.06] ring-1 ring-[#087F78]'
                          : 'border-[#E4E9ED] bg-[#F8FAFB] hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17263D]">
                          <span className={`h-2 w-2 rounded-full ${t.dotColor}`} />
                          {t.tier === 'Verified' ? 'Verified (Demo)' : t.tier}
                        </span>
                        <span className="rounded border border-[#E4E9ED] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          {t.count}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] leading-snug text-slate-500">{t.subtitle}</p>
                      <div className="mt-2.5 grid grid-cols-3 gap-1 border-t border-[#E4E9ED] pt-2 font-mono text-[10px] tabular-nums">
                        <div>
                          <div className="text-slate-400">kWh</div>
                          <div className="font-bold text-[#17263D]">{t.energyKwh}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">INR</div>
                          <div className="font-semibold text-[#17263D]">
                            {formatInr(t.costInr)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">CO2</div>
                          <div className="font-semibold text-[#17263D]">{t.co2Kg} kg</div>
                        </div>
                      </div>
                    </button>
                    {idx < 3 && (
                      <ArrowRight className="hidden self-center h-3.5 w-3.5 shrink-0 text-slate-400 lg:block" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Distinct Tier Sections (Never mixing Estimated and Verified totals) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {tierMetrics.map((sec) => (
              <div
                key={sec.tier}
                className={`ww-card border-[#E4E9ED] border-t-2 ${sec.accentBorder.replace(
                  'border-l-',
                  'border-t-'
                )} bg-white p-4 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {sec.badgeText}
                    </span>
                    <span className="rounded bg-[#F5F7F8] border border-[#E4E9ED] px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      {sec.count}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#17263D]">{sec.heading}</h3>

                  <div className="mt-3 space-y-1.5 border-y border-[#E4E9ED] py-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Sparkles className="h-3 w-3 text-[#087F78]" /> Energy
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#17263D]">
                        {sec.energyKwh} kWh
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <IndianRupee className="h-3 w-3 text-[#087F78]" /> Indicative Cost
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#17263D]">
                        {formatInr(sec.costInr)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Leaf className="h-3 w-3 text-[#159B77]" /> Est. Carbon
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#17263D]">
                        {sec.co2Kg} kg CO2
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {sec.entries.length === 0 ? (
                      <p className="text-[11px] italic text-slate-400">
                        No entries in {sec.heading} for this building filter.
                      </p>
                    ) : (
                      sec.entries.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedLedgerId(item.id)}
                          className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] transition ${
                            selectedEntry?.id === item.id
                              ? 'border-[#087F78] bg-[#087F78]/[0.06]'
                              : 'border-[#E4E9ED] bg-[#F8FAFB] hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span className="font-semibold text-slate-600">{item.id}</span>
                            <span className="font-bold text-[#17263D]">
                              {entryPrimaryKwh(item)} kWh
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-medium text-slate-800">
                            {item.buildingName} · {item.circuitName}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 3. Selected Record Summary & Expandable Calculation Inputs / Methodology */}
          {selectedEntry && inspectorDetails && (
            <div className="space-y-4">
              <div className="ww-card border-[#E4E9ED] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {selectedEntry.id}
                      </span>
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${
                          LEDGER_BADGE[selectedEntry.ledgerStatus]
                        }`}
                      >
                        {selectedEntry.ledgerStatus === 'Verified'
                          ? 'Verified (Demo)'
                          : selectedEntry.ledgerStatus}
                      </span>
                      <DataStatusBadge status={selectedEntry.dataStatus} />
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-[#17263D]">
                      {selectedEntry.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedEntry.buildingName} — {selectedEntry.circuitName} · Anomaly:{' '}
                      <code className="font-mono">{selectedEntry.anomalyId}</code>
                      {selectedEntry.actionId && (
                        <>
                          {' '}
                          · Action: <code className="font-mono">{selectedEntry.actionId}</code>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3 rounded-lg border border-[#E4E9ED] bg-[#F8FAFB] px-3.5 py-2 text-xs font-mono">
                      <div>
                        <span className="block text-[10px] uppercase text-slate-500 font-sans">Difference</span>
                        <strong className="text-sm text-[#087F78]">{inspectorDetails.kwhDiff} kWh</strong>
                      </div>
                      <div className="h-6 w-px bg-[#E4E9ED]" />
                      <div>
                        <span className="block text-[10px] uppercase text-slate-500 font-sans">Cost Impact</span>
                        <strong className="text-sm text-[#17263D]">{formatInr(inspectorDetails.computedCost)}</strong>
                      </div>
                      <div className="h-6 w-px bg-[#E4E9ED]" />
                      <div>
                        <span className="block text-[10px] uppercase text-slate-500 font-sans">CO2 Impact</span>
                        <strong className="text-sm text-[#17263D]">{inspectorDetails.computedCo2} kg</strong>
                      </div>
                    </div>

                    {selectedEntry.passportId && (
                      <button
                        type="button"
                        onClick={() => setSelectedPassportId(selectedEntry.passportId!)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#17263D] px-3 py-2 text-xs font-medium text-white hover:bg-[#213554]"
                      >
                        <BookOpenCheck className="h-3.5 w-3.5 text-[#159B77]" /> Open Passport{' '}
                        {selectedEntry.passportId}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <DisclosureSection
                title={`Calculation Inputs, Formula & Status Transition Audit (${selectedEntry.id})`}
                subtitle="Counterfactual baseline equation, tariff & CO2 conversion factor versions, and recorded action trail"
                badge={selectedEntry.ledgerStatus}
                defaultOpen={false}
              >
                {/* Formula Highlight Banner */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#159B77]/30 bg-[#159B77]/10 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[#17263D]">
                    <Calculator className="h-4 w-4 text-[#087F78]" />
                    <span className="font-mono">
                      Diff ({inspectorDetails.kwhDiff} kWh) = Expected Energy Use / Adjusted Baseline (
                      {inspectorDetails.adjBaselineKwh} kWh) − Post-Action Measured (
                      {inspectorDetails.postActionKwh} kWh)
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#087F78]">
                    ₹{inspectorDetails.computedCost} = {inspectorDetails.kwhDiff} × ₹
                    {inspectorDetails.appliedTariffRate}/kWh · {inspectorDetails.computedCo2} kg CO2 ={' '}
                    {inspectorDetails.kwhDiff} × {inspectorDetails.appliedEf} kg/kWh
                  </span>
                </div>

                {/* 7-Field Financial & Environmental Comparison Cards */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 text-xs">
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">Adj. Counterfactual</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      {inspectorDetails.adjBaselineKwh} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">Post-Action Energy</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      {inspectorDetails.postActionKwh} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#087F78]/30 bg-[#087F78]/10 p-3">
                    <div className="text-[10px] uppercase text-[#087F78]">kWh Difference</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#087F78]">
                      {inspectorDetails.kwhDiff} kWh
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">Applicable Tariff</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      ₹{inspectorDetails.appliedTariffRate}/kWh
                    </div>
                    <div className="text-[10px] text-slate-500">{tariff.version}</div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">Indicative Cost</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      {formatInr(inspectorDetails.computedCost)}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">CO2 Conversion Factor</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      {inspectorDetails.appliedEf} kg
                    </div>
                    <div className="text-[10px] text-slate-500">{emissionFactor.version}</div>
                  </div>
                  <div className="rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3">
                    <div className="text-[10px] uppercase text-slate-500">Est. CO2 Impact</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[#17263D]">
                      {inspectorDetails.computedCo2} kg
                    </div>
                  </div>
                </div>

                {/* Status Transition Rationale */}
                <div className="mt-4 rounded-md border border-[#E4E9ED] bg-[#F8FAFB] p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#17263D]">
                    <HelpCircle className="h-3.5 w-3.5 text-[#087F78]" />
                    Reason Behind Current Status ({selectedEntry.ledgerStatus})
                  </div>
                  <p className="mt-1 text-slate-700">{inspectorDetails.transitionReason}</p>
                  {inspectorDetails.action?.history && inspectorDetails.action.history.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {inspectorDetails.action.history.map((h, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded border border-[#E4E9ED] bg-white px-2 py-1 text-[11px] text-slate-700"
                        >
                          <strong className="font-mono text-[10px] text-[#087F78]">
                            {h.stage}
                          </strong>
                          <span>{h.actor}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {h.timestamp.slice(0, 16).replace('T', ' ')}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </DisclosureSection>
            </div>
          )}

          {/* Charts */}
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

          {/* Filter & Consolidated Audit Table */}
          <div className="ww-card border-[#E4E9ED] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9ED] px-4 py-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={globalBuildingId}
                  onChange={(e) => setGlobalBuildingId(e.target.value)}
                  aria-label="Filter Green Ledger by building"
                  className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-[#17263D]"
                >
                  <option value="ALL">All 5 Buildings</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter Green Ledger by tier"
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
              <span className="text-xs text-slate-500">
                Showing {filtered.length} compact audit row{filtered.length === 1 ? '' : 's'} ·
                Click any row to inspect calculation breakdown
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No ledger records match active filters"
                  description="Reset filters to view entries across all five lifecycle tiers."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalBuildingId('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Reset Filters
                    </button>
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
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
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((entry) => {
                      const isSel = selectedEntry?.id === entry.id;
                      return (
                        <tr
                          key={entry.id}
                          onClick={() => setSelectedLedgerId(entry.id)}
                          className={`cursor-pointer transition ${
                            isSel ? 'bg-emerald-50/50' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold text-slate-600">
                                {entry.id}
                              </span>
                              <DataStatusBadge status={entry.dataStatus} />
                            </div>
                            <div className="mt-0.5 font-semibold text-slate-900">{entry.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {entry.buildingName} · {entry.circuitName} · {entry.anomalyId}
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
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {entry.potentialKwh} kWh
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {entry.estimatedKwh} kWh
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {entry.measuredDifferenceKwh} kWh
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700 tabular-nums">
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
                                className="inline-flex items-center gap-1 rounded-md bg-[#0B1E36] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-slate-800"
                              >
                                <BookOpenCheck className="h-3.5 w-3.5 text-emerald-300" />{' '}
                                {entry.passportId}
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">Pending M&amp;V</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
