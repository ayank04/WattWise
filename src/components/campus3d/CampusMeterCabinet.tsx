import React from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { SceneHtml } from './SceneHtml';
import type { FeederLiveTelemetry } from './campusStatusUtils';

interface CampusMeterCabinetProps {
  feeder: FeederLiveTelemetry;
  showBadge: boolean;
  isHovered: boolean;
  isSelected: boolean;
  onHoverChange: (meterId: string | null) => void;
  onSelect: (meterId: string) => void;
}

export const CampusMeterCabinet: React.FC<CampusMeterCabinetProps> = ({
  feeder,
  showBadge,
  isHovered,
  isSelected,
  onHoverChange,
  onSelect,
}) => {
  const { spec, connectivityState, demandKw, hasHighAnomaly } = feeder;
  const beaconColor =
    connectivityState === 'Offline'
      ? '#64748b'
      : hasHighAnomaly
        ? '#ef4444'
        : connectivityState === 'Delayed' || connectivityState === 'Warning'
          ? '#f59e0b'
          : '#10b981';

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverChange(spec.buildingMeterId);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(spec.buildingMeterId);
  };

  return (
    <group
      position={spec.cabinetPosition}
      rotation={[0, spec.cabinetRotationY, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* Concrete Mounting Pedestal Pad */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.65, 0.28, 1.35]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </mesh>

      {/* Galvanized Steel Main-Meter Cabinet Housing */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[1.15, 1.75, 0.82]} />
        <meshStandardMaterial
          color={isSelected || isHovered ? '#cbd5e1' : '#64748b'}
          emissive={isSelected ? beaconColor : isHovered ? '#0d9488' : '#000000'}
          emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.22 : 0}
          metalness={0.55}
          roughness={0.42}
        />
      </mesh>

      {/* Sloped Weather Hood */}
      <mesh position={[0, 2.08, 0]} castShadow>
        <boxGeometry args={[1.28, 0.12, 0.96]} />
        <meshStandardMaterial color="#0B1E36" roughness={0.5} />
      </mesh>

      {/* Digital LCD Energy Meter Faceplate */}
      <mesh position={[0, 1.35, 0.43]}>
        <boxGeometry args={[0.68, 0.48, 0.04]} />
        <meshStandardMaterial
          color={connectivityState === 'Offline' ? '#1e293b' : '#0f172a'}
          emissive={connectivityState === 'Offline' ? '#000000' : beaconColor}
          emissiveIntensity={connectivityState === 'Offline' ? 0 : 0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Top Connectivity Beacon LED Dome */}
      <mesh position={[0.35, 2.26, 0]}>
        <cylinderGeometry args={[0.11, 0.13, 0.24, 10]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={connectivityState === 'Offline' ? 0.1 : 0.85}
        />
      </mesh>

      {/* Underground Conduit Pipe Entry */}
      <mesh position={[0, 0.15, -0.35]}>
        <cylinderGeometry args={[0.12, 0.12, 0.55, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.6} />
      </mesh>

      {/* Compact Digital Readout Pill when Infrastructure/Gateway view or hovered/selected */}
      {(showBadge || isHovered || isSelected) && (
        <SceneHtml position={[0, 2.85, 0]} center distanceFactor={62} zIndexRange={[11, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(spec.buildingMeterId);
            }}
            className={`pointer-events-auto rounded border px-2 py-0.5 font-mono text-[9px] font-semibold shadow-md whitespace-nowrap transition-colors ${
              isSelected
                ? 'border-cyan-400 bg-[#0B1E36] text-cyan-200'
                : connectivityState === 'Offline'
                  ? 'border-slate-500 bg-slate-800/95 text-slate-200'
                  : 'border-slate-300 bg-white/95 text-slate-900 hover:border-teal-500'
            }`}
          >
            {spec.buildingMeterId} · {connectivityState === 'Offline' ? 'OFFLINE' : `${demandKw} kW`}
          </button>
        </SceneHtml>
      )}
    </group>
  );
};
