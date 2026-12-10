import React from 'react';
import { Layers, Zap } from 'lucide-react';
import type { CampusLayersState, CampusVisualMode } from './campusStatusUtils';

interface CampusLayersProps {
  layers: CampusLayersState;
  activeMode: CampusVisualMode;
  onSelectMode: (mode: CampusVisualMode) => void;
  onToggle: (key: keyof CampusLayersState) => void;
}

const MODE_PRESETS: Array<{ id: CampusVisualMode; label: string }> = [
  { id: 'normal', label: 'Normal Campus' },
  { id: 'power_infrastructure', label: 'Power Infrastructure View' },
  { id: 'power_flow', label: 'Simulated Power Flow' },
  { id: 'energy_intensity', label: 'Energy Intensity' },
  { id: 'anomalies', label: 'Anomaly Detection' },
  { id: 'meters_gateways', label: 'Meters & Gateways' },
];

const LAYER_OPTIONS: Array<{ key: keyof CampusLayersState; label: string }> = [
  { key: 'labels', label: 'Labels' },
  { key: 'powerInfrastructure', label: 'Underground Feeders' },
  { key: 'powerFlow', label: 'Flow Pulses' },
  { key: 'anomalies', label: 'Anomalies' },
  { key: 'energyIntensity', label: 'Intensity' },
  { key: 'gatewayConnectivity', label: 'Meters/Gateways' },
  { key: 'landscape', label: 'Landscape' },
];

export const CampusLayers: React.FC<CampusLayersProps> = ({
  layers,
  activeMode,
  onSelectMode,
  onToggle,
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {/* Visualization Mode Presets & Fine-Grained Toggles */}
      <div className="rounded-lg border border-[#E4E9ED] bg-white/95 p-2 shadow-sm backdrop-blur">
        <div className="mb-1.5 flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#087F78]">
            <Zap className="h-3 w-3" /> Modes:
          </span>
          {MODE_PRESETS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMode(m.id)}
              aria-pressed={activeMode === m.id}
              className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                activeMode === m.id
                  ? 'bg-[#087F78] text-white'
                  : 'border border-[#E4E9ED] bg-[#F5F7F8] text-[#17263D] hover:bg-slate-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#E4E9ED] pt-1.5 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="hidden shrink-0 items-center gap-1 text-[10px] font-semibold uppercase text-slate-500 md:inline-flex">
            <Layers className="h-3 w-3" /> Layers:
          </span>
          {LAYER_OPTIONS.map((opt) => {
            const active = layers[opt.key];
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onToggle(opt.key)}
                aria-pressed={active}
                className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'bg-[#17263D] text-white'
                    : 'border border-[#E4E9ED] bg-[#F5F7F8] text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Legend */}
      <div className="hidden rounded-lg border border-[#E4E9ED] bg-white/95 px-2.5 py-1.5 text-[10px] shadow-sm backdrop-blur sm:block">
        {layers.powerInfrastructure || layers.powerFlow ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold uppercase text-slate-500">SIMULATED POWER FLOW:</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" /> Normal Feeder
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Elevated Load
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> High Anomaly
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Meter Offline (Flow Stopped)
            </span>
          </div>
        ) : layers.energyIntensity ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold uppercase text-slate-500">
              Energy Intensity (kWh/m²):
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" /> &lt;0.45
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-yellow-500" /> 0.45–0.64
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" /> 0.65–0.84
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-600" /> &ge;0.85
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold uppercase text-slate-500">Building &amp; Meter Health:</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Critical/High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Medium/Warning
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Healthy
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Offline/No Data
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
