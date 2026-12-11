import React, { useState } from 'react';
import {
  Compass,
  Crosshair,
  HelpCircle,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Play,
  RotateCcw,
  Square,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CAMPUS_BUILDINGS_LAYOUT,
  CAMPUS_CAMERA_PRESETS,
  type CameraPresetSpec,
} from '../../data/campusLayout';

interface CampusCameraControlsProps {
  selectedBuildingId: string | null;
  onSelectBuilding: (buildingId: string | null) => void;
  onSelectCameraPreset: (preset: CameraPresetSpec['id']) => void;
  onFocusPowerhouse: () => void;
  onResetView: () => void;
  onTopDownView: () => void;
  onFocusSelected: () => void;
  onZoom: (factor: number) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  tourActive: boolean;
  tourIndex: number;
  onToggleTour: () => void;
  powerDemoActive: boolean;
  powerDemoIndex: number;
  onTogglePowerDemo: () => void;
}

export const CampusCameraControls: React.FC<CampusCameraControlsProps> = ({
  selectedBuildingId,
  onSelectBuilding,
  onSelectCameraPreset,
  onFocusPowerhouse,
  onResetView,
  onTopDownView,
  onFocusSelected,
  onZoom,
  isFullscreen,
  onToggleFullscreen,
  tourActive,
  tourIndex,
  onToggleTour,
  powerDemoActive,
  powerDemoIndex,
  onTogglePowerDemo,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="flex flex-col items-end gap-2">
      {/* Compact Primary Toolbar */}
      <div className="flex flex-wrap items-center justify-end gap-1 rounded-lg border border-[#E4E9ED] dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-1 shadow-sm backdrop-blur">
        <select
          value={selectedBuildingId ?? ''}
          onChange={(e) => onSelectBuilding(e.target.value || null)}
          aria-label="3D Campus Building Selector"
          className="rounded-md border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-[#17263D] dark:text-slate-100"
        >
          <option value="">Select Building…</option>
          {CAMPUS_BUILDINGS_LAYOUT.map((b) => (
            <option key={b.buildingId} value={b.buildingId}>
              {b.shortLabel}
            </option>
          ))}
        </select>

        <select
          defaultValue="full"
          onChange={(e) => onSelectCameraPreset(e.target.value as CameraPresetSpec['id'])}
          aria-label="Camera View Preset"
          title="Switch Camera Region View"
          className="rounded-md border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-[#17263D] dark:text-slate-100"
        >
          {CAMPUS_CAMERA_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              View: {p.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onFocusPowerhouse}
          title="Focus on WattWise Campus Powerhouse"
          className="inline-flex items-center gap-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/70"
        >
          <Zap className="h-3 w-3 text-amber-700 dark:text-amber-400" /> Powerhouse
        </button>

        <button
          type="button"
          onClick={onResetView}
          title="Reset Isometric View"
          className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>

        <button
          type="button"
          onClick={onTopDownView}
          title="Top-Down Aerial View"
          className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <Compass className="h-3 w-3" /> Top
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen 3D View'}
          aria-label="Toggle Fullscreen"
          className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-label="More Camera & Tour Controls"
          title="Zoom, Guided Tours & Help"
          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
            moreOpen || tourActive || powerDemoActive
              ? 'border-[#087F78] bg-[#087F78]/10 text-[#087F78] dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Collapsible Secondary Camera & Guided Tour Strip */}
      {moreOpen && (
        <div className="flex flex-wrap items-center justify-end gap-1 rounded-lg border border-[#E4E9ED] dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-1.5 shadow-md backdrop-blur">
          <button
            type="button"
            onClick={() => onZoom(0.82)}
            title="Zoom In"
            aria-label="Zoom In"
            className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoom(1.22)}
            title="Zoom Out"
            aria-label="Zoom Out"
            className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          {selectedBuildingId && (
            <button
              type="button"
              onClick={onFocusSelected}
              title="Focus Selected Building"
              className="inline-flex items-center gap-1 rounded border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 px-2 py-1 text-[11px] font-medium text-teal-800 dark:text-teal-300"
            >
              <Crosshair className="h-3 w-3" /> Focus
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTour}
            title="Guided 5-Building Tour"
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
              tourActive
                ? 'bg-amber-600 text-white hover:bg-amber-500'
                : 'bg-[#087F78] text-white hover:bg-[#066963]'
            }`}
          >
            {tourActive ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {tourActive ? `Stop (${tourIndex + 1}/5)` : 'Campus Tour'}
          </button>
          <button
            type="button"
            onClick={onTogglePowerDemo}
            title="8-Step Power-Flow Guided Sequence"
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
              powerDemoActive
                ? 'bg-cyan-700 text-white hover:bg-cyan-600'
                : 'border border-cyan-600/40 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-100'
            }`}
          >
            {powerDemoActive ? <Square className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
            {powerDemoActive ? `Power Demo (${powerDemoIndex + 1}/8)` : 'Power Flow Demo'}
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            title="Navigation Help"
            aria-label="3D Navigation Help"
            aria-expanded={helpOpen}
            className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {helpOpen && (
        <div className="w-72 rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3 text-[11px] text-slate-700 dark:text-slate-200 shadow-lg backdrop-blur">
          <div className="mb-1 font-semibold text-slate-900 dark:text-slate-100">3D Twin &amp; Network Controls</div>
          <ul className="space-y-1 text-slate-600 dark:text-slate-300">
            <li>• <strong>Left-drag:</strong> Orbit around campus</li>
            <li>• <strong>Right-drag:</strong> Pan horizontally</li>
            <li>• <strong>Scroll wheel:</strong> Zoom in / out</li>
            <li>• <strong>Click Building / Meter / Powerhouse:</strong> Inspect live panel</li>
            <li>• <strong>Layers ▾ (Bottom Left):</strong> Switch modes &amp; fine layer toggles</li>
          </ul>
        </div>
      )}
    </div>
  );
};
