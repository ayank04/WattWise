import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Crosshair,
  X,
  Zap,
} from 'lucide-react';
import type { BuildingLiveTelemetry } from './campusStatusUtils';
import { CAMPUS_BUILDINGS_LAYOUT } from '../../data/campusLayout';
import { useWattWise } from '../../store/WattWiseContext';
import { DataStatusBadge, HealthBadge, SeverityBadge } from '../common/StatusBadge';
import { calculateCostInr, formatInr } from '../../services/financialService';

interface CampusBuildingDetailsProps {
  telemetry: BuildingLiveTelemetry | null;
  onFocusCamera: () => void;
  onClose: () => void;
}

export const CampusBuildingDetails: React.FC<CampusBuildingDetailsProps> = ({
  telemetry,
  onFocusCamera,
  onClose,
}) => {
  const { setGlobalBuildingId, tariff } = useWattWise();
  const navigate = useNavigate();

  if (!telemetry) return null;

  const estCost = calculateCostInr(telemetry.totalKwh, tariff);
  const layoutMeta = CAMPUS_BUILDINGS_LAYOUT.find((b) => b.buildingId === telemetry.building.id);

  return (
    <aside
      className="flex h-full w-full flex-col rounded-xl border border-[#E4E9ED] bg-white shadow-sm lg:w-[320px] xl:w-[356px] shrink-0"
      aria-label={`${telemetry.building.name} Detail Panel`}
    >
      {/* Panel Header */}
      <div className="modal-header-navy flex items-start justify-between gap-2 rounded-t-xl border-b border-slate-700 bg-[#17263D] px-4 py-3 text-white">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-teal-300" />
            <h3 className="text-sm font-bold">{layoutMeta?.officialMapTitle ?? telemetry.building.name}</h3>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-300">
            {telemetry.building.mainMeterId} · {telemetry.gatewayId} ({telemetry.gatewayStatus})
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusCamera}
            title="Focus camera on building"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close building selection"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Detail Content */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {layoutMeta && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
            <div className="font-semibold text-slate-800">{layoutMeta.spatialNote}</div>
            <div className="mt-1 font-mono text-[10px] text-slate-500">
              {layoutMeta.legacyTelemetryNote}
            </div>
          </div>
        )}

        {/* Key Stats */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">7d Consumption</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {telemetry.totalKwh.toLocaleString()} kWh
            </div>
            <div className="text-[10px] text-slate-500">Est. {formatInr(estCost)}</div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Current / Peak</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-teal-700">
              {telemetry.currentDemandKw} / {telemetry.peakDemandKw} kW
            </div>
            <div className="text-[10px] text-slate-500">
              {telemetry.energyIntensityKwhPerSqm} kWh/m²
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Meter Connectivity</div>
            <div className="mt-1">
              <HealthBadge status={telemetry.meterHealthSummary} />
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase text-slate-500">Active Issues</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              {telemetry.openAnomalies.length} Open ({telemetry.highestSeverity})
            </div>
          </div>
        </div>

        {/* All Circuits */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Zap className="h-3.5 w-3.5 text-teal-600" /> Mapped Circuits (
            {telemetry.mappedCircuitCount})
          </h4>
          <div className="space-y-1.5">
            {telemetry.circuits.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded border border-slate-200 bg-slate-50/60 px-2.5 py-2"
              >
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {c.channelId} · {c.mappingStatus}
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] text-slate-700">
                  <div>Day {c.expectedDaytimeKw} kW</div>
                  <div className="text-[10px] text-slate-500">
                    Base {c.expectedNightBaseloadKw} kW
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Current Issues */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <AlertTriangle className="h-3.5 w-3.5 text-orange-600" /> Current Issues (
            {telemetry.allAnomalies.length})
          </h4>
          {telemetry.allAnomalies.length === 0 ? (
            <div className="flex items-center gap-2 rounded border border-teal-200 bg-teal-50 px-3 py-2 text-teal-900">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <span>No active anomalies for {telemetry.building.name}.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {telemetry.allAnomalies.map((a) => (
                <div
                  key={a.id}
                  className="rounded border border-slate-200 bg-white p-2.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-slate-900">{a.title}</span>
                    <SeverityBadge severity={a.severity} />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-slate-600">
                    <span>
                      {a.circuitName} · {a.category}
                    </span>
                    <span className="font-mono">{a.reviewStatus}</span>
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
                    <span>{a.detectionTimestamp.slice(0, 16).replace('T', ' ')} IST</span>
                    {a.category !== 'Data-health anomalies' && (
                      <span className="text-orange-700">
                        {a.observedDemandKw} vs {a.expectedBaselineKw} kW
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Actions */}
      <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-slate-50 p-3 rounded-b-lg">
        <button
          type="button"
          onClick={() => {
            setGlobalBuildingId(telemetry.building.id);
            navigate('/monitoring');
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
        >
          <Activity className="h-3.5 w-3.5 text-teal-600" /> Monitoring
        </button>
        <button
          type="button"
          onClick={() => {
            setGlobalBuildingId(telemetry.building.id);
            navigate('/anomalies');
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0B1E36] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          Anomalies <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
