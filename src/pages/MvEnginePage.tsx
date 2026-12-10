import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, Calculator, FlaskConical, Info, RotateCcw } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { computeCounterfactualVerification } from '../services/baselineService';
import { calculateCostInr, formatInr } from '../services/financialService';
import { calculateCo2Kg } from '../services/carbonService';
import type { Verification } from '../types/domain';

export const MvEnginePage: React.FC = () => {
  const {
    actions,
    anomalies,
    circuits,
    verifications,
    passports,
    tariff,
    emissionFactor,
    permissions,
    executeVerification,
    setSelectedPassportId,
  } = useWattWise();

  const navigate = useNavigate();
  const [selectedActionId, setSelectedActionId] = useState<string>(actions[0]?.id ?? '');
  const [baselineStart, setBaselineStart] = useState('2026-12-05T19:00');
  const [baselineEnd, setBaselineEnd] = useState('2026-12-05T23:00');
  const [reportingStart, setReportingStart] = useState('2026-12-06T19:00');
  const [reportingEnd, setReportingEnd] = useState('2026-12-06T23:00');

  // Default dossier illustrative scenario: 7.4 - 0.2 = 7.2 kWh adjusted baseline, 1.2 kWh post-action => 6.0 kWh, ₹48, 4.05 kg CO2
  const [unadjustedBaselineKwh, setUnadjustedBaselineKwh] = useState<number>(7.4);
  const [scheduleAdjustmentKwh, setScheduleAdjustmentKwh] = useState<number>(-0.2);
  const [operatingHoursAdjustmentKwh, setOperatingHoursAdjustmentKwh] = useState<number>(0);
  const [weatherOccupancyAdjustmentKwh, setWeatherOccupancyAdjustmentKwh] = useState<number>(0);
  const [postActionKwh, setPostActionKwh] = useState<number>(1.2);
  const [missingDataTreatment, setMissingDataTreatment] =
    useState<Verification['missingDataTreatment']>('Linear Interpolation (Capped 30m)');
  const [dataCompletenessPct, setDataCompletenessPct] = useState<number>(100);
  const [notes, setNotes] = useState(
    'Default illustrative dossier scenario (Academic Block classroom lighting sweep).'
  );

  const selectedAction =
    actions.find((a) => a.id === selectedActionId) ?? actions[0] ?? null;

  const preview = useMemo(() => {
    const { adjustedCounterfactualBaselineKwh, savingsKwh } =
      computeCounterfactualVerification({
        unadjustedBaselineKwh,
        scheduleAdjustmentKwh,
        operatingHoursAdjustmentKwh,
        weatherOrOccupancyAdjustmentKwh: weatherOccupancyAdjustmentKwh,
        postActionMeasuredEnergyKwh: postActionKwh,
      });
    const costImpactInr = calculateCostInr(Math.max(0, savingsKwh), tariff);
    const co2ImpactKg = calculateCo2Kg(Math.max(0, savingsKwh), emissionFactor);
    return {
      adjustedCounterfactualBaselineKwh,
      savingsKwh,
      costImpactInr,
      co2ImpactKg,
    };
  }, [
    unadjustedBaselineKwh,
    scheduleAdjustmentKwh,
    operatingHoursAdjustmentKwh,
    weatherOccupancyAdjustmentKwh,
    postActionKwh,
    tariff,
    emissionFactor,
  ]);

  const loadDossierExample = () => {
    setBaselineStart('2026-12-05T19:00');
    setBaselineEnd('2026-12-05T23:00');
    setReportingStart('2026-12-06T19:00');
    setReportingEnd('2026-12-06T23:00');
    setUnadjustedBaselineKwh(7.4);
    setScheduleAdjustmentKwh(-0.2);
    setOperatingHoursAdjustmentKwh(0);
    setWeatherOccupancyAdjustmentKwh(0);
    setPostActionKwh(1.2);
    setDataCompletenessPct(100);
    setNotes('Dossier illustrative scenario: 7.2 kWh adjusted baseline vs 1.2 kWh post-action.');
  };

  const handleRunVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAction) return;
    const anomaly = anomalies.find((a) => a.id === selectedAction.anomalyId);
    const circuit = circuits.find((c) => c.id === selectedAction.circuitId);

    executeVerification({
      action: selectedAction,
      anomaly,
      circuit,
      baselinePeriodStart: `${baselineStart}:00+05:30`,
      baselinePeriodEnd: `${baselineEnd}:00+05:30`,
      reportingPeriodStart: `${reportingStart}:00+05:30`,
      reportingPeriodEnd: `${reportingEnd}:00+05:30`,
      unadjustedBaselineKwh,
      scheduleAdjustmentKwh,
      operatingHoursAdjustmentKwh,
      weatherOrOccupancyAdjustmentKwh: weatherOccupancyAdjustmentKwh,
      postActionMeasuredEnergyKwh: postActionKwh,
      missingDataTreatment,
      dataCompletenessPct,
      notes,
    });
  };

  return (
    <div>
      <PageHeader
        title="Savings Verification (M&amp;V Engine)"
        breadcrumb={['WattWise Demo Campus', 'Savings & Reports', 'Green Ledger', 'Savings Verification']}
        helpText="Technical Measurement & Verification (M&V) module: compares Expected Energy Use (adjusted counterfactual baseline) against reporting-period metered energy."
        description="Expected Energy Use (counterfactual baseline) verification kept strictly separate from anomaly detection alerts."
        status="SIMULATED"
        statusSuffix="WW-MV-COUNTERFACTUAL-v1.0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/ledger')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <BookOpenCheck className="h-3.5 w-3.5 text-teal-600" /> Back to Green Ledger
            </button>
            <button
              onClick={loadDossierExample}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Load 7.2 → 1.2 kWh Example
            </button>
          </div>
        }
      />

      {/* Methodology Note */}
      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
        <div>
          <strong>Core Formula:</strong>{' '}
          <code className="font-mono font-semibold">
            Savings (kWh) = Expected Energy Use (Adjusted Counterfactual Baseline) − Post-Action Measured Energy
          </code>
          . Detection baselines spot unusual consumption; expected energy use incorporates schedule,
          operating-hours, and occupancy/weather adjustments for reproducible savings verification.
          Entire calculation remains <strong>SIMULATED</strong>.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calculator Form */}
        <form
          onSubmit={handleRunVerification}
          className="ww-card border-[#E4E9ED] bg-white p-6 space-y-4 lg:col-span-7 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#E4E9ED] pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#087F78]" />
              <h2 className="ww-section-heading">
                Counterfactual Verification Workbench
              </h2>
            </div>
            <DataStatusBadge status="SIMULATED" />
          </div>

          <div>
            <label className="block text-slate-600 mb-1">Target Action / Measurement Boundary</label>
            <select
              value={selectedAction?.id ?? ''}
              onChange={(e) => setSelectedActionId(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 font-medium"
            >
              {actions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.buildingName} — {a.circuitName} ({a.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-slate-600 mb-1">Baseline Period Start (IST)</label>
              <input
                type="datetime-local"
                value={baselineStart}
                onChange={(e) => setBaselineStart(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Baseline Period End (IST)</label>
              <input
                type="datetime-local"
                value={baselineEnd}
                onChange={(e) => setBaselineEnd(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Reporting Period Start (IST)</label>
              <input
                type="datetime-local"
                value={reportingStart}
                onChange={(e) => setReportingStart(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Reporting Period End (IST)</label>
              <input
                type="datetime-local"
                value={reportingEnd}
                onChange={(e) => setReportingEnd(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-slate-600 mb-1">Unadjusted Baseline (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={unadjustedBaselineKwh}
                onChange={(e) => setUnadjustedBaselineKwh(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Schedule Adj. (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={scheduleAdjustmentKwh}
                onChange={(e) => setScheduleAdjustmentKwh(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Operating-Hrs Adj. (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={operatingHoursAdjustmentKwh}
                onChange={(e) => setOperatingHoursAdjustmentKwh(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Occupancy / Weather Adj.</label>
              <input
                type="number"
                step="0.1"
                value={weatherOccupancyAdjustmentKwh}
                onChange={(e) => setWeatherOccupancyAdjustmentKwh(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Post-Action Energy (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={postActionKwh}
                onChange={(e) => setPostActionKwh(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Data Completeness (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={dataCompletenessPct}
                onChange={(e) => setDataCompletenessPct(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-slate-600 mb-1">Missing-Data Treatment</label>
              <select
                value={missingDataTreatment}
                onChange={(e) =>
                  setMissingDataTreatment(e.target.value as Verification['missingDataTreatment'])
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="Linear Interpolation (Capped 30m)">
                  Linear Interpolation (Capped 30m)
                </option>
                <option value="Excluded Interval">Excluded Interval</option>
                <option value="Counterfactual Carryover">Counterfactual Carryover</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Audit Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!permissions.canRunVerification || !selectedAction}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#087F78] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#066963] disabled:opacity-40"
          >
            <FlaskConical className="h-4 w-4" /> Record Verification &amp; Mint Savings Passport (SIMULATED)
          </button>
          {!permissions.canRunVerification && (
            <p className="text-[11px] text-amber-700">
              Switch demo role to <strong>Action Approver</strong> or <strong>Administrator</strong> to
              record new M&amp;V verifications.
            </p>
          )}
        </form>

        {/* Live Calculation Preview & Historical Verifications */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2.5">
              <h2 className="text-sm font-semibold text-emerald-950">
                Auditable Calculation Breakdown
              </h2>
              <DataStatusBadge status="SIMULATED" />
            </div>

            {/* Highlighted Formula Box */}
            <div className="mt-3 rounded border border-emerald-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-700 space-y-1">
              <div>
                <span className="text-slate-400">1.</span> {unadjustedBaselineKwh} + (
                {scheduleAdjustmentKwh}) + ({operatingHoursAdjustmentKwh}) + (
                {weatherOccupancyAdjustmentKwh}) ={' '}
                <strong className="text-slate-900">
                  {preview.adjustedCounterfactualBaselineKwh} kWh
                </strong>
              </div>
              <div>
                <span className="text-slate-400">2.</span> {preview.adjustedCounterfactualBaselineKwh}{' '}
                − {postActionKwh} ={' '}
                <strong className="text-emerald-700">{preview.savingsKwh} kWh</strong>
              </div>
              <div>
                <span className="text-slate-400">3.</span> {preview.savingsKwh} kWh × ₹
                {tariff.marginalRateInrPerKwh} ={' '}
                <strong className="text-slate-900">{formatInr(preview.costImpactInr)}</strong> ·{' '}
                {preview.savingsKwh} × {emissionFactor.kgCo2PerKwh} ={' '}
                <strong className="text-slate-900">{preview.co2ImpactKg} kg CO2</strong>
              </div>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-600">Adjusted Counterfactual Baseline</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900">
                  {preview.adjustedCounterfactualBaselineKwh} kWh
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Post-Action Measured Energy</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900">
                  {postActionKwh} kWh
                </dd>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-2 text-sm">
                <dt className="font-semibold text-emerald-950">kWh Difference (Simulated)</dt>
                <dd className="font-mono font-bold tabular-nums text-emerald-700">
                  {preview.savingsKwh} kWh
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">
                  Applicable Tariff ({tariff.version} @ ₹{tariff.marginalRateInrPerKwh}/kWh)
                </dt>
                <dd className="font-mono font-bold tabular-nums text-slate-900">
                  {formatInr(preview.costImpactInr)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">
                  Emission Factor ({emissionFactor.version} @ {emissionFactor.kgCo2PerKwh} kg/kWh)
                </dt>
                <dd className="font-mono font-bold tabular-nums text-slate-900">
                  {preview.co2ImpactKg} kg CO2
                </dd>
              </div>
              <div className="flex justify-between pt-1 text-[11px] text-slate-500">
                <dt>Completeness Gate (&ge;85%)</dt>
                <dd className="font-semibold text-slate-800">
                  {dataCompletenessPct >= 85 ? 'Passes → Verified (Demo)' : 'Fails → Inconclusive'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Recorded Verification Runs ({verifications.length})
            </h2>
            <div className="space-y-2.5">
              {verifications.map((v) => {
                const passport = passports.find((p) => p.verificationId === v.id);
                return (
                  <div
                    key={v.id}
                    className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-700">{v.id}</span>
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {v.resultStatus} (SIMULATED)
                      </span>
                    </div>
                    <div className="mt-1 text-slate-700">{v.measurementBoundary}</div>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span>
                        {v.adjustedCounterfactualBaselineKwh} − {v.postActionMeasuredEnergyKwh} ={' '}
                        <strong className="text-emerald-700">{v.savingsKwh} kWh</strong>
                      </span>
                      <span>
                        {formatInr(v.costImpactInr)} · {v.co2ImpactKg} kg
                      </span>
                    </div>
                    {passport && (
                      <button
                        onClick={() => setSelectedPassportId(passport.id)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1E36] hover:underline"
                      >
                        <BookOpenCheck className="h-3.5 w-3.5 text-emerald-700" /> View Passport{' '}
                        {passport.id}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
