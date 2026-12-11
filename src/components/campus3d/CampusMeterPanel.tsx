import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Cpu, Crosshair, Radio, X } from 'lucide-react';
import type { FeederLiveTelemetry } from './campusStatusUtils';
import { DataStatusBadge, HealthBadge } from '../common/StatusBadge';

interface CampusMeterPanelProps {
  feeder: FeederLiveTelemetry;
  onFocusMeter: () => void;
  onSelectBuilding: (buildingId: string) => void;
  onClose: () => void;
}

export const CampusMeterPanel: React.FC<CampusMeterPanelProps> = ({
  feeder,
  onFocusMeter,
  onSelectBuilding,
  onClose,
}) => {
  const navigate = useNavigate();
  const { spec, buildingTelemetry, completenessPct, lastReadingTimestamp, connectivityState } =
    feeder;

  return (
    <aside
      className="flex h-full w-full flex-col rounded-xl border border-[#E4E9ED] bg-white shadow-sm lg:w-[320px] xl:w-[356px] shrink-0"
      aria-label={`Meter Panel ${spec.buildingMeterId}`}
    >
      <div className="modal-header-navy flex items-start justify-between gap-2 rounded-t-xl border-b border-slate-700 bg-[#17263D] px-4 py-3 text-white">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-300" />
            <h3 className="font-mono text-sm font-bold">{spec.buildingMeterId}</h3>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="mt-0.5 text-xs text-slate-300">
            {spec.destinationBuildingName} · {spec.feederId}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusMeter}
            title="Focus camera on Meter Cabinet"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close meter selection"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Total 7d Energy</div>
            <div className="mt-0.5 font-mono text-base font-bold text-slate-900">
              {feeder.totalKwh.toLocaleString()} kWh
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Current Demand</div>
            <div className="mt-0.5 font-mono text-base font-bold text-teal-700">
              {feeder.demandKw} kW
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Data Completeness</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {completenessPct}%
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Connection Status</div>
            <div className="mt-1">
              <HealthBadge status={connectivityState} />
            </div>
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500">Building</span>
            <span className="font-semibold text-slate-900">{spec.destinationBuildingName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Feeder Source</span>
            <span className="font-mono text-slate-800">{spec.sourceNode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Distribution Panel</span>
            <span className="text-slate-800">{spec.breakerPanelLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Associated Circuits</span>
            <span className="font-mono font-semibold text-slate-900">
              {buildingTelemetry.mappedCircuitCount} submeter channels
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Current Anomalies</span>
            <span className="font-mono font-semibold text-slate-900">
              {buildingTelemetry.openAnomalies.length} open (
              {buildingTelemetry.highestSeverity})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Last Reading Timestamp</span>
            <span className="font-mono text-slate-800">
              {lastReadingTimestamp
                ? `${lastReadingTimestamp.slice(0, 16).replace('T', ' ')} IST`
                : 'No valid timestamp'}
            </span>
          </div>
        </div>

        {connectivityState === 'Offline' && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-[11px] text-red-900">
            <strong>Telemetry Boundary Offline:</strong> Flow animation stops upstream of this
            meter cabinet and missing intervals are never coerced to zero consumption.
          </div>
        )}
      </div>

      <div className="flex gap-2 border-t border-slate-200 bg-slate-50 p-3">
        <button
          type="button"
          onClick={() => onSelectBuilding(spec.destinationBuildingId)}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
        >
          <Activity className="h-3.5 w-3.5 text-teal-600" /> Inspect Block
        </button>
        <button
          type="button"
          onClick={() => navigate('/data-quality')}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0B1E36] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Radio className="h-3.5 w-3.5 text-teal-300" /> Data Quality{' '}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
