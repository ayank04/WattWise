import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Layers, SlidersHorizontal } from 'lucide-react';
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
  { key: 'labels', label: 'Building Labels' },
  { key: 'powerInfrastructure', label: 'Underground Feeders' },
  { key: 'powerFlow', label: 'Flow Pulses' },
  { key: 'anomalies', label: 'Anomaly Markers' },
  { key: 'energyIntensity', label: 'Energy Intensity' },
  { key: 'gatewayConnectivity', label: 'All Meter Badges' },
  { key: 'landscape', label: 'Campus Landscape' },
];

export const CampusLayers: React.FC<CampusLayersProps> = ({
  layers,
  activeMode,
  onSelectMode,
  onToggle,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1.5">
      {/* Collapsible Advanced Modes & Layer Controls Panel */}
      {expanded && (
        <div className="w-full max-w-2xl rounded-lg border border-[#E4E9ED] dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-2.5 shadow-md backdrop-blur">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#087F78] dark:text-teal-400 mr-1">
              <SlidersHorizontal className="h-3 w-3" /> Modes:
            </span>
            {MODE_PRESETS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                aria-pressed={activeMode === m.id}
                className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  activeMode === m.id
                    ? 'bg-[#087F78] text-white'
                    : 'border border-[#E4E9ED] dark:border-slate-700 bg-[#F5F7F8] dark:bg-slate-800 text-[#17263D] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E4E9ED] dark:border-slate-800 pt-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 mr-1">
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
                  className={`rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    active
                      ? 'bg-[#17263D] dark:bg-teal-700 text-white'
                      : 'border border-[#E4E9ED] dark:border-slate-700 bg-[#F5F7F8] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Single-Row HUD Bar: Collapsible Layers Toggle + Mode Select + Concise Legend */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E4E9ED] dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1.5 text-[10px] shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 rounded border border-[#E4E9ED] dark:border-slate-700 bg-[#F5F7F8] dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-[#17263D] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <Layers className="h-3 w-3 text-[#087F78] dark:text-teal-400" />
          Layers
          {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        </button>

        <select
          value={activeMode}
          onChange={(e) => onSelectMode(e.target.value as CampusVisualMode)}
          aria-label="3D Visualization Mode"
          className="rounded border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-[#17263D] dark:text-slate-100"
        >
          {MODE_PRESETS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <div className="hidden items-center gap-2.5 border-l border-[#E4E9ED] dark:border-slate-700 pl-2.5 text-slate-600 dark:text-slate-300 sm:flex">
          {layers.energyIntensity ? (
            <>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-xs bg-teal-600" /> &lt;0.45</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-xs bg-yellow-500" /> 0.45–0.64</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-xs bg-orange-500" /> 0.65–0.84</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-xs bg-red-600" /> &ge;0.85 kWh/m²</span>
            </>
          ) : layers.powerInfrastructure || layers.powerFlow ? (
            <>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-cyan-500" /> Normal</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Elevated</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> High Alert</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-500" /> Offline</span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-600" /> Healthy</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" /> Warning</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-600" /> Critical</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
