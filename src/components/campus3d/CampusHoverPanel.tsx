import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Zap } from 'lucide-react';
import type {
  BuildingLiveTelemetry,
  FeederLiveTelemetry,
  PowerhouseLiveTelemetry,
} from './campusStatusUtils';
import { DataStatusBadge, HealthBadge, SeverityBadge } from '../common/StatusBadge';
import { CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';
import { CAMPUS_BUILDINGS_LAYOUT, type CampusLandmarkSpec } from '../../data/campusLayout';

interface CampusHoverPanelProps {
  telemetry?: BuildingLiveTelemetry | null;
  hoveredLandmark?: CampusLandmarkSpec | null;
  hoveredMeter?: FeederLiveTelemetry | null;
  powerhouseTelemetry?: PowerhouseLiveTelemetry | null;
}

export const CampusHoverPanel: React.FC<CampusHoverPanelProps> = ({
  telemetry,
  hoveredLandmark,
  hoveredMeter,
  powerhouseTelemetry,
}) => {
  if (powerhouseTelemetry) {
    return (
      <div
        className="pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white/95 p-3.5 text-xs shadow-xl backdrop-blur"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900">WattWise Campus Powerhouse</span>
              <DataStatusBadge status="SIMULATED" />
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-slate-500">
              5 Independent Building Feeders · Substation Yard
            </div>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-500">Total Campus Demand</div>
            <div className="font-mono text-xs font-bold text-teal-700">
              {powerhouseTelemetry.totalCampusDemandKw} kW
            </div>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <div className="text-[10px] text-slate-500">Gateway Connectivity</div>
            <div className="font-mono text-xs font-bold text-slate-900">
              {powerhouseTelemetry.onlineGateways}/{powerhouseTelemetry.totalGateways} Online
            </div>
          </div>
        </div>
        <div className="mt-2 text-[10px] text-slate-500">
          {CAMPUS_POWERHOUSE_SPEC.backupPowerReference} · Click to inspect all 5 feeders
        </div>
      </div>
    );
  }

  if (hoveredMeter) {
    return (
      <div
        className="pointer-events-auto w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white/95 p-3 text-xs shadow-xl backdrop-blur"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
          <div>
            <div className="font-mono text-xs font-bold text-slate-900">
              {hoveredMeter.spec.buildingMeterId}
            </div>
            <div className="text-[11px] text-slate-600">
              {hoveredMeter.spec.destinationBuildingName} · {hoveredMeter.spec.feederId}
            </div>
          </div>
          <HealthBadge status={hoveredMeter.connectivityState} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1">
            <div className="text-[9px] text-slate-500 font-sans">Demand</div>
            <div className="font-bold text-teal-700">{hoveredMeter.demandKw} kW</div>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1">
            <div className="text-[9px] text-slate-500 font-sans">Completeness</div>
            <div className="font-bold text-slate-900">{hoveredMeter.completenessPct}%</div>
          </div>
        </div>
        <div className="mt-1.5 text-[10px] text-slate-400">Click meter pedestal for details</div>
      </div>
    );
  }

  if (hoveredLandmark) {
    return (
      <div
        className="pointer-events-auto w-76 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white/95 p-3.5 text-xs shadow-xl backdrop-blur"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase text-sky-700">
              BMSIT&amp;M Map Landmark #{hoveredLandmark.mapNumber}
            </div>
            <div className="text-sm font-bold text-slate-900">{hoveredLandmark.name}</div>
          </div>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
            Non-Metered
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
          {hoveredLandmark.directoryItems.slice(0, 4).join(' · ')}
          {hoveredLandmark.directoryItems.length > 4 ? ' …' : ''}
        </p>
        <div className="mt-1.5 text-[10px] text-slate-400">
          Click landmark to inspect full official signboard directory
        </div>
      </div>
    );
  }

  if (!telemetry) return null;
  const layoutMeta = CAMPUS_BUILDINGS_LAYOUT.find((b) => b.buildingId === telemetry.building.id);

  return (
    <div
      className="pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white/95 p-3.5 text-xs shadow-xl backdrop-blur"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-slate-900">
              {layoutMeta?.shortLabel ?? telemetry.building.name}
            </span>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
            Main Ref: {telemetry.building.mainMeterId} · {telemetry.mappedCircuitCount} Circuits
          </div>
        </div>
        <HealthBadge status={telemetry.meterHealthSummary} />
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <Zap className="h-3 w-3 text-teal-600" /> 7d Simulated Energy
          </div>
          <div className="font-mono text-xs font-bold text-slate-900">
            {telemetry.totalKwh.toLocaleString()} kWh
          </div>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <Activity className="h-3 w-3 text-sky-600" /> Current Demand
          </div>
          <div className="font-mono text-xs font-bold text-teal-700">
            {telemetry.currentDemandKw} kW
          </div>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <AlertTriangle className="h-3 w-3 text-orange-600" /> Open Anomalies
          </div>
          <div className="font-mono text-xs font-bold text-slate-900">
            {telemetry.openAnomalies.length} ({telemetry.highestSeverity})
          </div>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5">
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <Cpu className="h-3 w-3 text-slate-500" /> Gateway
          </div>
          <div className="font-mono text-xs font-semibold text-slate-800">
            {telemetry.gatewayStatus}
          </div>
        </div>
      </div>

      <div className="mt-2.5 border-t border-slate-200 pt-2">
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Current Building Issues ({telemetry.allAnomalies.length})
        </div>
        {telemetry.allAnomalies.length === 0 ? (
          <div className="flex items-center gap-1.5 rounded border border-teal-200 bg-teal-50 px-2.5 py-2 text-[11px] text-teal-900">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
            <span>No active issues detected for this block.</span>
          </div>
        ) : (
          <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {telemetry.allAnomalies.map((issue) => (
              <div
                key={issue.id}
                className="rounded border border-slate-200 bg-slate-50/80 p-2 text-[11px]"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="font-semibold leading-tight text-slate-900">{issue.title}</span>
                  <SeverityBadge severity={issue.severity} />
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-600">
                  <span>
                    {issue.circuitName} · {issue.category}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px]">
                    {issue.reviewStatus}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span>{issue.detectionTimestamp.slice(5, 16).replace('T', ' ')} IST</span>
                  {issue.category !== 'Data-health anomalies' && (
                    <span className="text-orange-700">
                      {issue.observedDemandKw} vs {issue.expectedBaselineKw} kW
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 text-[10px] text-slate-400">
        Click building to lock selection &amp; inspect circuits
      </div>
    </div>
  );
};
