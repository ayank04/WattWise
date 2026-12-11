import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Cpu,
  Crosshair,
  Info,
  Radio,
  ShieldAlert,
  X,
  Zap,
} from 'lucide-react';
import { CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';
import type { FeederLiveTelemetry, PowerhouseLiveTelemetry } from './campusStatusUtils';
import { DataStatusBadge, HealthBadge } from '../common/StatusBadge';

interface CampusPowerhousePanelProps {
  telemetry: PowerhouseLiveTelemetry;
  highlightedFeederId: string | null;
  onFocusPowerhouse: () => void;
  onSelectFeederRow: (feeder: FeederLiveTelemetry) => void;
  onClose: () => void;
}

export const CampusPowerhousePanel: React.FC<CampusPowerhousePanelProps> = ({
  telemetry,
  highlightedFeederId,
  onFocusPowerhouse,
  onSelectFeederRow,
  onClose,
}) => {
  const navigate = useNavigate();

  return (
    <aside
      className="flex h-full w-full flex-col rounded-xl border border-[#E4E9ED] bg-white shadow-sm lg:w-[320px] xl:w-[356px] shrink-0"
      aria-label="WattWise Campus Powerhouse Panel"
    >
      {/* Header */}
      <div className="modal-header-navy flex items-start justify-between gap-2 rounded-t-xl border-b border-slate-700 bg-[#17263D] px-4 py-3 text-white">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Zap className="h-4 w-4 text-cyan-300" />
            <h3 className="text-sm font-bold">WATTWISE CAMPUS POWERHOUSE</h3>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-300">
            {CAMPUS_POWERHOUSE_SPEC.subtitle}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusPowerhouse}
            title="Focus camera on Powerhouse"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close powerhouse panel"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>
            <strong>SIMULATED POWER FLOW:</strong> Visual substation &amp; conceptual topology derived
            from synthetic campus demand. No physical remote switching or live feeder metering is
            active.
          </span>
        </div>

        {/* Campus Load Summary */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Total Simulated Load</div>
            <div className="mt-0.5 font-mono text-base font-bold text-teal-700">
              {telemetry.totalCampusDemandKw} kW
            </div>
            <div className="text-[10px] text-slate-500">
              Peak aggregate: {telemetry.peakDemandKw} kW
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">7-Day Campus Energy</div>
            <div className="mt-0.5 font-mono text-base font-bold text-slate-900">
              {telemetry.totalCampusKwh.toLocaleString()} kWh
            </div>
            <div className="text-[10px] text-slate-500">Across 5 building feeders</div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Gateway Health</div>
            <div className="mt-0.5 font-mono font-semibold text-slate-900">
              {telemetry.onlineGateways}/{telemetry.totalGateways} Online
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Meters &amp; Alerts</div>
            <div className="mt-0.5 font-mono font-semibold text-slate-900">
              {telemetry.onlineMeters}/{telemetry.totalMeters} Online · {telemetry.openAnomalyCount} open
            </div>
          </div>
        </div>

        {/* Substation Zone Statuses (Illustrative) */}
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Substation Zones (Conceptual Representation)
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Main Utility Intake</span>
            <span className="font-mono font-semibold text-teal-700">Energized (Simulated)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Transformer Bank &amp; LT Bus</span>
            <span className="font-mono font-semibold text-slate-900">Active (No Fault)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Backup / UPS Facility</span>
            <span className="font-mono text-slate-700">Standby</span>
          </div>
          <div className="border-t border-slate-200 pt-1.5 text-[10px] text-slate-500">
            <strong>Backup Ref:</strong> {CAMPUS_POWERHOUSE_SPEC.backupPowerReference}
          </div>
        </div>

        {/* Clickable 5 Building Feeders */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Activity className="h-3.5 w-3.5 text-teal-600" /> Building Feeders (Click to Highlight)
            </span>
          </div>
          <div className="space-y-1.5">
            {telemetry.feeders.map((f) => {
              const isHi = highlightedFeederId === f.spec.feederId;
              return (
                <button
                  key={f.spec.feederId}
                  type="button"
                  onClick={() => onSelectFeederRow(f)}
                  className={`w-full rounded-md border p-2.5 text-left transition ${
                    isHi
                      ? 'border-cyan-600 bg-sky-50/80 ring-1 ring-cyan-500/40 dark:border-cyan-400 dark:!bg-cyan-950/70'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: f.flowColorHex }}
                      />
                      <span className="font-mono text-[11px] font-bold text-slate-900">
                        {f.spec.feederId}
                      </span>
                    </div>
                    <HealthBadge status={f.connectivityState} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-800">
                      → {f.spec.destinationBuildingName} ({f.spec.buildingMeterId})
                    </span>
                    <span className="font-mono font-bold text-slate-900">{f.demandKw} kW</span>
                  </div>
                  {f.buildingTelemetry.openAnomalies.length > 0 && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-orange-700">
                      <ShieldAlert className="h-3 w-3" />
                      {f.buildingTelemetry.openAnomalies.length} active issue (
                      {f.buildingTelemetry.highestSeverity})
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex gap-2 border-t border-slate-200 bg-slate-50 p-3">
        <button
          type="button"
          onClick={() => navigate('/hardware')}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
        >
          <Radio className="h-3.5 w-3.5 text-teal-600" /> Hardware
        </button>
        <button
          type="button"
          onClick={() => navigate('/monitoring')}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0B1E36] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Cpu className="h-3.5 w-3.5 text-teal-300" /> Monitoring{' '}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
