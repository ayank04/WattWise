import React from 'react';
import { SceneHtml } from './SceneHtml';
import type { BuildingLayoutSpec } from '../../data/campusLayout';
import type { BuildingLiveTelemetry } from './campusStatusUtils';

interface CampusLabelsProps {
  specs: BuildingLayoutSpec[];
  telemetryMap: Map<string, BuildingLiveTelemetry>;
  visible: boolean;
  selectedBuildingId: string | null;
  onSelect: (buildingId: string) => void;
}

export const CampusLabels: React.FC<CampusLabelsProps> = ({
  specs,
  telemetryMap,
  visible,
  selectedBuildingId,
  onSelect,
}) => {
  if (!visible) return null;

  return (
    <group>
      {specs.map((spec) => {
        const tel = telemetryMap.get(spec.buildingId);
        const isSel = selectedBuildingId === spec.buildingId;
        return (
          <SceneHtml
            key={`label-${spec.buildingId}`}
            position={[spec.x, spec.height + 1.8, spec.z + spec.depth * 0.45]}
            center
            distanceFactor={75}
            zIndexRange={[8, 0]}
          >
            <button
              type="button"
              onClick={() => onSelect(spec.buildingId)}
              className={`pointer-events-auto rounded border px-2 py-0.5 text-[10px] font-semibold shadow-sm whitespace-nowrap transition-colors ${
                isSel
                  ? 'border-teal-400 bg-[#0B1E36] text-white'
                  : 'border-slate-300 bg-white/95 text-slate-900 hover:border-teal-600'
              }`}
            >
              {spec.shortLabel}
              {tel ? ` · ${tel.currentDemandKw} kW` : ''}
            </button>
          </SceneHtml>
        );
      })}
    </group>
  );
};
