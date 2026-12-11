import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { BentoCard, useToast } from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { DataStatusBadge } from '../components/common/StatusBadge';
import type { DemoScenarioType } from '../types/domain';

const SCENARIOS: Array<{
  id: DemoScenarioType;
  label: string;
  description: string;
}> = [
  {
    id: 'after_hours_classroom',
    label: 'Classroom After-Hours Waste',
    description:
      'Simulates sustained classroom lighting load during unoccupied late-evening hours (1.8 kW vs 0.3 kW expected idle baseline) to demonstrate after-hours anomaly flagging.',
  },
  {
    id: 'demand_spike',
    label: 'Unexpected Demand Spike',
    description:
      'Injects a sudden 88% rated-capacity power surge on the selected block circuit to test peak spike detection.',
  },
  {
    id: 'approved_overnight_lab',
    label: 'Overnight Approved Lab Override',
    description:
      'Logs an approved after-hours schedule override alongside legitimate lab load, showing how WattWise avoids false alerts.',
  },
  {
    id: 'meter_offline',
    label: 'Gateway / Meter Offline Event',
    description:
      'Marks the selected building gateway offline and injects null payloads, verifying Missing Data stays null (never treated as zero).',
  },
  {
    id: 'missing_occupancy',
    label: 'Missing Occupancy Signal (UNKNOWN)',
    description:
      'Demonstrates privacy-safe handling when occupancy sensing is unavailable, explicitly classifying context as UNKNOWN.',
  },
  {
    id: 'baseload_drift',
    label: 'Overnight HVAC Base-Load Drift',
    description:
      'Injects a 4-hour overnight HVAC/fan baseload elevation (+4.8 kW) to illustrate continuous base-load drift.',
  },
];

export const DemoControlCentrePage: React.FC = () => {
  const { pushToast } = useToast();
  const {
    buildings,
    simulation,
    anomalies,
    actions,
    ledger,
    injectDemoScenario,
    simulateCorrectiveActionDemo,
    fastForwardTime,
    togglePauseSimulation,
    resetDemo,
  } = useWattWise();

  const [selectedScenario, setSelectedScenario] =
    useState<DemoScenarioType>('after_hours_classroom');
  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id ?? 'BLD-ACA');
  const [lastEventLog, setLastEventLog] = useState<string>('');

  const activeScenarioSpec =
    SCENARIOS.find((s) => s.id === selectedScenario) ?? SCENARIOS[0];

  const handleStartScenario = () => {
    const msg = injectDemoScenario(selectedScenario, selectedBuildingId);
    setLastEventLog(msg);
    pushToast(`Injected scenario: ${activeScenarioSpec.label}.`, 'success');
  };

  const handleReset = () => {
    resetDemo();
    setLastEventLog('Demonstration dataset and LocalStorage reset to initial deterministic baseline.');
    pushToast('Demonstration state reset to seeded baseline.', 'info');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Demo Control Centre"
        breadcrumb={['WattWise Demo Campus', 'System', 'Demo Control Centre']}
        description="Simple demonstration controller to trigger simulated campus scenarios or reset the demo dataset."
        status="SIMULATED"
        statusSuffix="Scenario Runner"
      />

      {lastEventLog && (
        <div className="flex items-center gap-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-3 text-xs font-medium text-teal-950 dark:text-teal-200">
          <Activity className="h-4 w-4 shrink-0 text-[#087F78]" />
          <span>{lastEventLog}</span>
        </div>
      )}

      {/* Focused Scenario Launcher & Simulation Status */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <BentoCard padding="lg" className="space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ww-border)] pb-3">
            <h2 className="ww-section-heading">Run Demonstration Scenario</h2>
            <DataStatusBadge status="SIMULATED" />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="demo-scenario-select"
              className="block text-xs font-medium text-[var(--ww-text-secondary)]"
            >
              Scenario Selector
            </label>
            <select
              id="demo-scenario-select"
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value as DemoScenarioType)}
              className="w-full rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-2 text-xs font-medium text-[var(--ww-text-primary)]"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-4 text-xs">
            <div className="font-semibold text-[var(--ww-text-primary)]">
              {activeScenarioSpec.label}
            </div>
            <p className="mt-1 leading-relaxed text-[var(--ww-text-secondary)]">
              {activeScenarioSpec.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleStartScenario}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
            >
              <Play className="h-3.5 w-3.5" /> Start Scenario
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-[var(--ww-surface)] px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
            </button>
          </div>
        </BentoCard>

        {/* Concise Simulation Status Card */}
        <BentoCard padding="lg" className="flex flex-col justify-between text-xs lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="ww-section-heading">Simulation Status</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  simulation.isPaused
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/15 text-[#0D9488] dark:text-emerald-300'
                }`}
              >
                {simulation.isPaused ? 'Paused' : 'Active'}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-3">
              <div className="text-[11px] text-[var(--ww-text-secondary)]">Simulated Campus Time</div>
              <div className="mt-1 font-mono text-sm font-semibold text-[var(--ww-text-primary)]">
                {simulation.simulatedNow.slice(0, 16).replace('T', ' ')} IST
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--ww-border)] p-2.5">
                <div className="text-[10px] uppercase text-[var(--ww-text-secondary)]">Alerts</div>
                <div className="mt-0.5 font-mono text-base font-bold text-[var(--ww-text-primary)]">{anomalies.length}</div>
              </div>
              <div className="rounded-xl border border-[var(--ww-border)] p-2.5">
                <div className="text-[10px] uppercase text-[var(--ww-text-secondary)]">Actions</div>
                <div className="mt-0.5 font-mono text-base font-bold text-[var(--ww-text-primary)]">{actions.length}</div>
              </div>
              <div className="rounded-xl border border-[var(--ww-border)] p-2.5">
                <div className="text-[10px] uppercase text-[var(--ww-text-secondary)]">Ledger</div>
                <div className="mt-0.5 font-mono text-base font-bold text-[var(--ww-text-primary)]">{ledger.length}</div>
              </div>
            </div>
          </div>
        </BentoCard>
      </div>

      {/* Expandable Advanced Controls, Target Parameters & Injection Log */}
      <DisclosureSection
        title="Advanced Simulation Controls &amp; Injection Parameters"
        subtitle="Target building selection, simulated clock stepping (+1h / +4h), corrective action demo generator, and event history"
        badge={`${simulation.activeInjections.length} injected`}
        toggleLabel={{ closed: 'Show Advanced Controls', open: 'Hide Controls' }}
        defaultOpen={false}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Target Campus Building Parameter
              </label>
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                aria-label="Target building for scenario injection"
                className="w-full rounded-md border border-[#E4E9ED] bg-white px-3 py-2 font-medium"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600 dark:text-slate-300">
                Clock &amp; Action Helpers
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={togglePauseSimulation}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-2 font-medium text-[#17263D] hover:bg-slate-50"
                >
                  {simulation.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {simulation.isPaused ? 'Resume Clock' : 'Pause Clock'}
                </button>
                <button
                  onClick={() => {
                    fastForwardTime(60);
                    setLastEventLog('Fast-forwarded simulated clock by +1 hour (4 intervals).');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-2 font-medium text-[#17263D] hover:bg-slate-50"
                >
                  <FastForward className="h-3.5 w-3.5 text-[#087F78]" /> +1 Hour
                </button>
                <button
                  onClick={() => {
                    fastForwardTime(240);
                    setLastEventLog('Fast-forwarded simulated clock by +4 hours (16 intervals).');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E9ED] bg-white px-3 py-2 font-medium text-[#17263D] hover:bg-slate-50"
                >
                  <FastForward className="h-3.5 w-3.5 text-[#087F78]" /> +4 Hours
                </button>
                <button
                  onClick={() => setLastEventLog(simulateCorrectiveActionDemo())}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#17263D] px-3 py-2 font-medium text-white hover:bg-[#213554]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> Simulate Corrective Action
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E4E9ED] dark:border-slate-800 pt-3">
            <div className="mb-1.5 font-semibold text-[#17263D] dark:text-slate-100">
              Session Injection History ({simulation.activeInjections.length})
            </div>
            {simulation.activeInjections.length === 0 ? (
              <p className="text-slate-500">
                No ad-hoc injections triggered yet; displaying baseline 7-day deterministic dataset.
              </p>
            ) : (
              <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                {simulation.activeInjections.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DisclosureSection>
    </div>
  );
};
