import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Calculator,
  Clock,
  IndianRupee,
  Info,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { KpiCard } from '../components/common/KpiCard';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { computeCommercialScenario, formatInr } from '../services/financialService';

export const CommercialCalculatorPage: React.FC = () => {
  const { commercialAssumptions, updateCommercialAssumptions } = useWattWise();

  const hardwareCost = commercialAssumptions.hardwareAndInstallCostInr ?? 0;

  const activeResult = useMemo(
    () =>
      computeCommercialScenario(
        commercialAssumptions,
        commercialAssumptions.selectedSavingsRatePct
      ),
    [commercialAssumptions]
  );

  const sensitivityScenarios = useMemo(
    () => [2, 5, 8].map((rate) => computeCommercialScenario(commercialAssumptions, rate)),
    [commercialAssumptions]
  );

  const handleResetDefaults = () => {
    updateCommercialAssumptions({
      buildingCount: 5,
      annualElectricityBillInr: 4800000,
      annualSaasPerBuildingInr: 30000,
      performanceFeePct: 20,
      annualPerformanceFeeCapInr: 500000,
      selectedSavingsRatePct: 5,
      hardwareAndInstallCostInr: 0,
      hardwareAndInstallExclusionNote:
        'Default model sets Hardware & Installation to ₹0 (SaaS + verified savings fee only); enter capex above to model turnkey retrofit payback.',
    });
  };

  const chartOption: EChartsOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: {
        data: [
          'Gross Savings (₹)',
          'Total Customer Cost Yr 1 (₹)',
          'Net Customer Benefit Yr 1 (₹)',
        ],
        bottom: 0,
      },
      grid: { left: 72, right: 20, top: 20, bottom: 44 },
      xAxis: {
        type: 'category',
        data: sensitivityScenarios.map((s) => `${s.savingsRatePct}% Case`),
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          fontSize: 10,
          color: '#64748b',
          formatter: (val: number) => `₹${(val / 100000).toFixed(1)}L`,
        },
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Gross Savings (₹)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#64748b', borderRadius: [6, 6, 0, 0] },
          data: sensitivityScenarios.map((s) => s.grossAnnualSavingsInr),
        },
        {
          name: 'Total Customer Cost Yr 1 (₹)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#101C2C', borderRadius: [6, 6, 0, 0] },
          data: sensitivityScenarios.map((s) => s.totalCustomerCostYear1Inr),
        },
        {
          name: 'Net Customer Benefit Yr 1 (₹)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#0D9488', borderRadius: [6, 6, 0, 0] },
          data: sensitivityScenarios.map((s) => s.netCustomerBenefitYear1Inr),
        },
      ],
    }),
    [sensitivityScenarios]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial &amp; Commercial Calculator"
        breadcrumb={['WattWise Demo Campus', 'System', 'Commercial Calculator']}
        description="Interactive campus unit-economics model computing Gross Savings, SaaS + Capped Performance Fees, Retained Benefit, Hardware Capex Payback, and 2% / 5% / 8% sensitivities."
        status="PROPOSED"
        statusSuffix="Interactive Financial Model"
        actions={
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium text-[#17263D] hover:bg-[#F5F7F8] shadow-2xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Dossier Defaults
          </button>
        }
      />

      {/* Explicit Disclosure Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <strong>Disclosure of Illustrative Assumptions:</strong> Inputs and outputs on this screen
          reflect proposed commercial pricing formulas from the WattWise business case — not
          contracted rates or realized customer savings. Default values assume{' '}
          <span className="font-mono">₹30,000/building/year</span> SaaS +{' '}
          <span className="font-mono">20%</span> performance fee on verified savings capped at{' '}
          <span className="font-mono">₹5,00,000/year</span>.
        </div>
      </div>

      {/* Headline Financial Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        <KpiCard
          size="compact"
          label="Gross Savings"
          value={formatInr(activeResult.grossAnnualSavingsInr)}
          subtext={`${activeResult.savingsRatePct}% of annual bill`}
          status="ESTIMATED"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          size="compact"
          label="Annual SaaS Fee"
          value={formatInr(activeResult.annualSaasFeeInr)}
          subtext={`${commercialAssumptions.buildingCount} bldgs × ${formatInr(
            commercialAssumptions.annualSaasPerBuildingInr
          )}`}
          status="PROPOSED"
        />
        <KpiCard
          size="compact"
          label="Performance Fee"
          value={formatInr(activeResult.cappedPerformanceFeeInr)}
          subtext={
            activeResult.isCapApplied
              ? `Capped at ${formatInr(commercialAssumptions.annualPerformanceFeeCapInr)}`
              : `${commercialAssumptions.performanceFeePct}% of gross`
          }
          status="PROPOSED"
        />
        <KpiCard
          size="compact"
          label="Retained Benefit"
          value={formatInr(activeResult.customerRetainedValueInr)}
          subtext="Gross − platform fees"
          status="ESTIMATED"
          accent={activeResult.customerRetainedValueInr >= 0 ? 'teal' : 'red'}
        />
        <KpiCard
          size="compact"
          label="Total Customer Cost"
          value={formatInr(activeResult.totalCustomerCostYear1Inr)}
          subtext={`Fees + ${formatInr(activeResult.hardwareAndInstallCostInr)} hardware`}
          status="PROPOSED"
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <KpiCard
          size="compact"
          label="Net Benefit (Yr 1)"
          value={formatInr(activeResult.netCustomerBenefitYear1Inr)}
          subtext={`Year-1 ROI: ${activeResult.customerNetRoiPct}%`}
          status="ESTIMATED"
          accent={activeResult.netCustomerBenefitYear1Inr >= 0 ? 'teal' : 'red'}
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiCard
          size="compact"
          label="Payback Period"
          value={
            activeResult.capexPaybackMonths !== null
              ? `${activeResult.capexPaybackMonths} mos`
              : 'Not Calculable'
          }
          subtext={
            hardwareCost > 0
              ? 'Hardware recovery at retained rate'
              : 'Platform fee breakeven (excl. hardware)'
          }
          status="ESTIMATED"
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* Interactive Inputs + Formula Breakdown & Sensitivity Scenarios */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editable Commercial Assumptions */}
        <div className="ww-card border-[#E4E9ED] bg-white p-5 space-y-4 text-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E4E9ED] pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#087F78]" />
              <h2 className="ww-section-heading">Editable Model Assumptions</h2>
            </div>
            <DataStatusBadge status="PROPOSED" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-slate-600">Number of Buildings</label>
              <input
                type="number"
                min="1"
                max="100"
                value={commercialAssumptions.buildingCount}
                onChange={(e) =>
                  updateCommercialAssumptions({
                    ...commercialAssumptions,
                    buildingCount: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Assumed Savings Rate (%)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={commercialAssumptions.selectedSavingsRatePct}
                  onChange={(e) =>
                    updateCommercialAssumptions({
                      ...commercialAssumptions,
                      selectedSavingsRatePct: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-20 rounded border border-slate-300 px-2 py-1.5 font-mono font-semibold"
                />
                <div className="flex gap-1">
                  {[2, 5, 8].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        updateCommercialAssumptions({
                          ...commercialAssumptions,
                          selectedSavingsRatePct: pct,
                        })
                      }
                      className={`rounded border px-2 py-1 font-mono text-[11px] font-semibold ${
                        commercialAssumptions.selectedSavingsRatePct === pct
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Annual Electricity Bill (₹)
              </label>
              <input
                type="number"
                step="100000"
                min="0"
                value={commercialAssumptions.annualElectricityBillInr}
                onChange={(e) =>
                  updateCommercialAssumptions({
                    ...commercialAssumptions,
                    annualElectricityBillInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Annual SaaS / Building (₹)
              </label>
              <input
                type="number"
                step="5000"
                min="0"
                value={commercialAssumptions.annualSaasPerBuildingInr}
                onChange={(e) =>
                  updateCommercialAssumptions({
                    ...commercialAssumptions,
                    annualSaasPerBuildingInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600">Performance Fee (%)</label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={commercialAssumptions.performanceFeePct}
                onChange={(e) =>
                  updateCommercialAssumptions({
                    ...commercialAssumptions,
                    performanceFeePct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Annual Performance Fee Cap (₹)
              </label>
              <input
                type="number"
                step="25000"
                min="0"
                value={commercialAssumptions.annualPerformanceFeeCapInr}
                onChange={(e) =>
                  updateCommercialAssumptions({
                    ...commercialAssumptions,
                    annualPerformanceFeeCapInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-600">
              Hardware &amp; Installation Costs (Year-1 Capex, ₹)
            </label>
            <input
              type="number"
              step="25000"
              min="0"
              value={hardwareCost}
              onChange={(e) =>
                updateCommercialAssumptions({
                  ...commercialAssumptions,
                  hardwareAndInstallCostInr: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold"
            />
          </div>

          {/* Live Financial Formula Card */}
          <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-950">
              Transparent Financial Calculation
            </div>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-600">Gross = Bill × Savings%</span>
              <span className="font-semibold text-slate-900">
                {formatInr(activeResult.grossAnnualSavingsInr)}
              </span>
            </div>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-600">Platform Fee = SaaS + min(Perf%, Cap)</span>
              <span className="font-semibold text-slate-900">
                {formatInr(activeResult.totalPlatformFeeInr)}
              </span>
            </div>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-600">Retained = Gross − Platform Fee</span>
              <span className="font-semibold text-emerald-800">
                {formatInr(activeResult.customerRetainedValueInr)}
              </span>
            </div>
            <div className="flex justify-between border-t border-emerald-200 pt-1.5 font-mono text-[11px]">
              <span className="text-slate-600">Net Yr-1 = Gross − (Fee + Hardware)</span>
              <span
                className={`font-bold ${
                  activeResult.netCustomerBenefitYear1Inr >= 0
                    ? 'text-emerald-800'
                    : 'text-red-700'
                }`}
              >
                {formatInr(activeResult.netCustomerBenefitYear1Inr)}
              </span>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
            <strong>Assumptions Disclosure:</strong> {commercialAssumptions.hardwareAndInstallExclusionNote}{' '}
            Payback period displays Year-1 fee breakeven when Hardware Capex is ₹0, or Hardware
            recovery months (<span className="font-mono">Capex ÷ Annual Retained Benefit × 12</span>)
            when Hardware Capex &gt; ₹0 and Retained Benefit &gt; 0.
          </div>
        </div>

        {/* 2%, 5%, 8% Sensitivity Chart & Audit Table */}
        <div className="space-y-5 lg:col-span-7">
          <ChartCard
            title="2% / 5% / 8% Savings Sensitivity Scenarios"
            subtitle="Comparison of Gross Savings, Total Customer Cost (Yr 1), and Net Customer Benefit (Yr 1)"
            unit="INR (₹)"
            dateRangeLabel="Proposed Pricing Model"
            status="PROPOSED"
            exportFileName="wattwise_commercial_sensitivity"
          >
            {(bind) => <EChartsWrapper option={chartOption} height={260} onChartReady={bind} />}
          </ChartCard>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Sensitivity Audit Table (2% · 5% · 8%)
              </h2>
              <DataStatusBadge status="ESTIMATED" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                    <th className="px-2.5 py-2">Scenario</th>
                    <th className="px-2.5 py-2 text-right">Gross Savings</th>
                    <th className="px-2.5 py-2 text-right">SaaS Fee</th>
                    <th className="px-2.5 py-2 text-right">Perf Fee</th>
                    <th className="px-2.5 py-2 text-right">Retained</th>
                    <th className="px-2.5 py-2 text-right">Total Cost</th>
                    <th className="px-2.5 py-2 text-right">Net Yr-1</th>
                    <th className="px-2.5 py-2 text-right">Payback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sensitivityScenarios.map((s) => (
                    <tr
                      key={s.savingsRatePct}
                      className={
                        s.savingsRatePct === commercialAssumptions.selectedSavingsRatePct
                          ? 'bg-emerald-50/60 font-medium'
                          : ''
                      }
                    >
                      <td className="px-2.5 py-2 font-semibold text-slate-900">
                        {s.savingsRatePct}% Savings
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatInr(s.grossAnnualSavingsInr)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatInr(s.annualSaasFeeInr)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatInr(s.cappedPerformanceFeeInr)}
                        {s.isCapApplied ? ' *' : ''}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums text-emerald-800">
                        {formatInr(s.customerRetainedValueInr)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {formatInr(s.totalCustomerCostYear1Inr)}
                      </td>
                      <td
                        className={`px-2.5 py-2 text-right font-mono font-bold tabular-nums ${
                          s.netCustomerBenefitYear1Inr >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatInr(s.netCustomerBenefitYear1Inr)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                        {s.capexPaybackMonths !== null ? `${s.capexPaybackMonths}m` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[10px] text-slate-400">
              * Performance fee capped at {formatInr(commercialAssumptions.annualPerformanceFeeCapInr)}/year.
              All figures illustrative projections only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
