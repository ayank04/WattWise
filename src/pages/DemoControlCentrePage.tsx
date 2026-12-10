import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FastForward,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  TrendingUp,
  UserX,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DataStatusBadge } from '../components/common/StatusBadge';
import type { DemoScenarioType } from '../types/domain';

export const DemoControlCentrePage: React.FC = () => {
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

  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id ?? 'BLD-ACA');
  const [lastEventLog, setLastEventLog] = useState<string>('');

  const handleInject = (scenario: DemoScenarioType) => {
    const msg = injectDemoScenario(scenario, selectedBuildingId);
    setLastEventLog(msg);
  };

  const handleSimCorrective = () => {
    const msg = simulateCorrectiveActionDemo();
    setLastEventLog(msg);
  };

  const handleReset = () => {
    resetDemo();
    setLastEventLog('Demonstration dataset and LocalStorage reset to deterministic initial state.');
  };

  const scenarioButtons: Array<{
    id: DemoScenarioType;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'after_hours_classroom',
      title: 'Inject Classroom After-Hours',
      desc: 'Adds sustained evening lighting draw outside scheduled hours.',
      icon: <Moon className="h-4 w-4 text-orange-600" />,
    },
    {
      id: 'demand_spike',
      title: 'Trigger Unexpected Demand Spike',
      desc: 'Injects 88% rated capacity surge on target block circuit.',
      icon: <Zap className="h-4 w-4 text-red-600" />,
    },
    {
      id: 'approved_overnight_lab',
      title: 'Trigger Overnight Approved Lab',
      desc: 'Creates an approved override + load (prevents false alert).',
      icon: <CheckCircle2 className="h-4 w-4 text-teal-600" />,
    },
    {
      id: 'meter_offline',
      title: 'Trigger Meter Offline',
      desc: 'Marks gateway offline & injects null GATEWAY_DISCONNECTED intervals.',
      icon: <WifiOff className="h-4 w-4 text-red-600" />,
    },
    {
      id: 'missing_occupancy',
      title: 'Trigger Missing Occupancy',
      desc: 'Records unavailability strictly as UNKNOWN (never EMPTY).',
      icon: <UserX className="h-4 w-4 text-slate-600" />,
    },
    {
      id: 'baseload_drift',
      title: 'Trigger Base-Load Drift',
      desc: 'Injects 4-hour overnight HVAC/fan baseload elevation (+4.8 kW).',
      icon: <TrendingUp className="h-4 w-4 text-orange-600" />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Demo Control Centre"
        breadcrumb={['WattWise Demo Campus', 'System', 'Demo Control Centre']}
        description="Presentation utility to inject synthetic campus events, advance simulated time, and reset LocalStorage state."
        status="SIMULATED"
        statusSuffix="Presentation Utility"
      />

      {lastEventLog && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-950">
          <Activity className="h-4 w-4 shrink-0 text-teal-700" />
          <span>{lastEventLog}</span>
        </div>
      )}

      {/* Clock, Building Selector & Reset */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ww-card border-[#E4E9ED] bg-white p-5 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Target Campus Building &amp; Simulation Clock
              </h2>
            </div>
            <DataStatusBadge status="SIMULATED" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">Select Target Building</label>
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-medium"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Simulated Campus Time (Asia/Kolkata)</label>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-semibold text-slate-900">
                {simulation.simulatedNow.slice(0, 19).replace('T', ' ')} IST
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={togglePauseSimulation}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-white ${
                simulation.isPaused
                  ? 'bg-teal-600 hover:bg-teal-500'
                  : 'bg-amber-600 hover:bg-amber-500'
              }`}
            >
              {simulation.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {simulation.isPaused ? 'Resume Simulated Readings' : 'Pause Simulated Readings'}
            </button>

            <button
              onClick={() => {
                fastForwardTime(60);
                setLastEventLog('Fast-forwarded simulated campus clock by +60 minutes (4 intervals).');
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <FastForward className="h-3.5 w-3.5 text-sky-600" /> Fast-Forward +1 Hour
            </button>

            <button
              onClick={() => {
                fastForwardTime(240);
                setLastEventLog('Fast-forwarded simulated campus clock by +4 hours (16 intervals).');
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <FastForward className="h-3.5 w-3.5 text-sky-600" /> Fast-Forward +4 Hours
            </button>
          </div>
        </div>

        {/* Operational Utility Role & State Snapshot */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between lg:col-span-5 text-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Simulation Utility Snapshot</h2>
              <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                DEMO CONTROLS ONLY
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Secondary presentation tool for seeding scenarios and resetting LocalStorage state without modifying operational workflows.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">Anomalies</div>
                <div className="mt-0.5 font-mono text-lg font-bold">{anomalies.length}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">Actions</div>
                <div className="mt-0.5 font-mono text-lg font-bold">{actions.length}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">Ledger</div>
                <div className="mt-0.5 font-mono text-lg font-bold">{ledger.length}</div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              onClick={handleSimCorrective}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-600 px-3 py-2 font-semibold text-white hover:bg-teal-500"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Simulate Corrective Action
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-2 font-semibold text-red-700 hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
            </button>
          </div>
        </div>
      </div>

      {/* 6 Scenario Injectors */}
      <h2 className="mb-3 text-sm font-semibold text-slate-900">
        Scenario Injectors (Updates Readings, Anomalies, Data Quality &amp; Overview Immediately)
      </h2>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {scenarioButtons.map((btn) => (
          <button
            key={btn.id}
            onClick={() => handleInject(btn.id)}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-teal-600 hover:bg-teal-50/30"
          >
            <div className="mt-0.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
              {btn.icon}
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">{btn.title}</div>
              <p className="mt-0.5 text-xs text-slate-600">{btn.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Active Injection Log */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">
          Session Injection History ({simulation.activeInjections.length})
        </h3>
        {simulation.activeInjections.length === 0 ? (
          <p className="text-slate-500">
            No ad-hoc injections triggered yet; displaying baseline 7-day deterministic campus dataset.
          </p>
        ) : (
          <ul className="list-disc space-y-1 pl-4 text-slate-700">
            {simulation.activeInjections.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
