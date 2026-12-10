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
  Sparkles,
  X,
} from 'lucide-react';
import { useWattWise } from '../../store/WattWiseContext';

interface WalkthroughStep {
  number: number;
  title: string;
  headline: string;
  narrative: string;
  annotation: string;
  focusBadge: string;
  getRoute: (acaAnomalyId?: string) => string;
  buildingScope: string;
  openPassportId?: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    number: 1,
    title: 'WattWise Demo Campus Overview',
    headline: 'Five-Building Campus Energy & Waste Intelligence',
    narrative:
      'Welcome to WattWise Demo Campus uniting Academic Block, BSN Block, CV Raman Block, Architecture Block, and Silver Jubilee Block across 20 submeter channels and 7 days of 15-minute telemetry.',
    annotation:
      'All metrics, schedules, financial figures, and explanations remain strictly SIMULATED for hackathon demonstration.',
    focusBadge: 'Campus Overview · 5 Buildings · 20 Circuits · 13,440 Intervals',
    getRoute: () => '/',
    buildingScope: 'ALL',
  },
  {
    number: 2,
    title: 'Interactive 3D Campus Explorer',
    headline: 'Spatial Digital Twin of the 5-Building Campus',
    narrative:
      'Launch the WebGL 3D Campus Explorer mapped cleanly onto the campus spatial geometry, displaying real-time status markers, energy intensity, and anomaly alerts across every block.',
    annotation:
      'No generic placeholder assets — every building geometry joins directly onto shared buildingId telemetry.',
    focusBadge: '3D Digital Twin · All 5 Campus Blocks',
    getRoute: () => '/explorer',
    buildingScope: 'ALL',
  },
  {
    number: 3,
    title: 'Focus on Academic Block',
    headline: 'Drill into Academic Block Hierarchy & Metering',
    narrative:
      'Focus directly on Academic Block (Main Meter MTR-ACA-MAIN, 3 floors, 4 monitored submeter channels) to inspect circuit-level power profiles including Classroom lighting (CIR-ACA-01).',
    annotation:
      'Campus → Building → Floor → Area → Circuit → Meter Channel → Interval Reading.',
    focusBadge: 'Academic Block · MTR-ACA-MAIN · CH-ACA-01',
    getRoute: () => '/explorer',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 4,
    title: 'Classroom After-Hours Anomaly',
    headline: 'Deterministic After-Hours Persistence Detection',
    narrative:
      'In the Anomaly Investigation Console, inspect the Academic Block Classroom lighting incident flagged after scheduled classes ended with zero approved evening override.',
    annotation:
      'Every anomaly maintains full telemetry evidence readings, confidence score, and human triage state.',
    focusBadge: 'After-Hours Persistence · Academic Block Classroom Lighting',
    getRoute: (id) => (id ? `/anomalies?id=${id}` : '/anomalies'),
    buildingScope: 'BLD-ACA',
  },
  {
    number: 5,
    title: '1.8 kW Observed vs 0.3 kW Baseline',
    headline: 'Quantifying the 4-Hour Evening Lighting Waste Window',
    narrative:
      'Compare the sustained 1.8 kW observed draw against the expected 0.3 kW idle baseline across a 4-hour (240-minute) evening window — totaling 6.0 kWh excess energy (~₹48 at ₹8/kWh).',
    annotation:
      'Formula: (1.8 kW − 0.3 kW) × 4.0 hours = 6.0 kWh simulated excess consumption.',
    focusBadge: '1.8 kW Observed vs 0.3 kW Baseline · 4h · 6.0 kWh Excess',
    getRoute: (id) => (id ? `/anomalies?id=${id}` : '/anomalies'),
    buildingScope: 'BLD-ACA',
  },
  {
    number: 6,
    title: 'Timetable & Occupancy Evidence',
    headline: 'Verifying Schedule & UNKNOWN/ABSENT Occupancy Context',
    narrative:
      'Inspect Academic Block timetables: weekday classes closed at 17:30 IST, occupancy was ABSENT, and no Approved Override covered 19:00–23:00 IST — confirming unscheduled persistence.',
    annotation:
      'Missing occupancy never silently masquerades as zero people; unresolved gaps remain explicitly UNKNOWN.',
    focusBadge: 'Timetable: 08:30–17:30 IST · Override: None · Occupancy: ABSENT',
    getRoute: () => '/timetable',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 7,
    title: 'Human-in-the-Loop Action Workspace',
    headline: 'Accountable Triage Without Autonomous Switching',
    narrative:
      'Open the Action Workspace showing sequential operational queues, owner assignment, due dates, and strict separation between system recommendations and human authorization.',
    annotation:
      'WattWise enforces zero autonomous electrical breaker tripping — human operators review and approve every action.',
    focusBadge: 'Action Workspace · 7 Queues · 9-Stage Accountability Timeline',
    getRoute: () => '/actions',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 8,
    title: 'Approve & Complete Corrective Action',
    headline: 'Recorded Approval & Field Sweep Completion (SIMULATED)',
    narrative:
      'Trace ACT-WW-001 through Reviewer disposition ("Valid issue"), Action Approver authorization by Priya Nair, and completion notes documenting the 20:30 IST walkthrough SOP.',
    annotation:
      'Click "Simulate Action Verification" below to test live action completion & verification, or continue to M&V.',
    focusBadge: 'ACT-WW-001 · Approved → In Progress → Completed',
    getRoute: () => '/actions',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 9,
    title: 'Measurement & Verification Engine',
    headline: 'Separating Counterfactual M&V from Anomaly Detection',
    narrative:
      'Open the counterfactual M&V workbench (VER-WW-001) to validate post-intervention savings using transparent schedule adjustments and an ≥85% data completeness gate.',
    annotation:
      'Completeness <85% automatically routes records to Inconclusive rather than Verified.',
    focusBadge: 'Counterfactual M&V · WW-MV-COUNTERFACTUAL-v1.0',
    getRoute: () => '/mv-engine',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 10,
    title: '7.2 kWh Baseline vs 1.2 kWh Reporting',
    headline: 'Counterfactual Equation: 7.2 − 1.2 = 6.0 kWh Verified (Demo)',
    narrative:
      'Walk through exact counterfactual arithmetic: 7.4 kWh unadjusted baseline − 0.2 kWh schedule adjustment = 7.2 kWh adjusted baseline, minus 1.2 kWh post-action reporting energy = 6.0 kWh difference.',
    annotation:
      '7.2 kWh − 1.2 kWh = 6.0 kWh · ₹48 at ₹8.00/kWh · 4.05 kg CO2 at 0.675 kg/kWh (SIMULATED).',
    focusBadge: '7.2 kWh Adj. Baseline − 1.2 kWh Reporting = 6.0 kWh',
    getRoute: () => '/mv-engine',
    buildingScope: 'BLD-ACA',
  },
  {
    number: 11,
    title: 'Green Ledger & Lifecycle Audit',
    headline: 'Strict Separation Across 5 Lifecycle Savings Tiers',
    narrative:
      'Examine the Green Ledger separating Potential, Estimated, Measured Difference, Verified (Demo), and Inconclusive items — preventing unverified estimates from mixing with verified results.',
    annotation:
      'Every status transition retains an auditable reason, energy delta, tariff valuation, and carbon calculation.',
    focusBadge: 'Green Ledger · Potential → Estimated → Measured Diff → Verified (Demo)',
    getRoute: () => '/ledger',
    buildingScope: 'ALL',
  },
  {
    number: 12,
    title: 'Savings Passport (PASS-WW-001)',
    headline: 'Print-Ready Audit Passport: 6 kWh · ₹48 · 4.05 kg CO2',
    narrative:
      'Inspect Savings Passport PASS-WW-001 uniting telemetry intervals, counterfactual baseline, tariff/CO2 versions, human approval trail, and CSV/print export for campus governance.',
    annotation:
      'PASS-WW-001 · 6.0 kWh difference · ₹48 indicative impact · 4.05 kg estimated CO2 (SIMULATED).',
    focusBadge: 'PASS-WW-001 · 6 kWh · ₹48 · 4.05 kg CO2 (SIMULATED)',
    getRoute: () => '/ledger',
    buildingScope: 'ALL',
    openPassportId: 'PASS-WW-001',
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

  // Synchronize route, building scope & Savings Passport modal cleanly with current step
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

  // Optional auto-advance timer when walkthrough is unpaused
  useEffect(() => {
    if (!presentationOpen || paused || isLast) return;
    const timer = window.setInterval(() => {
      setPresentationStep(Math.min(WALKTHROUGH_STEPS.length - 1, presentationStep + 1));
    }, AUTO_STEP_MS);
    return () => window.clearInterval(timer);
  }, [presentationOpen, paused, isLast, presentationStep, setPresentationStep]);

  // Keyboard shortcuts for presenter convenience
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
      className="no-print sticky top-0 z-[60] border-b border-slate-700/80 bg-[#0B1E36] text-white shadow-lg transition-all duration-200"
    >
      <div className="mx-auto max-w-[1520px] px-4 py-3 sm:px-6">
        {/* Top Row: Step Badge + Presenter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/20 px-2.5 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/40">
              <Presentation className="h-3.5 w-3.5" />
              Presentation Mode · Step {current.number} of {WALKTHROUGH_STEPS.length}
            </span>
            <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-200">
              SIMULATED DEMO DATA
            </span>
            <span className="hidden rounded border border-slate-700 bg-slate-900/70 px-2.5 py-0.5 font-mono text-[11px] text-teal-200 md:inline-block">
              {current.focusBadge}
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
                  <Play className="h-3.5 w-3.5" /> Auto Walkthrough
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause Walkthrough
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
              title="Reset demonstration dataset and restart walkthrough from Step 1"
              className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>

            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center gap-1 rounded-md border border-red-400/50 bg-red-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-100 hover:bg-red-500/25"
            >
              <X className="h-3.5 w-3.5" /> Exit Presentation
            </button>
          </div>
        </div>

        {/* Second Row: Large Step Title + Short Narrative + Contextual Annotation */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {current.number}. {current.headline}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-300 leading-snug max-w-4xl">
              {current.narrative}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            <div className="max-w-md rounded-md border border-teal-500/30 bg-slate-900/80 px-3 py-1.5 text-[11px] text-teal-200">
              <span className="inline-flex items-center gap-1 font-semibold text-teal-300">
                <Sparkles className="h-3 w-3" /> Guided Highlight:
              </span>{' '}
              {current.annotation}
            </div>

            {current.number === 8 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleStepActionDemo}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Simulate Approve &amp; Verify Next Open Action
                </button>
                {demoActionNotice && (
                  <span className="font-mono text-[11px] text-emerald-300">{demoActionNotice}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 12-Step Interactive Progress Rail */}
        <div className="mt-2.5 grid grid-cols-12 gap-1" role="tablist" aria-label="Presentation steps">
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
                title={`Step ${step.number}: ${step.title}`}
                aria-label={`Go to Step ${step.number}: ${step.title}`}
                aria-selected={active}
                className={`group flex flex-col gap-0.5 rounded px-1 py-0.5 text-left transition ${
                  active ? 'bg-slate-800/90' : 'hover:bg-slate-800/50'
                }`}
              >
                <span
                  className={`h-1.5 w-full rounded-full transition-colors ${
                    active ? 'bg-teal-400' : visited ? 'bg-teal-700' : 'bg-slate-700'
                  }`}
                />
                <span
                  className={`hidden truncate text-[9px] font-mono sm:block ${
                    active ? 'font-bold text-teal-300' : 'text-slate-400'
                  }`}
                >
                  {step.number}. {step.title.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
