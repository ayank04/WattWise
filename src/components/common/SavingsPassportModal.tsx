import React from 'react';
import { Calculator, Download, FileCheck2, Printer, ShieldCheck, X } from 'lucide-react';
import type { SavingsPassport } from '../../types/domain';
import { DataStatusBadge, SeverityBadge } from './StatusBadge';
import { downloadCsv } from '../../services/exportService';
import { formatInr } from '../../services/financialService';

interface SavingsPassportModalProps {
  passport: SavingsPassport | null;
  onClose: () => void;
  presentationActive?: boolean;
}

export const SavingsPassportModal: React.FC<SavingsPassportModalProps> = ({
  passport,
  onClose,
  presentationActive = false,
}) => {
  if (!passport) return null;

  const handleExportCsv = () => {
    downloadCsv(
      `${passport.id}_simulated_passport.csv`,
      [
        'Passport ID',
        'Verification ID',
        'Ledger Entry ID',
        'Anomaly ID',
        'Building',
        'Circuit',
        'Meter',
        'Channel',
        'Measurement Boundary',
        'Evidence Interval Count',
        'Time Window',
        'Baseline Period',
        'Reporting Period',
        'Adjusted Baseline (kWh)',
        'Post-Action Energy (kWh)',
        'Savings Difference (kWh)',
        'Adjustments Summary',
        'Calculation Method',
        'Result Status',
        'Tariff Version',
        'Cost Impact (INR)',
        'Emission Factor Version',
        'CO2 Impact (kg)',
        'Disposition',
        'Decision Reason',
        'Intervention Owner',
        'Corrective Action',
        'Human Approval Timestamp',
        'Completion Timestamp',
        'Calculation Version',
        'Source References',
        'Data Status',
      ],
      [
        [
          passport.id,
          passport.verificationId,
          passport.ledgerEntryId,
          passport.anomalyId,
          passport.building,
          passport.circuit,
          passport.meter,
          passport.channel,
          passport.measurementBoundary,
          passport.sourceReadingCount,
          passport.timeWindow,
          passport.baselinePeriod,
          passport.reportingPeriod,
          passport.adjustedBaselineEnergyKwh,
          passport.postActionEnergyKwh,
          passport.deviationKwh,
          passport.adjustmentsSummary,
          passport.calculationMethod,
          passport.resultStatus,
          passport.tariffVersion,
          passport.costImpactInr,
          passport.emissionFactorVersion,
          passport.co2ImpactKg,
          passport.disposition,
          passport.decisionReason,
          passport.owner,
          passport.correctiveAction,
          passport.approvalTimestamp,
          passport.completionTimestamp,
          passport.calculationVersion,
          passport.sourceReferences.join('; '),
          passport.dataStatus,
        ],
      ]
    );
  };

  return (
    <div
      className={`print-passport-overlay modal-backdrop-enter fixed inset-0 z-[55] flex items-start justify-center overflow-y-auto bg-slate-950/65 backdrop-blur-[2px] p-4 ${
        presentationActive ? 'pt-44 sm:pt-48' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Savings Passport ${passport.id}`}
    >
      <div className="print-passport-sheet modal-panel-enter my-4 w-full max-w-4xl rounded-xl border border-[#E4E9ED] bg-white shadow-xl">
        {/* Financial Certificate Masthead */}
        <div className="modal-header-navy flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-slate-700 bg-[#17263D] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#159B77]/20 text-emerald-300 ring-1 ring-[#159B77]/40">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  WattWise Audit-Grade M&amp;V Passport
                </span>
                <DataStatusBadge status={passport.dataStatus} labelSuffix="DEMO RECORD" />
              </div>
              <h2 className="mt-0.5 font-mono text-lg font-bold tracking-tight">
                {passport.id} · {passport.building}
              </h2>
              <p className="text-xs text-slate-300">{passport.measurementBoundary}</p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#087F78] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#066963]"
            >
              <Printer className="h-3.5 w-3.5" /> Print Certificate
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close passport"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Synthetic Disclosure Strip */}
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-[11px] text-amber-950">
          <strong>Demonstration Audit Disclosure:</strong> Every reading, adjustment, tariff rate,
          and carbon output in <code>{passport.id}</code> is <strong>SIMULATED</strong>. No physical
          metering or real-world verified campus savings are claimed.
        </div>

        {/* Highlighted Calculation Equation Card */}
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600">
              <Calculator className="h-3.5 w-3.5 text-emerald-700" /> Verified Difference Formula
            </span>
            <span className="font-mono text-slate-500">
              Adjusted Baseline ({passport.adjustedBaselineEnergyKwh} kWh) − Post-Action Measured (
              {passport.postActionEnergyKwh} kWh) ={' '}
              <strong className="text-emerald-700">{passport.deviationKwh} kWh</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-md border border-slate-200 bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Adjusted Baseline
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                {passport.adjustedBaselineEnergyKwh} kWh
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Post-Action Energy
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                {passport.postActionEnergyKwh} kWh
              </div>
            </div>
            <div className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase text-emerald-800">
                Verified Difference
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-800">
                {passport.deviationKwh} kWh
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Indicative Cost
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                {formatInr(passport.costImpactInr)}
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Estimated CO2
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                {passport.co2ImpactKg} kg CO2
              </div>
            </div>
          </div>
        </div>

        {/* Audit Certificate Grid */}
        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          {/* 1. Identity & Boundary */}
          <section className="rounded-md border border-slate-200 bg-white p-4">
            <h3 className="mb-2.5 border-b border-slate-100 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              1. Unique Identity &amp; Measurement Boundary
            </h3>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Passport / Ver / Ledger</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {passport.id} · {passport.verificationId} · {passport.ledgerEntryId}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Building &amp; Circuit</dt>
                <dd className="font-medium text-slate-900">
                  {passport.building} — {passport.circuit}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Meter / Channel</dt>
                <dd className="font-mono text-slate-800">
                  {passport.meter} / {passport.channel}
                </dd>
              </div>
              <div className="pt-1 text-[11px] text-slate-600">
                <span className="font-semibold text-slate-500">Boundary: </span>
                {passport.measurementBoundary}
              </div>
            </dl>
          </section>

          {/* 2. Evidence Readings & Periods */}
          <section className="rounded-md border border-slate-200 bg-white p-4">
            <h3 className="mb-2.5 border-b border-slate-100 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              2. Evidence Readings &amp; Measurement Periods
            </h3>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Evidence Intervals</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {passport.sourceReadingCount} × 15-min intervals ({passport.timeWindow})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Baseline Period</dt>
                <dd className="font-mono text-slate-900">{passport.baselinePeriod}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Reporting Period</dt>
                <dd className="font-mono text-slate-900">{passport.reportingPeriod}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Schedule / Occupancy</dt>
                <dd className="text-right text-slate-800">
                  {passport.scheduleContext} · <code>{passport.occupancyContext}</code>
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Data Quality Gate</dt>
                <dd className="text-right font-medium text-slate-800">
                  {passport.dataQualitySummary}
                </dd>
              </div>
            </dl>
          </section>

          {/* 3. Intervention Details & Human Approval */}
          <section className="rounded-md border border-slate-200 bg-white p-4">
            <h3 className="mb-2.5 border-b border-slate-100 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              3. Intervention Details &amp; Human Approval
            </h3>
            <dl className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900">{passport.correctiveAction}</div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Disposition &amp; Severity</dt>
                <dd className="flex items-center gap-1.5">
                  <span className="font-medium text-slate-900">{passport.disposition}</span>
                  <SeverityBadge severity={passport.severity} />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Assigned Owner</dt>
                <dd className="text-slate-900">{passport.owner}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Human Review Role</dt>
                <dd className="font-medium text-slate-900">
                  {passport.reviewerRole} ({passport.reviewTimestamp.slice(0, 16).replace('T', ' ')})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Approved / Completed</dt>
                <dd className="font-mono text-[11px] text-slate-700">
                  {passport.approvalTimestamp.slice(0, 16).replace('T', ' ')} →{' '}
                  {passport.completionTimestamp.slice(0, 16).replace('T', ' ')}
                </dd>
              </div>
              <div className="pt-1 text-[11px] text-slate-600">
                <strong>Decision Rationale:</strong> {passport.decisionReason}
                {passport.actionNotes ? ` · ${passport.actionNotes}` : ''}
              </div>
            </dl>
          </section>

          {/* 4. Calculation Breakdown, Tariff & Emission Factor Versions */}
          <section className="rounded-md border border-emerald-200 bg-emerald-50/35 p-4">
            <h3 className="mb-2.5 border-b border-emerald-200 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
              4. Calculation Breakdown &amp; Factor Versions
            </h3>
            <dl className="space-y-1.5 text-xs">
              <div>
                <dt className="text-slate-500">Method &amp; Version</dt>
                <dd className="font-medium text-slate-900">
                  {passport.calculationMethod} (<code>{passport.calculationVersion}</code>)
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Counterfactual Adjustments</dt>
                <dd className="font-mono text-[11px] text-slate-800">{passport.adjustmentsSummary}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-emerald-200/80 pt-1.5">
                <dt className="text-slate-600">Tariff Version</dt>
                <dd className="font-mono text-slate-900">{passport.tariffVersion}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Emission Factor Version</dt>
                <dd className="font-mono text-slate-900">{passport.emissionFactorVersion}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-emerald-200/80 pt-1.5">
                <dt className="font-semibold text-emerald-900">Final M&amp;V Classification</dt>
                <dd className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2 py-0.5 font-semibold text-emerald-800">
                  <FileCheck2 className="h-3.5 w-3.5" /> {passport.resultStatus} (SIMULATED)
                </dd>
              </div>
            </dl>
          </section>

          {/* 5. Source References & Status History */}
          <section className="rounded-md border border-slate-200 bg-slate-50 p-4 md:col-span-2">
            <h3 className="mb-2.5 border-b border-slate-200 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              5. Source References &amp; Status Transition History
            </h3>
            <div className="mb-3 flex flex-wrap gap-4 text-xs">
              <span>
                <strong>Source References:</strong>{' '}
                <code className="font-mono font-semibold text-slate-900">
                  {passport.sourceReferences.join(', ')}
                </code>
              </span>
              <span>
                <strong>Anomaly Ref:</strong>{' '}
                <code className="font-mono text-slate-800">{passport.anomalyId}</code>
              </span>
              <span>
                <strong>Auditor Notes:</strong> {passport.reviewerNotes}
              </span>
            </div>
            <div className="space-y-1.5">
              {passport.statusTransitionHistory.map((h, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white px-3 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                      {h.stage}
                    </span>
                    <span className="text-slate-800">{h.summary}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {h.actor} ({h.role}) · {h.timestamp.slice(0, 16).replace('T', ' ')} IST
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
