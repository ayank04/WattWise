import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import { useWattWise } from '../../store/WattWiseContext';

interface WalkthroughStep {
  number: number;
  title: string;
  headline: string;
  narrative: string;
  getRoute: (acaAnomalyId?: string) => string;
  buildingScope: string;
  openPassportId?: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    number: 1,
    title: 'Campus Overview',
    headline: 'WattWise Demo Campus — Five-Building Executive Summary',
    narrative:
      'See total campus consumption, current demand, open issues, and identified savings across all five blocks in five seconds.',
    getRoute: () => '/',
    buildingScope: 'ALL',
  },
  {
    number: 2,
    title: '3D Campus Explorer',
    headline: 'Spatial Digital Twin & Central Powerhouse Network',
    narrative:
      'Explore the 3D campus digital twin with building telemetry joins, demand-reactive underground feeders, and Powerhouse monitoring.',
    getRoute: () => '/explorer',
    buildingScope: 'ALL',
  },
  {
    number: 3,
    title: 'Energy Monitoring',
    headline: 'Academic Block Demand vs Scheduled Expectation',
    narrative:
      'Compare live 15-minute observed load against scheduled Expected Energy Use across Academic Block circuits.',
    getRoute: () => '/monitoring',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 4,
    title: 'Anomaly Detection',
    headline: '1.8 kW Observed vs 0.3 kW Baseline (4 Hours Unscheduled)',
    narrative:
      'Classroom lighting ran after classes ended with no approved override—flagging 6.0 kWh of excess evening waste.',
    getRoute: (id) => (id ? `/anomalies?id=${id}` : '/anomalies'),
    buildingScope: 'BLD-ACA',
  },
  {
    number: 5,
    title: 'AI Explanation',
    headline: 'Evidence-Bounded Plain-Language Diagnosis',
    narrative:
      'AI strictly separates observed evidence, system interpretation, recommended inspection steps, and unknowns—never guessing physical causes.',
    getRoute: () => '/ai-insights',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 6,
    title: 'Human Corrective Action',
    headline: 'Accountable Review & Completion (Zero Autonomous Switching)',
    narrative:
      'Human reviewers approve ACT-WW-001 and operators log completion notes before verification—enforcing strict human-in-the-loop control.',
    getRoute: () => '/actions',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 7,
    title: 'Measurement & Verification',
    headline: '7.2 kWh Adjusted Baseline − 1.2 kWh Post-Action = 6.0 kWh',
    narrative:
      'Transparent counterfactual M&V confirms 6.0 kWh verified demo savings (₹48 indicative cost, 4.05 kg CO2) under an ≥85% data gate.',
    getRoute: () => '/mv-engine',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 8,
    title: 'Savings Passport',
    headline: 'Audit-Grade Certificate (PASS-WW-001)',
    narrative:
      'Inspect Savings Passport PASS-WW-001 uniting telemetry intervals, human approval, calculation formulas, and print/CSV audit export.',
    getRoute: () => '/ledger?tab=passports',
    buildingScope: 'ALL',
    openPassportId: 'PASS-WW-001',
  },
  {
    number: 9,
    title: 'Green Ledger',
    headline: 'Separated Lifecycle Accounting — Verified Never Mixed with Estimates',
    narrative:
      'Track Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive results strictly apart for credible reporting.',
    getRoute: () => '/ledger',
    buildingScope: 'ALL',
  },
];

const AUTO_STEP_MS = 10_000;

export const PresentationOverlay: React.FC = () => {
  const {
    anomalies,
    presentationOpen,
    setPresentationOpen,
    presentationStep,
    setPresentationStep,
    setGlobalBuildingId,
    setSelectedPassportId,
    simulateCorrectiveActionDemo,
    resetDemo,
  } = useWattWise();

  const navigate = useNavigate();
  const [paused, setPaused] = useState<boolean>(true);
  const [demoActionNotice, setDemoActionNotice] = useState<string | null>(null);

  const acaAnomaly = useMemo(
    () =>
      anomalies.find(
        (a) => a.buildingId === 'BLD-ACA' && a.category === 'After-hours persistence'
      ) ?? anomalies.find((a) => a.buildingId === 'BLD-ACA'),
    [anomalies]
  );

  const current = WALKTHROUGH_STEPS[presentationStep] ?? WALKTHROUGH_STEPS[0];
  const isFirst = presentationStep === 0;
  const isLast = presentationStep === WALKTHROUGH_STEPS.length - 1;

  useEffect(() => {
    if (!presentationOpen) return;
    const step = WALKTHROUGH_STEPS[presentationStep] ?? WALKTHROUGH_STEPS[0];
    setGlobalBuildingId(step.buildingScope);
    navigate(step.getRoute(acaAnomaly?.id));
    setSelectedPassportId(step.openPassportId ?? null);
    setDemoActionNotice(null);
  }, [
    presentationOpen,
    presentationStep,
    acaAnomaly?.id,
    navigate,
    setGlobalBuildingId,
    setSelectedPassportId,
  ]);

  useEffect(() => {
    if (!presentationOpen || paused || isLast) return;
    const timer = window.setInterval(() => {
      setPresentationStep(Math.min(WALKTHROUGH_STEPS.length - 1, presentationStep + 1));
    }, AUTO_STEP_MS);
    return () => window.clearInterval(timer);
  }, [presentationOpen, paused, isLast, presentationStep, setPresentationStep]);

  useEffect(() => {
    if (!presentationOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        setPaused(true);
        setPresentationStep(Math.min(WALKTHROUGH_STEPS.length - 1, presentationStep + 1));
      } else if (e.key === 'ArrowLeft') {
        setPaused(true);
        setPresentationStep(Math.max(0, presentationStep - 1));
      } else if (e.key === 'Escape') {
        setSelectedPassportId(null);
        setPresentationOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    presentationOpen,
    presentationStep,
    setPresentationStep,
    setPresentationOpen,
    setSelectedPassportId,
  ]);

  if (!presentationOpen) return null;

  const handleRestart = () => {
    resetDemo();
    setPaused(true);
    setSelectedPassportId(null);
    setGlobalBuildingId('ALL');
    setPresentationStep(0);
    navigate('/');
  };

  const handleExit = () => {
    setPaused(true);
    setSelectedPassportId(null);
    setPresentationOpen(false);
  };

  const handleStepActionDemo = () => {
    const msg = simulateCorrectiveActionDemo();
    setDemoActionNotice(msg);
  };

  return (
    <section
      aria-label="WattWise Interactive Presentation Controls"
      className="no-print sticky top-0 z-[60] border-b border-white/10 bg-[#080F1C]/92 text-white shadow-xl backdrop-blur-xl"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-3.5 sm:px-6">
        {/* Clean Minimal Presenter Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/20 px-2.5 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/40">
              <Presentation className="h-3.5 w-3.5" />
              Step {current.number} / {WALKTHROUGH_STEPS.length} · {current.title}
            </span>
            <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-200">
              SIMULATED
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPaused(true);
                setPresentationStep(Math.max(0, presentationStep - 1));
              }}
              disabled={isFirst}
              className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                paused
                  ? 'border-slate-600 bg-slate-800/80 text-slate-100 hover:bg-slate-700'
                  : 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
              }`}
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" /> Auto
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setPaused(true);
                setPresentationStep(Math.min(WALKTHROUGH_STEPS.length - 1, presentationStep + 1));
              }}
              disabled={isLast}
              className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRestart}
              title="Reset demonstration dataset and restart"
              className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>

            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center gap-1 rounded-md border border-red-400/50 bg-red-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-100 hover:bg-red-500/25"
            >
              <X className="h-3.5 w-3.5" /> Exit
            </button>
          </div>
        </div>

        {/* Single Large Key Message */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {current.number}. {current.headline}
            </h2>
            <p className="mt-1 text-sm text-slate-200 max-w-4xl">
              {current.narrative}
            </p>
          </div>

          {current.number === 6 && (
            <div className="flex flex-col items-end gap-1 shrink-0">
              <button
                type="button"
                onClick={handleStepActionDemo}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Simulate Action Approval &amp; Completion
              </button>
              {demoActionNotice && (
                <span className="font-mono text-[11px] text-emerald-300">{demoActionNotice}</span>
              )}
            </div>
          )}
        </div>

        {/* 9-Step Highlighted Workflow Rail */}
        <div className="mt-3 grid grid-cols-3 sm:grid-cols-9 gap-1.5" role="tablist" aria-label="Presentation steps">
          {WALKTHROUGH_STEPS.map((step, idx) => {
            const active = idx === presentationStep;
            const visited = idx < presentationStep;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => {
                  setPaused(true);
                  setPresentationStep(idx);
                }}
                aria-label={`Step ${step.number}: ${step.title}`}
                aria-selected={active}
                className={`flex flex-col gap-1 rounded px-2 py-1 text-left transition ${
                  active ? 'bg-slate-800/90 ring-1 ring-teal-400/50' : 'hover:bg-slate-800/50'
                }`}
              >
                <div
                  className={`h-1.5 w-full rounded-full ${
                    active ? 'bg-teal-400' : visited ? 'bg-teal-700' : 'bg-slate-700'
                  }`}
                />
                <span
                  className={`truncate text-[10px] font-medium ${
                    active ? 'text-teal-200' : visited ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {step.number}. {step.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
