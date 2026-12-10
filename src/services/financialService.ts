import type { CommercialAssumptions, Tariff } from '../types/domain';

export function calculateCostInr(energyKwh: number, tariff: Tariff): number {
  if (!Number.isFinite(energyKwh) || energyKwh <= 0) return 0;
  return Number((energyKwh * tariff.marginalRateInrPerKwh).toFixed(2));
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export interface CommercialScenarioResult {
  savingsRatePct: number;
  grossAnnualSavingsInr: number;
  annualSaasFeeInr: number;
  rawPerformanceFeeInr: number;
  cappedPerformanceFeeInr: number;
  isCapApplied: boolean;
  totalPlatformFeeInr: number;
  hardwareAndInstallCostInr: number;
  totalCustomerCostYear1Inr: number;
  customerRetainedValueInr: number;
  netCustomerBenefitYear1Inr: number;
  customerNetRoiPct: number;
  illustrativePaybackMonths: number | null;
  capexPaybackMonths: number | null;
}

export function computeCommercialScenario(
  assumptions: CommercialAssumptions,
  savingsRatePct: number
): CommercialScenarioResult {
  const grossAnnualSavingsInr = Math.round(
    assumptions.annualElectricityBillInr * (savingsRatePct / 100)
  );
  const annualSaasFeeInr = Math.round(
    assumptions.buildingCount * assumptions.annualSaasPerBuildingInr
  );
  const rawPerformanceFeeInr = Math.round(
    grossAnnualSavingsInr * (assumptions.performanceFeePct / 100)
  );
  const cappedPerformanceFeeInr = Math.min(
    rawPerformanceFeeInr,
    assumptions.annualPerformanceFeeCapInr
  );
  const isCapApplied = rawPerformanceFeeInr > assumptions.annualPerformanceFeeCapInr;
  const totalPlatformFeeInr = annualSaasFeeInr + cappedPerformanceFeeInr;
  const hardwareAndInstallCostInr = Math.max(
    0,
    Math.round(assumptions.hardwareAndInstallCostInr ?? 0)
  );
  const totalCustomerCostYear1Inr = totalPlatformFeeInr + hardwareAndInstallCostInr;
  const customerRetainedValueInr = grossAnnualSavingsInr - totalPlatformFeeInr;
  const netCustomerBenefitYear1Inr = grossAnnualSavingsInr - totalCustomerCostYear1Inr;
  const customerNetRoiPct =
    totalCustomerCostYear1Inr > 0
      ? Number(((netCustomerBenefitYear1Inr / totalCustomerCostYear1Inr) * 100).toFixed(1))
      : 0;
  const illustrativePaybackMonths =
    grossAnnualSavingsInr > 0
      ? Number(((totalPlatformFeeInr / grossAnnualSavingsInr) * 12).toFixed(1))
      : null;
  const capexPaybackMonths =
    customerRetainedValueInr > 0
      ? hardwareAndInstallCostInr > 0
        ? Number(((hardwareAndInstallCostInr / customerRetainedValueInr) * 12).toFixed(1))
        : illustrativePaybackMonths
      : null;

  return {
    savingsRatePct,
    grossAnnualSavingsInr,
    annualSaasFeeInr,
    rawPerformanceFeeInr,
    cappedPerformanceFeeInr,
    isCapApplied,
    totalPlatformFeeInr,
    hardwareAndInstallCostInr,
    totalCustomerCostYear1Inr,
    customerRetainedValueInr,
    netCustomerBenefitYear1Inr,
    customerNetRoiPct,
    illustrativePaybackMonths,
    capexPaybackMonths,
  };
}
