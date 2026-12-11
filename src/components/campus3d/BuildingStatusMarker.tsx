import React from 'react';
import { SceneHtml } from './SceneHtml';
import type { BuildingLayoutSpec } from '../../data/campusLayout';
import type { BuildingLiveTelemetry, CampusLayersState } from './campusStatusUtils';

interface BuildingStatusMarkerProps {
  spec: BuildingLayoutSpec;
  telemetry: BuildingLiveTelemetry;
  layers: CampusLayersState;
  onSelect: (buildingId: string) => void;
}

export const BuildingStatusMarker: React.FC<BuildingStatusMarkerProps> = ({
  spec,
  telemetry,
  layers,
  onSelect,
}) => {
  const showAnomaly = layers.anomalies && telemetry.openAnomalies.length > 0;
  const showGateway = layers.gatewayConnectivity;

  if (!showAnomaly && !showGateway) return null;

  return (
    <group position={[spec.x, spec.height + 3.4, spec.z]}>
      {/* Small 3D Beacon Diamond when anomaly exists */}
      {showAnomaly && (
        <mesh
          position={[0, -0.8, 0]}
          rotation={[0, Math.PI / 4, Math.PI / 4]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(spec.buildingId);
          }}
        >
          <octahedronGeometry args={[0.85, 0]} />
          <meshStandardMaterial
            color={telemetry.statusColorHex}
            emissive={telemetry.statusColorHex}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      )}

      {/* Compact Floating HTML Status / Gateway Badge */}
      <SceneHtml center distanceFactor={68} zIndexRange={[10, 0]}>
        <div className="pointer-events-auto flex flex-col items-center gap-1 select-none">
          {showAnomaly && (
            <button
              type="button"
              onClick={() => onSelect(spec.buildingId)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm whitespace-nowrap transition-transform hover:scale-105 ${
                telemetry.statusTone === 'red'
                  ? 'border-red-300 bg-red-600 text-white'
                  : telemetry.statusTone === 'orange'
                    ? 'border-orange-300 bg-orange-500 text-white'
                    : 'border-slate-300 bg-slate-600 text-white'
              }`}
            >
              {telemetry.openAnomalies.length} Alert
              {telemetry.openAnomalies.length > 1 ? 's' : ''} · {telemetry.highestSeverity}
            </button>
          )}
          {showGateway && (
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold shadow-2xs whitespace-nowrap ${
                telemetry.gatewayStatus === 'Online'
                  ? 'border-teal-300 bg-teal-50 text-teal-900'
                  : telemetry.gatewayStatus === 'Offline'
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-orange-300 bg-orange-50 text-orange-900'
              }`}
            >
              {telemetry.gatewayId}: {telemetry.gatewayStatus}
            </span>
          )}
        </div>
      </SceneHtml>
    </group>
  );
};
